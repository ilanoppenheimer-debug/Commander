package cl.ironcommander.prueba;

import android.content.Context;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/** Descansos pendientes de una variante: uno, o una tanda. */
final class Plan {

    JSONArray items = new JSONArray(); // {id, fin}
    String next = "";
    String stream = "alarma";

    static Plan load(Context c, String key) {
        Plan p = new Plan();
        try {
            JSONObject o = new JSONObject(Runs.prefs(c).getString(key, "{}"));
            if (o.has("items")) p.items = o.getJSONArray("items");
            p.next = o.optString("next", "");
            p.stream = o.optString("stream", "alarma");
        } catch (JSONException ignored) {}
        return p;
    }

    void save(Context c, String key) {
        try {
            JSONObject o = new JSONObject().put("items", items).put("next", next).put("stream", stream);
            Runs.prefs(c).edit().putString(key, o.toString()).commit();
        } catch (JSONException ignored) {}
    }

    boolean empty() {
        return items.length() == 0;
    }

    int firstId() {
        return items.optJSONObject(0).optInt("id");
    }

    long firstEnd() {
        return items.optJSONObject(0).optLong("fin");
    }

    void add(int id, long end) {
        try {
            items.put(new JSONObject().put("id", id).put("fin", end));
        } catch (JSONException ignored) {}
    }

    boolean has(int id) {
        for (int i = 0; i < items.length(); i++) if (items.optJSONObject(i).optInt("id") == id) return true;
        return false;
    }

    void remove(int id) {
        for (int i = items.length() - 1; i >= 0; i--) if (items.optJSONObject(i).optInt("id") == id) items.remove(i);
    }

    String endChannel() {
        return stream.equals("alarma") ? Notif.END_ALARM : Notif.END_NOTIF;
    }

    void delayFirst(long ms) {
        try {
            items.optJSONObject(0).put("fin", firstEnd() + ms);
        } catch (JSONException ignored) {}
    }
}
