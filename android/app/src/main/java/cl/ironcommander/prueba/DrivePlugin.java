package cl.ironcommander.prueba;

import android.accounts.Account;
import android.app.Activity;
import android.os.Process;
import android.os.SystemClock;
import androidx.activity.result.ActivityResult;
import androidx.activity.result.ActivityResultLauncher;
import androidx.activity.result.IntentSenderRequest;
import androidx.activity.result.contract.ActivityResultContracts;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.android.gms.auth.api.identity.AuthorizationRequest;
import com.google.android.gms.auth.api.identity.AuthorizationResult;
import com.google.android.gms.auth.api.identity.ClearTokenRequest;
import com.google.android.gms.auth.api.identity.Identity;
import com.google.android.gms.common.api.ApiException;
import com.google.android.gms.common.api.Scope;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.Collections;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/**
 * Etapa 0B: entrada nativa a Google y lectura de Drive con drive.file, con una cuenta de prueba.
 * SOLO LECTURA: drive.file permite escribir, así que la garantía es que aquí no hay más método que GET.
 * El token no sale de esta clase ni se guarda; a la pantalla va una huella, para saber si cambió.
 */
@CapacitorPlugin(name = "Drive")
public class DrivePlugin extends Plugin {

    private static final String SCOPE = "https://www.googleapis.com/auth/drive.file";
    private static final String API = "https://www.googleapis.com/drive/v3/";
    private static final int MAX_BYTES = 20 * 1024 * 1024;
    // Cuándo arrancó este proceso: si cambia entre dos lecturas, la app se cerró entremedio.
    private static final long STARTED =
            System.currentTimeMillis() - SystemClock.elapsedRealtime() + Process.getStartElapsedRealtime();

    private final ExecutorService network = Executors.newSingleThreadExecutor();
    private ActivityResultLauncher<IntentSenderRequest> window;
    private PluginCall pending;
    private String expected;

    @Override
    public void load() {
        window = getBridge().registerForActivityResult(new ActivityResultContracts.StartIntentSenderForResult(), this::onWindow);
    }

    /** `correo`: la cuenta de prueba. Con otra cuenta no se lista ni se lee nada. */
    @PluginMethod
    public void leer(PluginCall call) {
        String email = call.getString("correo", "").trim();
        if (email.isEmpty()) {
            call.reject("Falta el correo de la cuenta de prueba");
            return;
        }
        if (pending != null) {
            call.reject("Ya hay una lectura en curso");
            return;
        }
        pending = call;
        expected = email;
        AuthorizationRequest request = AuthorizationRequest.builder()
                .setRequestedScopes(Collections.singletonList(new Scope(SCOPE)))
                .setAccount(new Account(email, "com.google"))
                .build();
        Identity.getAuthorizationClient(getActivity())
                .authorize(request)
                .addOnSuccessListener(result -> {
                    if (!result.hasResolution()) {
                        read(result, false);
                        return;
                    }
                    try {
                        window.launch(new IntentSenderRequest.Builder(result.getPendingIntent().getIntentSender()).build());
                    } catch (RuntimeException e) {
                        fail(true, "No se pudo abrir la ventana de Google: " + e.getMessage());
                    }
                })
                .addOnFailureListener(e -> fail(false, describe(e)));
    }

    private void onWindow(ActivityResult activityResult) {
        if (pending == null) return;
        try {
            AuthorizationResult result = Identity.getAuthorizationClient(getActivity())
                    .getAuthorizationResultFromIntent(activityResult.getData());
            read(result, true);
        } catch (ApiException e) {
            boolean cancelled = activityResult.getResultCode() == Activity.RESULT_CANCELED;
            fail(true, (cancelled ? "Se cerró la ventana de Google. " : "") + describe(e));
        }
    }

    private static String describe(Exception e) {
        if (e instanceof ApiException) return "código " + ((ApiException) e).getStatusCode() + ": " + e.getMessage();
        return e.getClass().getSimpleName() + ": " + e.getMessage();
    }

    private void done(JSObject out) {
        PluginCall call = pending;
        pending = null;
        if (call != null) call.resolve(out);
    }

    private JSObject base(boolean shownWindow) {
        JSObject out = new JSObject();
        out.put("ventana", shownWindow);
        out.put("arranque", STARTED);
        return out;
    }

    private void fail(boolean shownWindow, String message) {
        JSObject out = base(shownWindow);
        out.put("error", message);
        done(out);
    }

    private void read(AuthorizationResult result, boolean shownWindow) {
        String token = result.getAccessToken();
        if (token == null) {
            fail(shownWindow, "Google no entregó un token");
            return;
        }
        String email = expected;
        network.execute(() -> {
            JSObject out = base(shownWindow);
            try {
                out.put("huella", fingerprint(token));
                String owner = new JSONObject(get(API + "about?fields=user(emailAddress)", token))
                        .getJSONObject("user").getString("emailAddress");
                boolean matches = owner.equalsIgnoreCase(email);
                out.put("coincide", matches);
                if (!matches) {
                    // Otra cuenta: se descarta el token y no se revoca (revocar quitaría también el permiso de la web).
                    Identity.getAuthorizationClient(getActivity())
                            .clearToken(ClearTokenRequest.builder().setToken(token).build());
                } else {
                    listAndRead(out, token);
                }
            } catch (IOException | JSONException | NoSuchAlgorithmException | RuntimeException e) {
                out.put("error", e.getClass().getSimpleName() + ": " + e.getMessage());
            }
            getActivity().runOnUiThread(() -> done(out));
        });
    }

    /** Todo lo que drive.file deja ver, sin filtrar por carpeta, y las cuentas del respaldo más nuevo. */
    private static void listAndRead(JSObject out, String token) throws IOException, JSONException {
        JSONObject page = new JSONObject(get(API
                + "files?q=trashed%3Dfalse&orderBy=createdTime%20desc&pageSize=100"
                + "&fields=nextPageToken,files(id,name,mimeType,size,createdTime)", token));
        JSONArray files = page.getJSONArray("files");
        JSArray list = new JSArray();
        JSONObject newest = null;
        for (int i = 0; i < files.length(); i++) {
            JSONObject f = files.getJSONObject(i);
            boolean folder = f.optString("mimeType").equals("application/vnd.google-apps.folder");
            list.put(new JSObject().put("nombre", f.optString("name")).put("carpeta", folder)
                    .put("bytes", f.optLong("size")).put("creado", f.optString("createdTime")));
            if (newest == null && !folder && f.optString("name").endsWith(".json")) newest = f;
        }
        out.put("archivos", list);
        out.put("hayMas", page.has("nextPageToken"));
        if (newest == null) return;
        JSObject backup = new JSObject();
        backup.put("nombre", newest.optString("name"));
        try {
            JSONObject data = new JSONObject(get(API + "files/" + newest.getString("id") + "?alt=media", token))
                    .getJSONObject("data");
            backup.put("sesiones", data.getJSONArray("history").length());
            backup.put("rutinas", data.getJSONArray("routines").length());
        } catch (IOException | JSONException e) {
            backup.put("error", e.getMessage());
        }
        out.put("leido", backup);
    }

    private static String get(String url, String token) throws IOException {
        HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
        try {
            c.setRequestMethod("GET");
            c.setConnectTimeout(20000);
            c.setReadTimeout(30000);
            c.setRequestProperty("Authorization", "Bearer " + token);
            int status = c.getResponseCode();
            if (status != 200) {
                InputStream err = c.getErrorStream();
                String body = err == null ? "" : text(err);
                throw new IOException("HTTP " + status + " " + body.substring(0, Math.min(300, body.length())));
            }
            return text(c.getInputStream());
        } finally {
            c.disconnect();
        }
    }

    private static String text(InputStream in) throws IOException {
        try (InputStream source = in; ByteArrayOutputStream bytes = new ByteArrayOutputStream()) {
            byte[] chunk = new byte[16384];
            for (int n; (n = source.read(chunk)) > 0; ) {
                bytes.write(chunk, 0, n);
                if (bytes.size() > MAX_BYTES) throw new IOException("Respuesta demasiado grande");
            }
            return new String(bytes.toByteArray(), StandardCharsets.UTF_8);
        }
    }

    private static String fingerprint(String token) throws NoSuchAlgorithmException {
        byte[] hash = MessageDigest.getInstance("SHA-256").digest(token.getBytes(StandardCharsets.UTF_8));
        return String.format("%02x%02x%02x%02x", hash[0], hash[1], hash[2], hash[3]);
    }
}
