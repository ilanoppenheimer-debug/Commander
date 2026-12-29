package cl.ironcommander.prueba;

import android.app.AlarmManager;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** Variante B: notificación con cronómetro + setAlarmClock. Sin servicio. */
public class RestReceiver extends BroadcastReceiver {

    static final String KEY = "planB";
    static final int COUNT_ID = 10;
    static final String FIRE = "fin";
    static final String SKIP = "saltar";
    static final String MORE = "mas15";
    static final String STOP = "apagar";

    private static PendingIntent pi(Context c, String action, int id) {
        Intent i = new Intent(c, RestReceiver.class).setAction(action).putExtra("id", id);
        return PendingIntent.getBroadcast(c, id, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    static void schedule(Context c, int id, long end) {
        c.getSystemService(AlarmManager.class)
                .setAlarmClock(new AlarmManager.AlarmClockInfo(end, Notif.open(c)), pi(c, FIRE, id));
    }

    static void cancelAll(Context c) {
        Plan p = Plan.load(c, KEY);
        for (int i = 0; i < p.items.length(); i++) {
            c.getSystemService(AlarmManager.class).cancel(pi(c, FIRE, p.items.optJSONObject(i).optInt("id")));
        }
        new Plan().save(c, KEY);
        c.getSystemService(NotificationManager.class).cancel(COUNT_ID);
    }

    static void showCountdown(Context c, Plan p) {
        NotificationManager nm = c.getSystemService(NotificationManager.class);
        if (p.empty()) {
            nm.cancel(COUNT_ID);
            return;
        }
        nm.notify(COUNT_ID, Notif.countdown(c, "B", p.firstEnd(), p.next,
                pi(c, SKIP, p.firstId()), pi(c, MORE, p.firstId())));
    }

    @Override
    public void onReceive(Context c, Intent intent) {
        int id = intent.getIntExtra("id", 0);
        Plan p = Plan.load(c, KEY);
        NotificationManager nm = c.getSystemService(NotificationManager.class);
        Notif.channels(c);
        switch (String.valueOf(intent.getAction())) {
            case FIRE:
                Runs.fired(c, id);
                String channel = p.stream.equals("alarma") ? Notif.END_ALARM : Notif.END_NOTIF;
                nm.notify(id, Notif.finished(c, "B", channel, p.next, pi(c, STOP, id)));
                p.remove(id);
                break;
            case SKIP:
                c.getSystemService(AlarmManager.class).cancel(pi(c, FIRE, id));
                Runs.event(c, id, "saltar");
                p.remove(id);
                break;
            case MORE:
                if (p.empty()) return;
                p.delayFirst(15000);
                schedule(c, id, p.firstEnd());
                Runs.set(c, id, "plan", p.firstEnd());
                Runs.event(c, id, "+15");
                break;
            case STOP:
                nm.cancel(id);
                Runs.event(c, id, "apagar");
                return;
            default:
                return;
        }
        p.save(c, KEY);
        showCountdown(c, p);
    }
}
