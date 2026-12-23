package com.ahyan3.shinro;

import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import android.view.HapticFeedbackConstants;
import android.view.View;
import androidx.core.content.FileProvider;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;

/** Opens one of the app's own attachments in the phone's viewer, read only. */
@CapacitorPlugin(name = "Viewer")
public class ViewerPlugin extends Plugin {

    /** A short touch response. It follows the phone's own touch feedback setting and needs no permission. */
    @PluginMethod
    public void buzz(PluginCall call) {
        String kind = call.getString("kind", "tick");
        int type = HapticFeedbackConstants.KEYBOARD_TAP;
        if (Build.VERSION.SDK_INT >= 30) {
            if ("ok".equals(kind)) type = HapticFeedbackConstants.CONFIRM;
            else if ("no".equals(kind)) type = HapticFeedbackConstants.REJECT;
        }
        final int effect = type;
        getActivity().runOnUiThread(() -> {
            View view = getBridge().getWebView();
            if (view != null) view.performHapticFeedback(effect);
            call.resolve();
        });
    }

    /** Keeps the few words the home screen widget shows, then redraws it. */
    @PluginMethod
    public void widget(PluginCall call) {
        SharedPreferences.Editor e = getContext().getSharedPreferences(NextWidget.STORE, 0).edit();
        for (String k : NextWidget.KEYS) e.putString(k, call.getString(k, ""));
        e.apply();
        NextWidget.refresh(getContext());
        call.resolve();
    }

    /** Opens this app's page in the phone settings. */
    @PluginMethod
    public void settings(PluginCall call) {
        try {
            Uri app = Uri.fromParts("package", getContext().getPackageName(), null);
            getActivity().startActivity(new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, app));
            call.resolve();
        } catch (ActivityNotFoundException e) {
            call.reject("No settings");
        }
    }

    @PluginMethod
    public void open(PluginCall call) {
        try {
            File dir = new File(getContext().getFilesDir(), "att").getCanonicalFile();
            File file = new File(Uri.parse(call.getString("url", "")).getPath()).getCanonicalFile();
            if (!dir.equals(file.getParentFile())) {
                call.reject("Not an attachment");
                return;
            }
            Uri uri = FileProvider.getUriForFile(getContext(), getContext().getPackageName() + ".fileprovider", file);
            Intent intent = new Intent(Intent.ACTION_VIEW);
            intent.setDataAndType(uri, call.getString("mime", "application/pdf"));
            intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            getActivity().startActivity(intent);
            call.resolve();
        } catch (ActivityNotFoundException e) {
            call.reject("No viewer");
        } catch (Exception e) {
            call.reject("Could not open");
        }
    }
}
