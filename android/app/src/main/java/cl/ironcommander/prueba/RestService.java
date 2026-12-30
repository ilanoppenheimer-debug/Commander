package cl.ironcommander.prueba;

import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.media.AudioAttributes;
import android.media.AudioFocusRequest;
import android.media.AudioManager;
import android.media.MediaPlayer;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.os.PowerManager;

/**
 * Variante C: servicio en primer plano con temporizador propio, foco de audio y sonido hasta «Apagar» (tope 30 s).
 * Cada descanso lleva además un setAlarmClock de respaldo (RestReceiver). Todo corre en el hilo principal, así que
 * «sigue pendiente en el plan» decide sin carreras quién hace sonar: nunca los dos.
 */
public class RestService extends Service {

    static final String KEY = "planC";
    static final int ONGOING_ID = 20;
    static final String START = "iniciar";
    static final String SKIP = "saltar";
    static final String MORE = "mas15";
    static final String STOP = "apagar";

    static RestService active; // el servicio vivo en este proceso, o null

    private int ringing; // id del descanso que está sonando, o 0
    private final Handler handler = new Handler(Looper.getMainLooper());
    private final Runnable fireTimer = () -> fire("servicio");
    private final Runnable silence = () -> {
        if (ringing != 0) Runs.event(this, ringing, "tope 30 s");
        stopSound();
        finishIfIdle();
    };
    private Plan plan = new Plan();
    private PowerManager.WakeLock wake;
    private MediaPlayer player;
    private AudioFocusRequest focus;

    private PendingIntent pi(String action, int id) {
        Intent i = new Intent(this, RestService.class).setAction(action).putExtra("id", id);
        return PendingIntent.getService(this, id * 10 + action.length(), i,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        String action = intent == null ? "" : String.valueOf(intent.getAction());
        int id = intent == null ? 0 : intent.getIntExtra("id", 0);
        Notif.channels(this);
        switch (action) {
            case START:
                stopSound();
                plan = Plan.load(this, KEY);
                if (wake == null) {
                    wake = getSystemService(PowerManager.class).newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "cmdr:descanso");
                    wake.setReferenceCounted(false);
                }
                wake.acquire(30 * 60 * 1000L);
                active = this;
                for (int i = 0; i < plan.items.length(); i++) {
                    org.json.JSONObject item = plan.items.optJSONObject(i);
                    RestReceiver.backup(this, item.optInt("id"), item.optLong("fin"));
                }
                arm();
                break;
            case SKIP:
                Runs.event(this, id, "saltar");
                RestReceiver.cancel(this, RestReceiver.BACKUP, id);
                plan.remove(id);
                arm();
                break;
            case MORE:
                if (!plan.empty()) {
                    plan.delayFirst(15000);
                    RestReceiver.backup(this, plan.firstId(), plan.firstEnd());
                    Runs.set(this, id, "plan", plan.firstEnd());
                    Runs.event(this, id, "+15");
                    arm();
                }
                break;
            case STOP:
                Runs.event(this, id, "apagar");
                stopSound();
                if (plan.empty()) stopForeground(STOP_FOREGROUND_REMOVE);
                getSystemService(NotificationManager.class).cancel(id);
                finishIfIdle();
                break;
            default:
                finishIfIdle();
        }
        return START_NOT_STICKY;
    }

    /** Arma el primer descanso pendiente, o cierra el servicio si no queda ninguno. */
    private void arm() {
        handler.removeCallbacks(fireTimer);
        plan.save(this, KEY);
        if (plan.empty()) {
            if (player == null) {
                stopForeground(STOP_FOREGROUND_REMOVE);
                stopSelf();
            }
            return;
        }
        foreground(ONGOING_ID, Notif.countdown(this, "C", plan.firstEnd(), plan.next,
                pi(SKIP, plan.firstId()), pi(MORE, plan.firstId())));
        handler.postDelayed(fireTimer, Math.max(0, plan.firstEnd() - System.currentTimeMillis()));
    }

    void fire(String via) {
        if (plan.empty()) return;
        int id = plan.firstId();
        RestReceiver.cancel(this, RestReceiver.BACKUP, id);
        Runs.fired(this, id, via);
        play(id);
        android.app.Notification done = Notif.finished(this, "C", Notif.END_SILENT, plan.next, pi(STOP, id));
        plan.remove(id);
        plan.save(this, KEY);
        NotificationManager nm = getSystemService(NotificationManager.class);
        if (plan.empty()) {
            // El último: el aviso de término pasa a ser el del servicio, que sigue en primer plano mientras suena.
            foreground(id, done);
            nm.cancel(ONGOING_ID);
        } else {
            nm.notify(id, done);
            arm();
        }
    }

    private void foreground(int id, android.app.Notification n) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
            startForeground(id, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE);
        } else {
            startForeground(id, n);
        }
    }

    private void play(int id) {
        stopSound();
        AudioAttributes attrs = new AudioAttributes.Builder()
                .setUsage(plan.stream.equals("alarma") ? AudioAttributes.USAGE_ALARM : AudioAttributes.USAGE_NOTIFICATION)
                .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                .build();
        AudioManager am = getSystemService(AudioManager.class);
        focus = new AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT_MAY_DUCK)
                .setAudioAttributes(attrs)
                .build();
        int granted = am.requestAudioFocus(focus);
        Runs.set(this, id, "foco", granted == AudioManager.AUDIOFOCUS_REQUEST_GRANTED);
        player = MediaPlayer.create(this, R.raw.fin, attrs, am.generateAudioSessionId());
        if (player == null) return;
        player.setLooping(true);
        player.start();
        ringing = id;
        handler.postDelayed(silence, 30000);
    }

    private void stopSound() {
        ringing = 0;
        handler.removeCallbacks(silence);
        if (player != null) {
            player.release();
            player = null;
        }
        if (focus != null) {
            getSystemService(AudioManager.class).abandonAudioFocusRequest(focus);
            focus = null;
        }
    }

    private void finishIfIdle() {
        if (!plan.empty() || player != null) return;
        stopForeground(STOP_FOREGROUND_DETACH); // si el aviso de término sigue ahí, se queda
        stopSelf();
    }

    @Override
    public void onDestroy() {
        active = null;
        handler.removeCallbacksAndMessages(null);
        stopSound();
        if (wake != null && wake.isHeld()) wake.release();
        super.onDestroy();
    }

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }
}
