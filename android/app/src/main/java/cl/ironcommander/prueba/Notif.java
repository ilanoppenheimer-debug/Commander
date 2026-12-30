package cl.ironcommander.prueba;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.media.AudioAttributes;
import android.net.Uri;
import androidx.core.app.NotificationCompat;

/** Notificaciones propias de B y C. */
final class Notif {

    static final String COUNT = "cuenta";
    static final String END_NOTIF = "fin2_notificaciones";
    static final String END_ALARM = "fin2_alarma";
    static final String END_SILENT = "fin_sin_sonido"; // C reproduce el sonido por su cuenta

    private Notif() {}

    static Uri sound(Context c) {
        return Uri.parse("android.resource://" + c.getPackageName() + "/" + R.raw.fin);
    }

    static void channels(Context c) {
        NotificationManager nm = c.getSystemService(NotificationManager.class);
        NotificationChannel count = new NotificationChannel(COUNT, "Cuenta del descanso", NotificationManager.IMPORTANCE_DEFAULT);
        count.setSound(null, null);
        count.enableVibration(false);
        count.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
        nm.createNotificationChannel(count);
        nm.createNotificationChannel(end(c, END_NOTIF, "Fin (volumen de notificaciones)", AudioAttributes.USAGE_NOTIFICATION));
        nm.createNotificationChannel(end(c, END_ALARM, "Fin (volumen de alarma)", AudioAttributes.USAGE_ALARM));
        NotificationChannel silent = new NotificationChannel(END_SILENT, "Fin (servicio)", NotificationManager.IMPORTANCE_HIGH);
        silent.setSound(null, null);
        silent.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
        nm.createNotificationChannel(silent);
    }

    private static NotificationChannel end(Context c, String id, String name, int usage) {
        NotificationChannel ch = new NotificationChannel(id, name, NotificationManager.IMPORTANCE_HIGH);
        ch.setSound(sound(c), new AudioAttributes.Builder()
                .setUsage(usage).setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build());
        ch.enableVibration(true);
        ch.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
        return ch;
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

    static Notification countdown(Context c, String variant, long end, String next, PendingIntent skip, PendingIntent more) {
        return base(c, COUNT, "Descanso (" + variant + ")", next)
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

    static Notification finished(Context c, String variant, String channel, String next, PendingIntent stop) {
        return base(c, channel, "Descanso terminado (" + variant + ")", next)
                .setCategory(NotificationCompat.CATEGORY_ALARM)
                .setPriority(NotificationCompat.PRIORITY_HIGH)
                .addAction(0, "Apagar", stop)
                .build();
    }
}
