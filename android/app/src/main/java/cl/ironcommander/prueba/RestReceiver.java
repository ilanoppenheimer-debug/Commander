package cl.ironcommander.prueba;

import android.app.AlarmManager;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/**
 * Alarmas del sistema (setAlarmClock). En B son el aviso mismo: notificación con cronómetro, sin servicio. En C son el
 * respaldo por si Android cierra el servicio: suenan `MARGIN` ms después, y solo si el descanso sigue pendiente.
 */
public class RestReceiver extends BroadcastReceiver {

    static final String KEY = "planB";
    static final int COUNT_ID = 10;
    static final long MARGIN = 2000; // C: ventaja para el servicio antes de que actúe el respaldo
    static final String FIRE = "fin";
    static final String BACKUP = "respaldo";
    static final String SKIP = "saltar";
    static final String MORE = "mas15";
    static final String STOP = "apagar";

    private static PendingIntent pi(Context c, String action, int id) {
        Intent i = new Intent(c, RestReceiver.class).setAction(action).putExtra("id", id);
        return PendingIntent.getBroadcast(c, id, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    private static void alarm(Context c, long at, PendingIntent operation) {
        c.getSystemService(AlarmManager.class)
                .setAlarmClock(new AlarmManager.AlarmClockInfo(at, Notif.open(c)), operation);
    }

    static void schedule(Context c, int id, long end) {
        alarm(c, end, pi(c, FIRE, id));
    }

    static void backup(Context c, int id, long end) {
        alarm(c, end + MARGIN, pi(c, BACKUP, id));
    }

    static void cancel(Context c, String action, int id) {
        c.getSystemService(AlarmManager.class).cancel(pi(c, action, id));
    }

    /** Cancela lo pendiente de B y los respaldos de C. */
    static void cancelAll(Context c) {
        Plan b = Plan.load(c, KEY);
        for (int i = 0; i < b.items.length(); i++) cancel(c, FIRE, b.items.optJSONObject(i).optInt("id"));
        Plan s = Plan.load(c, RestService.KEY);
        for (int i = 0; i < s.items.length(); i++) cancel(c, BACKUP, s.items.optJSONObject(i).optInt("id"));
        new Plan().save(c, KEY);
        new Plan().save(c, RestService.KEY);
        c.getSystemService(NotificationManager.class).cancel(COUNT_ID);
    }

    static void showCountdown(Context c, Plan p, String variant) {
        NotificationManager nm = c.getSystemService(NotificationManager.class);
        if (p.empty()) {
            nm.cancel(COUNT_ID);
            return;
        }
        nm.notify(COUNT_ID, Notif.countdown(c, variant, p.firstEnd(), p.next,
                pi(c, SKIP, p.firstId()), pi(c, MORE, p.firstId())));
    }

    private static void ring(Context c, Plan p, int id, String variant, String via) {
        Runs.fired(c, id, via);
        c.getSystemService(NotificationManager.class)
                .notify(id, Notif.finished(c, variant, p.endChannel(), p.next, pi(c, STOP, id)));
    }

    @Override
    public void onReceive(Context c, Intent intent) {
        int id = intent.getIntExtra("id", 0);
        String action = String.valueOf(intent.getAction());
        Notif.channels(c);
        if (action.equals(STOP)) {
            c.getSystemService(NotificationManager.class).cancel(id);
            Runs.event(c, id, "apagar");
            return;
        }
        // Los ids de B son 1xx y los de C 2xx.
        boolean service = id >= 200;
        String key = service ? RestService.KEY : KEY;
        String variant = service ? "C" : "B";
        Plan p = Plan.load(c, key);
        if (!p.has(id)) return; // ya sonó, se saltó o se canceló: nunca dos veces
        switch (action) {
            case FIRE:
                ring(c, p, id, variant, "alarma");
                p.remove(id);
                break;
            case BACKUP:
                if (RestService.active != null) {
                    // El servicio sigue vivo pero no ha sonado: suena él, y solo él.
                    RestService.active.fire("servicio, despertado por el respaldo");
                    return;
                }
                ring(c, p, id, variant, "respaldo");
                p.remove(id);
                break;
            case SKIP:
                cancel(c, service ? BACKUP : FIRE, id);
                Runs.event(c, id, "saltar");
                p.remove(id);
                break;
            case MORE:
                p.delayFirst(15000);
                if (service) backup(c, id, p.firstEnd());
                else schedule(c, id, p.firstEnd());
                Runs.set(c, id, "plan", p.firstEnd());
                Runs.event(c, id, "+15");
                break;
            default:
                return;
        }
        p.save(c, key);
        showCountdown(c, p, variant);
    }
}
