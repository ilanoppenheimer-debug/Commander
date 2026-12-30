package cl.ironcommander.prueba;

import android.app.KeyguardManager;
import android.content.Context;
import android.content.SharedPreferences;
import android.app.NotificationManager;
import android.media.AudioManager;
import android.os.PowerManager;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/** Registro de las variantes B y C: hora programada, hora real y estado del teléfono al sonar. */
final class Runs {

    private Runs() {}

    static SharedPreferences prefs(Context c) {
        return c.getSharedPreferences("diag", Context.MODE_PRIVATE);
    }

    static synchronized JSONArray all(Context c) {
        try {
            return new JSONArray(prefs(c).getString("runs", "[]"));
        } catch (JSONException e) {
            return new JSONArray();
        }
    }

    private static void save(Context c, JSONArray a) {
        prefs(c).edit().putString("runs", a.toString()).commit();
    }

    /** `grupo` es un descanso iniciado desde la pantalla (o una tanda): a él quedan atadas las respuestas Sí/No. */
    static synchronized void planned(Context c, int id, long end, int grupo) {
        try {
            JSONArray a = all(c);
            a.put(new JSONObject().put("variante", "C").put("id", id).put("plan", end)
                    .put("grupo", grupo).put("eventos", new JSONArray()));
            save(c, a);
        } catch (JSONException ignored) {}
    }

    /** La última fila con ese id (los ids se repiten entre corridas). */
    private static JSONObject last(JSONArray a, int id) throws JSONException {
        for (int i = a.length() - 1; i >= 0; i--) if (a.getJSONObject(i).getInt("id") == id) return a.getJSONObject(i);
        return null;
    }

    static synchronized void set(Context c, int id, String key, Object value) {
        try {
            JSONArray a = all(c);
            JSONObject r = last(a, id);
            if (r == null) return;
            r.put(key, value);
            save(c, a);
        } catch (JSONException ignored) {}
    }

    static synchronized void event(Context c, int id, String name) {
        try {
            JSONArray a = all(c);
            JSONObject r = last(a, id);
            if (r == null) return;
            KeyguardManager kg = c.getSystemService(KeyguardManager.class);
            r.getJSONArray("eventos").put(name + (kg.isKeyguardLocked() ? " (bloqueado)" : " (desbloqueado)"));
            save(c, a);
        } catch (JSONException ignored) {}
    }

    private static String ringer(AudioManager am) {
        int m = am.getRingerMode();
        return m == AudioManager.RINGER_MODE_SILENT ? "silencio" : m == AudioManager.RINGER_MODE_VIBRATE ? "vibración" : "normal";
    }

    private static String dnd(NotificationManager nm) {
        switch (nm.getCurrentInterruptionFilter()) {
            case NotificationManager.INTERRUPTION_FILTER_ALL: return "no";
            case NotificationManager.INTERRUPTION_FILTER_PRIORITY: return "sí (prioridad)";
            case NotificationManager.INTERRUPTION_FILTER_ALARMS: return "sí (solo alarmas)";
            case NotificationManager.INTERRUPTION_FILTER_NONE: return "sí (silencio total)";
            default: return "?";
        }
    }

    /** Anota cómo estaba el teléfono al sonar. `via`: quién lo hizo sonar. */
    static void fired(Context c, int id, String via) {
        PowerManager pm = c.getSystemService(PowerManager.class);
        AudioManager am = c.getSystemService(AudioManager.class);
        set(c, id, "real", System.currentTimeMillis());
        set(c, id, "via", via);
        set(c, id, "bloqueado", c.getSystemService(KeyguardManager.class).isKeyguardLocked());
        set(c, id, "timbre", ringer(am));
        set(c, id, "noMolestar", dnd(c.getSystemService(NotificationManager.class)));
        set(c, id, "audifonos", Audio.headphones(c));
        set(c, id, "nivelAlarma", Audio.level(c, AudioManager.STREAM_ALARM));
        set(c, id, "nivelMultimedia", Audio.level(c, AudioManager.STREAM_MUSIC));
        set(c, id, "doze", pm.isDeviceIdleMode());
    }
}
