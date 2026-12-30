package cl.ironcommander.prueba;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import androidx.core.app.NotificationCompat;

/** Notificaciones del descanso. */
final class Notif {

    static final String COUNT = "cuenta";
    static final String END = "fin_sin_sonido";

    private Notif() {}

    static void channels(Context c) {
        NotificationManager nm = c.getSystemService(NotificationManager.class);
        NotificationChannel count = new NotificationChannel(COUNT, "Cuenta del descanso", NotificationManager.IMPORTANCE_DEFAULT);
        count.setSound(null, null);
        count.enableVibration(false);
        count.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
        nm.createNotificationChannel(count);
        // El sonido lo pone el servicio; el aviso de término es mudo.
        NotificationChannel end = new NotificationChannel(END, "Fin del descanso", NotificationManager.IMPORTANCE_HIGH);
        end.setSound(null, null);
        end.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
        nm.createNotificationChannel(end);
    }

    static PendingIntent open(Context c) {
        Intent i = new Intent(c, MainActivity.class).setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP);
        return PendingIntent.getActivity(c, 0, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    private static NotificationCompat.Builder base(Context c, String channel, String title, String next) {
        return new NotificationCompat.Builder(c, channel)
                .setSmallIcon(R.drawable.ic_stat)
                .setContentTitle(title)
                .setContentText(next)
                .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
                .setContentIntent(open(c));
    }

    static Notification countdown(Context c, long end, String next, PendingIntent skip, PendingIntent more) {
        return base(c, COUNT, "Descanso", next)
                .setUsesChronometer(true)
                .setChronometerCountDown(true)
                .setWhen(end)
                .setShowWhen(true)
                .setOngoing(true)
                .setOnlyAlertOnce(true)
                .setCategory(NotificationCompat.CATEGORY_STOPWATCH)
                .addAction(0, "Saltar", skip)
                .addAction(0, "+15", more)
                .build();
    }

    static Notification finished(Context c, String next, PendingIntent stop) {
        return base(c, END, "Descanso terminado", next)
                .setCategory(NotificationCompat.CATEGORY_ALARM)
                .setPriority(NotificationCompat.PRIORITY_HIGH)
                .addAction(0, "Apagar", stop)
                .build();
    }
}
