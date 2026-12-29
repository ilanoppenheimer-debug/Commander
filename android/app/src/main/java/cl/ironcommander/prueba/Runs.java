package cl.ironcommander.prueba;

import android.app.KeyguardManager;
import android.content.Context;
import android.content.SharedPreferences;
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

    static synchronized void planned(Context c, String variant, int id, long end) {
        try {
            JSONArray a = all(c);
            a.put(new JSONObject().put("variante", variant).put("id", id).put("plan", end).put("eventos", new JSONArray()));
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

    static void fired(Context c, int id) {
        PowerManager pm = c.getSystemService(PowerManager.class);
        set(c, id, "real", System.currentTimeMillis());
        set(c, id, "doze", pm.isDeviceIdleMode());
        set(c, id, "pantalla", pm.isInteractive());
    }
}
