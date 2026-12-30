package cl.ironcommander.prueba;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.pm.ServiceInfo;
import android.media.AudioAttributes;
import android.media.AudioDeviceCallback;
import android.media.AudioDeviceInfo;
import android.media.AudioFocusRequest;
import android.media.AudioManager;
import android.media.MediaPlayer;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.os.PowerManager;
import androidx.core.content.ContextCompat;

/**
 * El fin del descanso: servicio en primer plano con temporizador propio y sonido hasta «Apagar» (tope 30 s).
 * Con audífonos suena solo por ellos (multimedia, bajando la música); sin ellos, por el parlante con volumen de alarma.
 * Cada descanso lleva además un setAlarmClock de respaldo que arranca este mismo servicio si Android lo cerró.
 * Ese respaldo, en Android 17, solo puede sonar como alarma.
 * Todo corre en el hilo principal, así que «sigue pendiente en el plan» decide sin carreras: nunca suenan dos.
 */
public class RestService extends Service {

    static final String KEY = "planC";
    static final int ONGOING_ID = 20;
    static final long MARGIN = 2000; // ventaja para el temporizador propio antes de que actúe el respaldo
    static final long CAP = 30000;
    static final String START = "iniciar";
    static final String BACKUP = "respaldo";
    static final String SKIP = "saltar";
    static final String MORE = "mas15";
    static final String STOP = "apagar";

    private final Handler handler = new Handler(Looper.getMainLooper());
    private final Runnable fireTimer = () -> fire("servicio");
    private final Runnable silence = this::onCap;
    private Plan plan = new Plan();
    private PowerManager.WakeLock wake;
    private MediaPlayer player;
    private AudioFocusRequest focus;
    private int ringing; // id del descanso que está sonando, o 0
    private boolean onHeadphones; // el sonido actual va como multimedia
    private int foregroundId; // la notificación que sostiene el primer plano, o 0
    private Notification foregroundNotification;

    private final BroadcastReceiver noisy = new BroadcastReceiver() {
        @Override
        public void onReceive(Context c, Intent intent) {
            toSpeaker(); // Android avisa justo antes de pasar el audio al parlante
        }
    };
    private final AudioDeviceCallback devices = new AudioDeviceCallback() {
        @Override
        public void onAudioDevicesRemoved(AudioDeviceInfo[] removed) {
            if (!Audio.hasHeadphones(RestService.this)) toSpeaker();
        }
    };

    // ── Respaldo ────────────────────────────────────────────────────────────

    private static PendingIntent backupIntent(Context c, int id) {
        Intent i = new Intent(c, RestService.class).setAction(BACKUP).putExtra("id", id);
        return PendingIntent.getForegroundService(c, id, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    /** Sin permiso de alarma exacta no hay respaldo, y nada más cambia. */
    private void backup(int id, long end) {
        AlarmManager am = getSystemService(AlarmManager.class);
        boolean ok = Build.VERSION.SDK_INT < Build.VERSION_CODES.S || am.canScheduleExactAlarms();
        if (ok) {
            try {
                am.setAlarmClock(new AlarmManager.AlarmClockInfo(end + MARGIN, Notif.open(this)), backupIntent(this, id));
            } catch (SecurityException e) {
                ok = false;
            }
        }
        Runs.set(this, id, "respaldo", ok);
    }

    private static void cancelBackup(Context c, int id) {
        c.getSystemService(AlarmManager.class).cancel(backupIntent(c, id));
    }

    /** Cancela lo que quede pendiente y vacía el plan. */
    static void cancelBackups(Context c) {
        Plan p = Plan.load(c, KEY);
        for (int i = 0; i < p.items.length(); i++) cancelBackup(c, p.items.optJSONObject(i).optInt("id"));
        new Plan().save(c, KEY);
    }

    // ── Ciclo ───────────────────────────────────────────────────────────────

    private PendingIntent action(String action, int id) {
        Intent i = new Intent(this, RestService.class).setAction(action).putExtra("id", id);
        return PendingIntent.getService(this, id * 10 + action.length(), i,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    private void awake() {
        if (wake == null) {
            wake = getSystemService(PowerManager.class).newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "cmdr:descanso");
            wake.setReferenceCounted(false);
        }
        wake.acquire(30 * 60 * 1000L);
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        String what = intent == null ? "" : String.valueOf(intent.getAction());
        int id = intent == null ? 0 : intent.getIntExtra("id", 0);
        Notif.channels(this);
        // Recién arrancado (Android lo había cerrado) no hay nada en memoria: el plan está guardado.
        boolean cold = foregroundId == 0;
        if (cold) plan = Plan.load(this, KEY);
        switch (what) {
            case START:
                stopSound();
                plan = Plan.load(this, KEY);
                awake();
                for (int i = 0; i < plan.items.length(); i++) {
                    org.json.JSONObject item = plan.items.optJSONObject(i);
                    backup(item.optInt("id"), item.optLong("fin"));
                }
                arm();
                break;
            case BACKUP:
                onBackup(id, cold);
                break;
            case SKIP:
                Runs.event(this, id, "saltar");
                cancelBackup(this, id);
                plan.remove(id);
                arm();
                break;
            case MORE:
                if (!plan.empty()) {
                    plan.delayFirst(15000);
                    Runs.set(this, id, "plan", plan.firstEnd());
                    Runs.event(this, id, "+15");
                    backup(plan.firstId(), plan.firstEnd());
                    arm();
                }
                break;
            case STOP:
                Runs.event(this, id, "apagar");
                stopSound();
                if (plan.empty()) leaveForeground(STOP_FOREGROUND_REMOVE);
                getSystemService(NotificationManager.class).cancel(id);
                if (cold && !plan.empty()) {
                    awake();
                    arm();
                }
                finishIfIdle();
                break;
            default:
                finishIfIdle();
        }
        return START_NOT_STICKY;
    }

    /** La alarma de respaldo: el proceso puede venir recién arrancado, sin nada en memoria. */
    private void onBackup(int id, boolean cold) {
        // Quien arranca un servicio en primer plano tiene que ponerlo en primer plano, haya o no algo que hacer.
        if (cold) {
            foreground(ONGOING_ID, Notif.countdown(this, System.currentTimeMillis(), plan.next,
                    action(SKIP, id), action(MORE, id)));
        } else {
            foreground(foregroundId, foregroundNotification);
        }
        if (plan.has(id)) {
            awake();
            fire(cold ? "respaldo, con la app cerrada" : "servicio, despertado por el respaldo");
        } else if (cold) {
            leaveForeground(STOP_FOREGROUND_REMOVE);
            finishIfIdle();
        }
    }

    /** Arma el primer descanso pendiente, o cierra el servicio si no queda ninguno. */
    private void arm() {
        handler.removeCallbacks(fireTimer);
        plan.save(this, KEY);
        if (plan.empty()) {
            if (player == null) {
                leaveForeground(STOP_FOREGROUND_REMOVE);
                stopSelf();
            }
            return;
        }
        foreground(ONGOING_ID, Notif.countdown(this, plan.firstEnd(), plan.next,
                action(SKIP, plan.firstId()), action(MORE, plan.firstId())));
        handler.postDelayed(fireTimer, Math.max(0, plan.firstEnd() - System.currentTimeMillis()));
    }

    private void fire(String via) {
        if (plan.empty()) return;
        int id = plan.firstId();
        cancelBackup(this, id);
        Runs.fired(this, id, via);
        plan.remove(id);
        plan.save(this, KEY);
        play(id);
        Notification done = Notif.finished(this, plan.next, action(STOP, id));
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

    private void foreground(int id, Notification n) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
            startForeground(id, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE);
        } else {
            startForeground(id, n);
        }
        foregroundId = id;
        foregroundNotification = n;
    }

    private void leaveForeground(int how) {
        stopForeground(how);
        foregroundId = 0;
        foregroundNotification = null;
    }

    // ── Sonido ──────────────────────────────────────────────────────────────

    private void play(int id) {
        stopSound();
        ringing = id;
        start(Audio.hasHeadphones(this));
        ContextCompat.registerReceiver(this, noisy, new IntentFilter(AudioManager.ACTION_AUDIO_BECOMING_NOISY),
                ContextCompat.RECEIVER_EXPORTED); // aviso protegido: solo lo puede mandar el sistema
        getSystemService(AudioManager.class).registerAudioDeviceCallback(devices, handler);
        handler.postDelayed(silence, CAP);
    }

    private static AudioAttributes attributes(boolean headphones) {
        return new AudioAttributes.Builder()
                .setUsage(headphones ? AudioAttributes.USAGE_MEDIA : AudioAttributes.USAGE_ALARM)
                .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                .build();
    }

    private boolean requestFocus(AudioAttributes attrs) {
        focus = new AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT_MAY_DUCK)
                .setAudioAttributes(attrs)
                .build();
        return getSystemService(AudioManager.class).requestAudioFocus(focus) == AudioManager.AUDIOFOCUS_REQUEST_GRANTED;
    }

    /** Un solo reproductor: siempre se llama sin ninguno andando. */
    private void start(boolean headphones) {
        AudioAttributes attrs = attributes(headphones);
        boolean granted = requestFocus(attrs);
        if (!granted && headphones) {
            // Android 17 no deja sonar como multimedia a un servicio que arrancó una alarma (el respaldo); como alarma sí.
            Runs.event(this, ringing, "Android negó multimedia: sonó como alarma");
            headphones = false;
            attrs = attributes(false);
            granted = requestFocus(attrs);
        }
        onHeadphones = headphones;
        int id = ringing;
        Runs.set(this, id, "foco", granted);
        Runs.set(this, id, "uso", headphones ? "multimedia" : "alarma");
        AudioManager am = getSystemService(AudioManager.class);
        player = MediaPlayer.create(this, R.raw.fin, attrs, am.generateAudioSessionId());
        if (player == null) {
            Runs.event(this, id, "no se pudo crear el reproductor");
            return;
        }
        player.setLooping(true);
        player.start();
        MediaPlayer current = player;
        handler.postDelayed(() -> {
            if (player == current) recordOutput(id);
        }, 800);
    }

    /** Por dónde está saliendo de verdad, según el reproductor. */
    private void recordOutput(int id) {
        StringBuilder out = new StringBuilder();
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.BAKLAVA) {
            for (AudioDeviceInfo d : player.getRoutedDevices()) {
                out.append(out.length() == 0 ? "" : " y ").append(Audio.name(d.getType()));
            }
        } else if (player.getRoutedDevice() != null) {
            out.append(Audio.name(player.getRoutedDevice().getType()));
        }
        Runs.set(this, id, "salida", out.length() == 0 ? "no informada" : out.toString());
    }

    /** Se fueron los audífonos con el aviso sonando: sigue por el parlante, como alarma. */
    private void toSpeaker() {
        if (player == null || !onHeadphones) return;
        Runs.event(this, ringing, "audífonos desconectados: pasó al parlante");
        releasePlayer();
        start(false);
    }

    private void releasePlayer() {
        if (player != null) {
            player.release();
            player = null;
        }
        if (focus != null) {
            getSystemService(AudioManager.class).abandonAudioFocusRequest(focus);
            focus = null;
        }
    }

    private void stopSound() {
        handler.removeCallbacks(silence);
        if (ringing != 0) {
            try {
                unregisterReceiver(noisy);
            } catch (IllegalArgumentException ignored) {}
            getSystemService(AudioManager.class).unregisterAudioDeviceCallback(devices);
        }
        ringing = 0;
        releasePlayer();
    }

    private void onCap() {
        if (ringing != 0) Runs.event(this, ringing, "tope 30 s");
        stopSound();
        finishIfIdle();
    }

    private void finishIfIdle() {
        if (!plan.empty() || player != null) return;
        leaveForeground(STOP_FOREGROUND_DETACH); // si el aviso de término sigue ahí, se queda
        stopSelf();
    }

    @Override
    public void onDestroy() {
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
