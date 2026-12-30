package cl.ironcommander.prueba;

import android.content.Context;
import android.media.AudioDeviceInfo;
import android.media.AudioManager;
import java.io.File;

/** Dónde hay salida de audio. Solo tipos de dispositivo: nunca su nombre, que puede llevar el de la persona. */
final class Audio {

    private Audio() {}

    /** Gancho de la prueba en emulador, que no tiene audífonos: un archivo en la carpeta privada de la app. */
    static boolean pretending(Context c) {
        return new File(c.getFilesDir(), "fingir-audifonos").exists();
    }

    static String name(int type) {
        switch (type) {
            case AudioDeviceInfo.TYPE_BUILTIN_SPEAKER:
            case AudioDeviceInfo.TYPE_BUILTIN_SPEAKER_SAFE: return "parlante";
            case AudioDeviceInfo.TYPE_BUILTIN_EARPIECE: return "auricular del teléfono";
            case AudioDeviceInfo.TYPE_WIRED_HEADSET:
            case AudioDeviceInfo.TYPE_WIRED_HEADPHONES: return "cable";
            case AudioDeviceInfo.TYPE_USB_HEADSET:
            case AudioDeviceInfo.TYPE_USB_DEVICE: return "USB";
            case AudioDeviceInfo.TYPE_BLUETOOTH_A2DP: return "Bluetooth";
            case AudioDeviceInfo.TYPE_BLE_HEADSET: return "Bluetooth LE";
            case AudioDeviceInfo.TYPE_BLE_SPEAKER: return "parlante Bluetooth LE";
            case AudioDeviceInfo.TYPE_HEARING_AID: return "audífono médico";
            default: return "tipo " + type;
        }
    }

    private static boolean isHeadphones(int type) {
        return type == AudioDeviceInfo.TYPE_WIRED_HEADSET || type == AudioDeviceInfo.TYPE_WIRED_HEADPHONES
                || type == AudioDeviceInfo.TYPE_USB_HEADSET || type == AudioDeviceInfo.TYPE_USB_DEVICE
                || type == AudioDeviceInfo.TYPE_BLUETOOTH_A2DP || type == AudioDeviceInfo.TYPE_BLE_HEADSET
                || type == AudioDeviceInfo.TYPE_HEARING_AID;
    }

    /** Qué audífonos hay conectados, o "no". */
    static String headphones(Context c) {
        StringBuilder found = new StringBuilder();
        for (AudioDeviceInfo d : c.getSystemService(AudioManager.class).getDevices(AudioManager.GET_DEVICES_OUTPUTS)) {
            if (isHeadphones(d.getType()) && found.indexOf(name(d.getType())) < 0) {
                found.append(found.length() == 0 ? "" : " y ").append(name(d.getType()));
            }
        }
        if (found.length() == 0) return pretending(c) ? "fingidos (prueba)" : "no";
        return found.toString();
    }

    static boolean hasHeadphones(Context c) {
        return !headphones(c).equals("no");
    }

    static String level(Context c, int stream) {
        AudioManager am = c.getSystemService(AudioManager.class);
        return am.getStreamVolume(stream) + "/" + am.getStreamMaxVolume(stream);
    }
}
