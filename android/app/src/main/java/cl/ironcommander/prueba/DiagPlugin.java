package cl.ironcommander.prueba;

import android.app.AlarmManager;
import android.app.NotificationManager;
import android.content.Intent;
import android.os.Build;
import android.os.PowerManager;
import android.service.notification.StatusBarNotification;
import androidx.core.content.ContextCompat;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import org.json.JSONArray;
import org.json.JSONException;

@CapacitorPlugin(name = "Diag")
public class DiagPlugin extends Plugin {

    @PluginMethod
    public void info(PluginCall call) {
        NotificationManager nm = getContext().getSystemService(NotificationManager.class);
        PowerManager pm = getContext().getSystemService(PowerManager.class);
        AlarmManager am = getContext().getSystemService(AlarmManager.class);
        JSObject o = new JSObject();
        o.put("telefono", Build.MANUFACTURER + " " + Build.MODEL);
        o.put("android", Build.VERSION.RELEASE + " (API " + Build.VERSION.SDK_INT + ")");
        o.put("notificaciones", nm.areNotificationsEnabled());
        o.put("alarmaExacta", Build.VERSION.SDK_INT < Build.VERSION_CODES.S || am.canScheduleExactAlarms());
        o.put("sinOptimizarBateria", pm.isIgnoringBatteryOptimizations(getContext().getPackageName()));
        call.resolve(o);
    }

    /** B o C. `finales`: horas de término en ms; `ids`: uno por cada una. */
    @PluginMethod
    public void start(PluginCall call) {
        String variant = call.getString("variante", "B");
        JSArray ends = call.getArray("finales");
        JSArray ids = call.getArray("ids");
        Plan p = new Plan();
        p.next = call.getString("sigue", "");
        p.stream = call.getString("volumen", "notificacion");
        try {
            Notif.channels(getContext());
            stop();
            for (int i = 0; i < ends.length(); i++) p.add(ids.getInt(i), ends.getLong(i));
            for (int i = 0; i < ends.length(); i++) Runs.planned(getContext(), variant, ids.getInt(i), ends.getLong(i));
            if (variant.equals("B")) {
                p.save(getContext(), RestReceiver.KEY);
                for (int i = 0; i < ends.length(); i++) RestReceiver.schedule(getContext(), ids.getInt(i), ends.getLong(i));
                RestReceiver.showCountdown(getContext(), p);
            } else {
                p.save(getContext(), RestService.KEY);
                ContextCompat.startForegroundService(getContext(),
                        new Intent(getContext(), RestService.class).setAction(RestService.START));
            }
            call.resolve();
        } catch (JSONException | RuntimeException e) {
            call.reject(e.getClass().getSimpleName() + ": " + e.getMessage());
        }
    }

    private void stop() {
        RestReceiver.cancelAll(getContext());
        new Plan().save(getContext(), RestService.KEY);
        getContext().stopService(new Intent(getContext(), RestService.class));
    }

    @PluginMethod
    public void cancelAll(PluginCall call) {
        stop();
        getContext().getSystemService(NotificationManager.class).cancelAll();
        call.resolve();
    }

    @PluginMethod
    public void runs(PluginCall call) {
        JSObject o = new JSObject();
        o.put("json", Runs.all(getContext()).toString());
        call.resolve(o);
    }

    @PluginMethod
    public void clearRuns(PluginCall call) {
        Runs.prefs(getContext()).edit().remove("runs").commit();
        call.resolve();
    }

    /** Notificaciones que siguen en la bandeja, con la hora en que se publicaron (así se mide la variante A). */
    @PluginMethod
    public void delivered(PluginCall call) {
        JSONArray list = new JSONArray();
        for (StatusBarNotification n : getContext().getSystemService(NotificationManager.class).getActiveNotifications()) {
            try {
                list.put(new org.json.JSONObject().put("id", n.getId()).put("hora", n.getPostTime()));
            } catch (JSONException ignored) {}
        }
        JSObject o = new JSObject();
        o.put("json", list.toString());
        call.resolve(o);
    }
}
