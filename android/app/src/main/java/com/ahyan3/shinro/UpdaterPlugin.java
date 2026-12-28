package com.ahyan3.shinro;

import android.content.Intent;
import android.content.pm.PackageInfo;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import androidx.core.content.FileProvider;
import androidx.core.content.pm.PackageInfoCompat;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.security.MessageDigest;

/** Downloads a newer version of this app from its own release page and hands it to Android, which checks the signature and asks. */
@CapacitorPlugin(name = "Updater")
public class UpdaterPlugin extends Plugin {

    private static final String FROM = "https://github.com/Ahyan3/adv160-tracker/releases/download/";

    private File file() {
        return new File(new File(getContext().getCacheDir(), "update"), "update.apk");
    }

    private PackageInfo mine() throws Exception {
        return getContext().getPackageManager().getPackageInfo(getContext().getPackageName(), 0);
    }

    @PluginMethod
    public void version(PluginCall call) {
        try {
            PackageInfo p = mine(), old = getContext().getPackageManager().getPackageArchiveInfo(file().getPath(), 0);
            if (old == null || PackageInfoCompat.getLongVersionCode(old) <= PackageInfoCompat.getLongVersionCode(p)) file().delete();
            JSObject r = new JSObject();
            r.put("name", p.versionName);
            call.resolve(r);
        } catch (Exception e) {
            call.reject("No version");
        }
    }

    @PluginMethod
    public void get(PluginCall call) {
        final String url = call.getString("url", ""), sha = call.getString("sha", "");
        final long size = call.getInt("size", 0);
        if (!url.startsWith(FROM) || url.contains("..") || sha.length() != 64 || size <= 0) {
            call.reject("Not this app");
            return;
        }
        new Thread(() -> {
            File f = file();
            HttpURLConnection c = null;
            try {
                f.getParentFile().mkdirs();
                if (f.getParentFile().getUsableSpace() < size * 3) throw new Exception("No space");
                c = (HttpURLConnection) new URL(url).openConnection();
                c.setConnectTimeout(15000);
                c.setReadTimeout(30000);
                if (c.getResponseCode() != 200) throw new Exception("Stopped");
                MessageDigest d = MessageDigest.getInstance("SHA-256");
                long n = 0, told = 0;
                try (InputStream in = c.getInputStream(); OutputStream out = new FileOutputStream(f)) {
                    byte[] b = new byte[65536];
                    for (int k; (k = in.read(b)) > 0; ) {
                        n += k;
                        if (n > size) throw new Exception("No match");
                        out.write(b, 0, k);
                        d.update(b, 0, k);
                        if (n - told > size / 50) {
                            told = n;
                            notifyListeners("progress", new JSObject().put("n", n));
                        }
                    }
                }
                StringBuilder s = new StringBuilder();
                for (byte x : d.digest()) s.append(String.format("%02x", x & 255));
                PackageInfo p = getContext().getPackageManager().getPackageArchiveInfo(f.getPath(), 0);
                if (!s.toString().equals(sha) || p == null || !getContext().getPackageName().equals(p.packageName)
                    || PackageInfoCompat.getLongVersionCode(p) <= PackageInfoCompat.getLongVersionCode(mine())) throw new Exception("No match");
                call.resolve();
            } catch (Exception e) {
                f.delete();
                call.reject(e.getMessage() == null ? "Stopped" : e.getMessage());
            } finally {
                if (c != null) c.disconnect();
            }
        }).start();
    }

    /** Android asks once whether this app may install updates. Until then its settings page opens instead. */
    @PluginMethod
    public void install(PluginCall call) {
        try {
            if (!file().exists()) throw new Exception("Stopped");
            JSObject r = new JSObject();
            if (Build.VERSION.SDK_INT >= 26 && !getContext().getPackageManager().canRequestPackageInstalls()) {
                getActivity().startActivity(new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + getContext().getPackageName())));
                call.resolve(r.put("need", true));
                return;
            }
            Uri uri = FileProvider.getUriForFile(getContext(), getContext().getPackageName() + ".fileprovider", file());
            getActivity().startActivity(new Intent(Intent.ACTION_VIEW).setDataAndType(uri, "application/vnd.android.package-archive").addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION));
            call.resolve(r);
        } catch (Exception e) {
            call.reject("Stopped");
        }
    }
}
