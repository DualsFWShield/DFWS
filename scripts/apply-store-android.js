/**
 * Injects DFWStorePlugin, DFWSLauncherPlugin, DFWStoreUpdateWorker, MainActivity,
 * FileProvider, WorkManager, PackageManager queries, and versionCode/versionName into Capacitor Android project.
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const ANDROID_MAIN = path.join(ROOT, 'android', 'app', 'src', 'main');
const JAVA_DIR = path.join(ANDROID_MAIN, 'java', 'be', 'dualsfwshield', 'dfwstore');
const RES_XML_DIR = path.join(ANDROID_MAIN, 'res', 'xml');
const MANIFEST_PATH = path.join(ANDROID_MAIN, 'AndroidManifest.xml');
const GRADLE_PATH = path.join(ROOT, 'android', 'app', 'build.gradle');
const ROOT_GRADLE_PATH = path.join(ROOT, 'android', 'build.gradle');
const REGISTRY_PATH = path.join(ROOT, 'DFWS-Core', 'apps-registry.json');

if (!fs.existsSync(ANDROID_MAIN)) {
  console.error('[DFWStore] android/app/src/main not found. Run npx cap add android first.');
  process.exit(1);
}

fs.mkdirSync(JAVA_DIR, { recursive: true });
fs.mkdirSync(RES_XML_DIR, { recursive: true });

// 1. FileProvider paths XML
fs.writeFileSync(
  path.join(RES_XML_DIR, 'dfwstore_file_paths.xml'),
  `<?xml version="1.0" encoding="utf-8"?>
<paths>
    <cache-path name="apks" path="apks/" />
    <external-files-path name="downloads" path="Download/" />
</paths>
`,
  'utf8'
);

// 2. DFWSLauncherPlugin.java
fs.writeFileSync(
  path.join(JAVA_DIR, 'DFWSLauncherPlugin.java'),
  `package be.dualsfwshield.dfwstore;

import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "DFWSLauncher")
public class DFWSLauncherPlugin extends Plugin {

    @Override
    public Boolean shouldOverrideLoad(Uri url) {
        if (url == null) return null;
        String scheme = url.getScheme();
        if (scheme == null) return null;
        if (scheme.equals("http") || scheme.equals("https")) {
            String host = url.getHost();
            if (host != null && !host.equals("localhost") && !host.equals("127.0.0.1")) {
                try {
                    Intent i = new Intent(Intent.ACTION_VIEW, url);
                    i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    getContext().startActivity(i);
                    return true;
                } catch (Throwable ignored) {}
            }
        }
        return null;
    }

    @PluginMethod
    public void isInstalled(PluginCall call) {
        JSArray ids = call.getArray("packageIds");
        String single = call.getString("packageId");
        PackageManager pm = getContext().getPackageManager();
        String found = null;
        if (ids != null) {
            for (int i = 0; i < ids.length(); i++) {
                String pkg = ids.optString(i, null);
                if (pkg != null && isPkgInstalled(pm, pkg)) {
                    found = pkg;
                    break;
                }
            }
        } else if (single != null && isPkgInstalled(pm, single)) {
            found = single;
        }
        JSObject ret = new JSObject();
        ret.put("installed", found != null);
        ret.put("packageId", found);
        call.resolve(ret);
    }

    @PluginMethod
    public void openApp(PluginCall call) {
        JSArray ids = call.getArray("packageIds");
        String scheme = call.getString("scheme", "");
        String syncToken = call.getString("syncToken", "");
        String fallbackUrl = call.getString("url", "");
        PackageManager pm = getContext().getPackageManager();

        String installedPkg = null;
        if (ids != null) {
            for (int i = 0; i < ids.length(); i++) {
                String pkg = ids.optString(i, null);
                if (pkg != null && isPkgInstalled(pm, pkg)) {
                    installedPkg = pkg;
                    break;
                }
            }
        }

        if (installedPkg != null) {
            if (scheme != null && !scheme.isEmpty() && syncToken != null && !syncToken.isEmpty()) {
                try {
                    Uri deepUri = Uri.parse(scheme + "://open?dfws_sync=" + Uri.encode(syncToken));
                    Intent deepIntent = new Intent(Intent.ACTION_VIEW, deepUri);
                    deepIntent.setPackage(installedPkg);
                    deepIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    if (deepIntent.resolveActivity(pm) != null) {
                        getContext().startActivity(deepIntent);
                        JSObject ret = new JSObject();
                        ret.put("opened", true);
                        ret.put("mode", "deep-link");
                        ret.put("packageId", installedPkg);
                        call.resolve(ret);
                        return;
                    }
                } catch (Throwable ignored) {}
            }
            Intent launchIntent = pm.getLaunchIntentForPackage(installedPkg);
            if (launchIntent != null) {
                launchIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                getContext().startActivity(launchIntent);
                JSObject ret = new JSObject();
                ret.put("opened", true);
                ret.put("mode", "native");
                ret.put("packageId", installedPkg);
                call.resolve(ret);
                return;
            }
        }

        if (fallbackUrl != null && !fallbackUrl.isEmpty()) {
            try {
                Intent browserIntent = new Intent(Intent.ACTION_VIEW, Uri.parse(fallbackUrl));
                browserIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                getContext().startActivity(browserIntent);
                JSObject ret = new JSObject();
                ret.put("opened", true);
                ret.put("mode", "browser");
                call.resolve(ret);
                return;
            } catch (Throwable err) {
                call.reject("Unable to open URL", err.getMessage());
                return;
            }
        }

        call.reject("App not installed and no fallback URL provided");
    }

    private boolean isPkgInstalled(PackageManager pm, String pkg) {
        try {
            pm.getPackageInfo(pkg, 0);
            return true;
        } catch (PackageManager.NameNotFoundException e) {
            return false;
        }
    }
}
`,
  'utf8'
);

// 2b. DFWStoreFileProvider.java
fs.writeFileSync(
  path.join(JAVA_DIR, 'DFWStoreFileProvider.java'),
  `package be.dualsfwshield.dfwstore;

import androidx.core.content.FileProvider;

public class DFWStoreFileProvider extends FileProvider {
}
`,
  'utf8'
);

// 2c. DFWStoreUpdateWorker.java (Background daily update check via WorkManager)
fs.writeFileSync(
  path.join(JAVA_DIR, 'DFWStoreUpdateWorker.java'),
  `package be.dualsfwshield.dfwstore;

import android.Manifest;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import androidx.annotation.NonNull;
import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;
import androidx.core.content.ContextCompat;
import androidx.work.Worker;
import androidx.work.WorkerParameters;
import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.net.HttpURLConnection;
import java.net.URL;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;
import org.json.JSONArray;
import org.json.JSONObject;

public class DFWStoreUpdateWorker extends Worker {

    public static final String PREFS_NAME = "dfwstore_prefs";
    public static final String KEY_ENABLED = "bg_check_enabled";
    public static final String KEY_TRACKED = "tracked_apps_json";
    public static final String KEY_LAST_CHECK = "last_bg_check_at";
    public static final String KEY_LAST_COUNT = "last_bg_updates_count";
    public static final String CHANNEL_ID = "dfwstore_updates";
    public static final String WORK_NAME = "dfwstore_daily_updates";

    public DFWStoreUpdateWorker(@NonNull Context context, @NonNull WorkerParameters params) {
        super(context, params);
    }

    @NonNull
    @Override
    public Result doWork() {
        Context ctx = getApplicationContext();
        SharedPreferences prefs = ctx.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        if (!prefs.getBoolean(KEY_ENABLED, true)) {
            return Result.success();
        }
        String raw = prefs.getString(KEY_TRACKED, "[]");
        JSONArray tracked;
        try {
            tracked = new JSONArray(raw);
        } catch (Throwable ignored) {
            return Result.success();
        }
        if (tracked.length() == 0) {
            prefs.edit()
                .putLong(KEY_LAST_CHECK, System.currentTimeMillis())
                .putInt(KEY_LAST_COUNT, 0)
                .apply();
            return Result.success();
        }

        List<String> updates = new ArrayList<>();
        for (int i = 0; i < tracked.length(); i++) {
            JSONObject app = tracked.optJSONObject(i);
            if (app == null) continue;
            String repo = app.optString("repo", "");
            String name = app.optString("name", app.optString("id", "App"));
            String variantId = app.optString("variantId", "");
            long installedCode = app.optLong("versionCode", 0);
            String installedCert = app.optString("certSha256", "");
            if (repo.isEmpty() || installedCode <= 0) continue;

            try {
                String tag = resolveLatestTag(repo);
                if (tag.isEmpty()) continue;
                String metaBody = fetchText("https://github.com/" + repo + "/releases/download/" + tag + "/release-meta.json");
                if (metaBody == null || metaBody.isEmpty()) continue;
                JSONObject meta = new JSONObject(metaBody);

                long remoteCode = meta.optLong("versionCode", 0);
                String remoteCert = meta.optString("certSha256", "");
                boolean ephemeral = meta.optBoolean("ephemeralSignature", false);

                if (!variantId.isEmpty() && meta.has("variants")) {
                    JSONObject vars = meta.optJSONObject("variants");
                    JSONObject vObj = vars != null ? vars.optJSONObject(variantId) : null;
                    if (vObj != null) {
                        long vCode = vObj.optLong("versionCode", 0);
                        if (vCode > 0) remoteCode = vCode;
                        String vCert = vObj.optString("certSha256", "");
                        if (!vCert.isEmpty()) remoteCert = vCert;
                    }
                }

                boolean sigMismatch = !ephemeral
                    && !remoteCert.isEmpty()
                    && !installedCert.isEmpty()
                    && !remoteCert.equalsIgnoreCase(installedCert);

                if (sigMismatch || (remoteCode > 0 && remoteCode > installedCode)) {
                    updates.add(name);
                }
            } catch (Throwable ignored) {}
        }

        prefs.edit()
            .putLong(KEY_LAST_CHECK, System.currentTimeMillis())
            .putInt(KEY_LAST_COUNT, updates.size())
            .apply();

        if (!updates.isEmpty()) {
            postUpdateNotification(ctx, updates);
        }
        return Result.success();
    }

    private void postUpdateNotification(Context ctx, List<String> updates) {
        if (Build.VERSION.SDK_INT >= 33) {
            if (ContextCompat.checkSelfPermission(ctx, Manifest.permission.POST_NOTIFICATIONS)
                != PackageManager.PERMISSION_GRANTED) {
                return;
            }
        }
        NotificationManager nm = (NotificationManager) ctx.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm == null) return;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationChannel ch = new NotificationChannel(
                CHANNEL_ID,
                "Mises \\u00e0 jour DFWApps",
                NotificationManager.IMPORTANCE_DEFAULT
            );
            ch.setDescription("Notifications de mises \\u00e0 jour disponibles sur DFWApps Store");
            nm.createNotificationChannel(ch);
        }

        int count = updates.size();
        String title = count == 1
            ? "1 mise \\u00e0 jour disponible"
            : count + " mises \\u00e0 jour disponibles";
        StringBuilder body = new StringBuilder();
        int maxNames = Math.min(4, count);
        for (int i = 0; i < maxNames; i++) {
            if (i > 0) body.append(", ");
            body.append(updates.get(i));
        }
        if (count > maxNames) {
            body.append(" (+").append(count - maxNames).append(")");
        }

        Intent intent = new Intent(Intent.ACTION_VIEW, Uri.parse("dfws-dfwstore://open?tab=updates"), ctx, MainActivity.class);
        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        PendingIntent pi = PendingIntent.getActivity(
            ctx,
            4012,
            intent,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );

        NotificationCompat.Builder builder = new NotificationCompat.Builder(ctx, CHANNEL_ID)
            .setSmallIcon(android.R.drawable.stat_sys_download_done)
            .setContentTitle("DFWApps Store : " + title)
            .setContentText(body.toString())
            .setStyle(new NotificationCompat.BigTextStyle().bigText(body.toString()))
            .setPriority(NotificationCompat.PRIORITY_DEFAULT)
            .setAutoCancel(true)
            .setContentIntent(pi);

        try {
            NotificationManagerCompat.from(ctx).notify(4012, builder.build());
        } catch (Throwable ignored) {}
    }

    private String resolveLatestTag(String repo) {
        String currentUrl = "https://github.com/" + repo + "/releases/latest";
        for (int r = 0; r < 6; r++) {
            HttpURLConnection conn = null;
            try {
                conn = (HttpURLConnection) new URL(currentUrl).openConnection();
                conn.setInstanceFollowRedirects(false);
                conn.setRequestMethod("HEAD");
                conn.setRequestProperty("User-Agent", "DFWStore-Android");
                conn.setConnectTimeout(10000);
                conn.setReadTimeout(10000);
                int code = conn.getResponseCode();
                if (code == 405) {
                    conn.disconnect();
                    conn = (HttpURLConnection) new URL(currentUrl).openConnection();
                    conn.setInstanceFollowRedirects(false);
                    conn.setRequestMethod("GET");
                    conn.setRequestProperty("User-Agent", "DFWStore-Android");
                    conn.setConnectTimeout(10000);
                    conn.setReadTimeout(10000);
                    conn.getResponseCode();
                }
                String loc = conn.getHeaderField("Location");
                if (loc == null || loc.isEmpty()) break;
                currentUrl = new URL(new URL(currentUrl), loc).toString();
                int tagIdx = currentUrl.indexOf("/releases/tag/");
                if (tagIdx >= 0) {
                    String rawTag = currentUrl.substring(tagIdx + "/releases/tag/".length());
                    int qIdx = rawTag.indexOf('?');
                    if (qIdx >= 0) rawTag = rawTag.substring(0, qIdx);
                    int hIdx = rawTag.indexOf('#');
                    if (hIdx >= 0) rawTag = rawTag.substring(0, hIdx);
                    int sIdx = rawTag.indexOf('/');
                    if (sIdx >= 0) rawTag = rawTag.substring(0, sIdx);
                    return URLDecoder.decode(rawTag, "UTF-8");
                }
            } catch (Throwable ignored) {
                break;
            } finally {
                if (conn != null) conn.disconnect();
            }
        }
        return "";
    }

    private String fetchText(String walkUrl) {
        for (int r = 0; r < 6; r++) {
            HttpURLConnection conn = null;
            try {
                conn = (HttpURLConnection) new URL(walkUrl).openConnection();
                conn.setInstanceFollowRedirects(false);
                conn.setRequestProperty("User-Agent", "DFWStore-Android");
                conn.setConnectTimeout(10000);
                conn.setReadTimeout(15000);
                int code = conn.getResponseCode();
                if (code == 301 || code == 302 || code == 303 || code == 307 || code == 308) {
                    String loc = conn.getHeaderField("Location");
                    if (loc == null || loc.isEmpty()) break;
                    walkUrl = new URL(new URL(walkUrl), loc).toString();
                    continue;
                }
                if (code >= 200 && code < 300) {
                    StringBuilder sb = new StringBuilder();
                    try (BufferedReader br = new BufferedReader(new InputStreamReader(conn.getInputStream(), StandardCharsets.UTF_8))) {
                        String line;
                        while ((line = br.readLine()) != null) sb.append(line);
                    }
                    return sb.toString();
                }
                break;
            } catch (Throwable ignored) {
                break;
            } finally {
                if (conn != null) conn.disconnect();
            }
        }
        return null;
    }
}
`,
  'utf8'
);

// 3. DFWStorePlugin.java
fs.writeFileSync(
  path.join(JAVA_DIR, 'DFWStorePlugin.java'),
  `package be.dualsfwshield.dfwstore;

import android.Manifest;
import android.app.Activity;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.content.pm.Signature;
import android.content.pm.SigningInfo;
import android.net.Uri;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.provider.Settings;
import androidx.activity.result.ActivityResult;
import androidx.core.app.NotificationManagerCompat;
import androidx.core.content.ContextCompat;
import androidx.core.content.FileProvider;
import androidx.core.content.pm.PackageInfoCompat;
import androidx.work.Constraints;
import androidx.work.ExistingPeriodicWorkPolicy;
import androidx.work.NetworkType;
import androidx.work.OneTimeWorkRequest;
import androidx.work.PeriodicWorkRequest;
import androidx.work.WorkManager;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import java.io.BufferedInputStream;
import java.io.BufferedReader;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.net.HttpURLConnection;
import java.net.URL;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.ArrayList;
import java.util.Iterator;
import java.util.List;
import java.util.concurrent.TimeUnit;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.json.JSONObject;

@CapacitorPlugin(
    name = "DFWStore",
    permissions = {
        @Permission(alias = "notifications", strings = { Manifest.permission.POST_NOTIFICATIONS })
    }
)
public class DFWStorePlugin extends Plugin {

    private String pendingUninstallPkg = null;
    private String pendingInstallPkg = null;
    private long pendingInstallPrevCode = 0;
    private boolean pendingInstallWasInstalled = false;

    @PluginMethod
    public void getInstalledApps(PluginCall call) {
        JSArray apps = call.getArray("apps");
        JSArray out = new JSArray();
        PackageManager pm = getContext().getPackageManager();
        if (apps != null) {
            for (int i = 0; i < apps.length(); i++) {
                JSONObject item = apps.optJSONObject(i);
                if (item == null) continue;
                String id = item.optString("id", "");
                org.json.JSONArray pkgIds = item.optJSONArray("packageIds");
                JSObject entry = new JSObject();
                entry.put("id", id);
                entry.put("installed", false);
                JSArray installedPackages = new JSArray();
                boolean hasFirst = false;

                if (pkgIds != null) {
                    for (int j = 0; j < pkgIds.length(); j++) {
                        String pkg = pkgIds.optString(j, "");
                        if (pkg.isEmpty()) continue;
                        PackageInfo pi = getPkgInfo(pm, pkg);
                        if (pi != null) {
                            String vName = pi.versionName != null ? pi.versionName : "";
                            long vCode = PackageInfoCompat.getLongVersionCode(pi);
                            List<String> sigs = getSignatureHashes(pi);
                            String sha = !sigs.isEmpty() ? sigs.get(0) : "";

                            JSObject pkgObj = new JSObject();
                            pkgObj.put("packageName", pkg);
                            pkgObj.put("versionName", vName);
                            pkgObj.put("versionCode", vCode);
                            if (!sha.isEmpty()) pkgObj.put("certSha256", sha);
                            installedPackages.put(pkgObj);

                            if (!hasFirst) {
                                hasFirst = true;
                                entry.put("installed", true);
                                entry.put("packageName", pkg);
                                entry.put("versionName", vName);
                                entry.put("versionCode", vCode);
                                if (!sha.isEmpty()) {
                                    entry.put("certSha256", sha);
                                }
                            }
                        }
                    }
                }
                entry.put("installedPackages", installedPackages);
                out.put(entry);
            }
        }
        JSObject ret = new JSObject();
        ret.put("apps", out);
        call.resolve(ret);
    }

    @PluginMethod
    public void fetchLatestRelease(PluginCall call) {
        String repo = call.getString("repo", "");
        JSArray fallbackVariants = call.getArray("fallbackVariants");
        if (repo.isEmpty()) {
            call.reject("Missing repo");
            return;
        }
        new Thread(() -> {
            try {
                String tag = resolveLatestTagHttp(repo);
                if (tag.isEmpty()) {
                    JSObject fail = new JSObject();
                    fail.put("ok", false);
                    fail.put("error", "no_tag");
                    call.resolve(fail);
                    return;
                }
                JSObject resolved = buildReleaseObject(repo, tag, fallbackVariants);
                call.resolve(resolved);
            } catch (Throwable err) {
                JSObject fail = new JSObject();
                fail.put("ok", false);
                fail.put("error", err.getMessage() != null ? err.getMessage() : "fetch_error");
                call.resolve(fail);
            }
        }).start();
    }

    @PluginMethod
    public void fetchRecentReleases(PluginCall call) {
        String repo = call.getString("repo", "");
        String appId = call.getString("appId", "");
        int limit = Math.max(1, Math.min(10, call.getInt("limit", 5)));
        JSArray fallbackVariants = call.getArray("fallbackVariants");
        if (repo.isEmpty()) {
            call.reject("Missing repo");
            return;
        }
        new Thread(() -> {
            try {
                String atom = fetchTextUrl("https://github.com/" + repo + "/releases.atom");
                if (atom == null || atom.isEmpty()) {
                    JSObject fail = new JSObject();
                    fail.put("ok", false);
                    fail.put("releases", new JSArray());
                    call.resolve(fail);
                    return;
                }
                JSArray list = new JSArray();
                Pattern entryPat = Pattern.compile("<entry>([\\\\s\\\\S]*?)</entry>");
                Pattern linkPat = Pattern.compile("/releases/tag/([^\\\"<\\\\s]+)");
                Pattern titlePat = Pattern.compile("<title>([\\\\s\\\\S]*?)</title>");
                Pattern updPat = Pattern.compile("<updated>([\\\\s\\\\S]*?)</updated>");

                Matcher em = entryPat.matcher(atom);
                while (em.find() && list.length() < limit) {
                    String block = em.group(1);
                    Matcher lm = linkPat.matcher(block);
                    if (!lm.find()) continue;
                    String tag = URLDecoder.decode(lm.group(1), "UTF-8");
                    if ("dfwstore".equals(appId) && !tag.toLowerCase().startsWith("store-v")) {
                        continue;
                    }
                    String title = tag;
                    Matcher tm = titlePat.matcher(block);
                    if (tm.find()) title = tm.group(1).trim();
                    String updated = "";
                    Matcher um = updPat.matcher(block);
                    if (um.find()) updated = um.group(1).trim();

                    JSObject relObj = buildReleaseObject(repo, tag, fallbackVariants);
                    if (!relObj.optBoolean("ok", false)) {
                        continue;
                    }
                    if (!title.isEmpty()) relObj.put("name", title);
                    if (!updated.isEmpty()) relObj.put("publishedAt", updated);
                    list.put(relObj);
                }

                JSObject ok = new JSObject();
                ok.put("ok", true);
                ok.put("releases", list);
                call.resolve(ok);
            } catch (Throwable err) {
                JSObject fail = new JSObject();
                fail.put("ok", false);
                fail.put("releases", new JSArray());
                fail.put("error", err.getMessage() != null ? err.getMessage() : "atom_error");
                call.resolve(fail);
            }
        }).start();
    }

    private String resolveLatestTagHttp(String repo) {
        String currentUrl = "https://github.com/" + repo + "/releases/latest";
        for (int r = 0; r < 6; r++) {
            HttpURLConnection conn = null;
            try {
                conn = (HttpURLConnection) new URL(currentUrl).openConnection();
                conn.setInstanceFollowRedirects(false);
                conn.setRequestMethod("HEAD");
                conn.setRequestProperty("User-Agent", "DFWStore-Android");
                conn.setConnectTimeout(10000);
                conn.setReadTimeout(10000);
                int code = conn.getResponseCode();
                if (code == 405) {
                    conn.disconnect();
                    conn = (HttpURLConnection) new URL(currentUrl).openConnection();
                    conn.setInstanceFollowRedirects(false);
                    conn.setRequestMethod("GET");
                    conn.setRequestProperty("User-Agent", "DFWStore-Android");
                    conn.setConnectTimeout(10000);
                    conn.setReadTimeout(10000);
                    conn.getResponseCode();
                }
                String loc = conn.getHeaderField("Location");
                if (loc == null || loc.isEmpty()) break;
                URL resolved = new URL(new URL(currentUrl), loc);
                currentUrl = resolved.toString();
                int tagIdx = currentUrl.indexOf("/releases/tag/");
                if (tagIdx >= 0) {
                    String rawTag = currentUrl.substring(tagIdx + "/releases/tag/".length());
                    int qIdx = rawTag.indexOf('?');
                    if (qIdx >= 0) rawTag = rawTag.substring(0, qIdx);
                    int hIdx = rawTag.indexOf('#');
                    if (hIdx >= 0) rawTag = rawTag.substring(0, hIdx);
                    int sIdx = rawTag.indexOf('/');
                    if (sIdx >= 0) rawTag = rawTag.substring(0, sIdx);
                    return URLDecoder.decode(rawTag, "UTF-8");
                }
            } catch (Throwable ignored) {
                break;
            } finally {
                if (conn != null) conn.disconnect();
            }
        }
        return "";
    }

    private String fetchTextUrl(String walkUrl) {
        for (int r = 0; r < 6; r++) {
            HttpURLConnection conn = null;
            try {
                conn = (HttpURLConnection) new URL(walkUrl).openConnection();
                conn.setInstanceFollowRedirects(false);
                conn.setRequestProperty("User-Agent", "DFWStore-Android");
                conn.setConnectTimeout(10000);
                conn.setReadTimeout(15000);
                int code = conn.getResponseCode();
                if (code == 301 || code == 302 || code == 303 || code == 307 || code == 308) {
                    String loc = conn.getHeaderField("Location");
                    if (loc == null || loc.isEmpty()) break;
                    walkUrl = new URL(new URL(walkUrl), loc).toString();
                    continue;
                }
                if (code >= 200 && code < 300) {
                    StringBuilder sb = new StringBuilder();
                    try (BufferedReader br = new BufferedReader(new InputStreamReader(conn.getInputStream(), StandardCharsets.UTF_8))) {
                        String line;
                        while ((line = br.readLine()) != null) sb.append(line);
                    }
                    return sb.toString();
                }
                break;
            } catch (Throwable ignored) {
                break;
            } finally {
                if (conn != null) conn.disconnect();
            }
        }
        return null;
    }

    private long[] probeAsset(String dlUrl, String[] etagOut) {
        String probeUrl = dlUrl;
        long contentLen = 0;
        boolean foundAsset = false;
        String etag = "";
        for (int r = 0; r < 6; r++) {
            HttpURLConnection conn = null;
            try {
                conn = (HttpURLConnection) new URL(probeUrl).openConnection();
                conn.setInstanceFollowRedirects(false);
                conn.setRequestMethod("HEAD");
                conn.setRequestProperty("User-Agent", "DFWStore-Android");
                conn.setConnectTimeout(10000);
                conn.setReadTimeout(10000);
                int code = conn.getResponseCode();
                if (code == 405) {
                    conn.disconnect();
                    conn = (HttpURLConnection) new URL(probeUrl).openConnection();
                    conn.setInstanceFollowRedirects(false);
                    conn.setRequestMethod("GET");
                    conn.setRequestProperty("User-Agent", "DFWStore-Android");
                    conn.setConnectTimeout(10000);
                    conn.setReadTimeout(10000);
                    code = conn.getResponseCode();
                }
                if (code == 301 || code == 302 || code == 303 || code == 307 || code == 308) {
                    String loc = conn.getHeaderField("Location");
                    if (loc == null || loc.isEmpty()) break;
                    probeUrl = new URL(new URL(probeUrl), loc).toString();
                    continue;
                }
                if (code >= 200 && code < 300) {
                    contentLen = conn.getContentLengthLong();
                    if (contentLen < 0) contentLen = 0;
                    etag = conn.getHeaderField("ETag");
                    if (etag == null || etag.isEmpty()) etag = conn.getHeaderField("Last-Modified");
                    if (etag == null) etag = "";
                    foundAsset = true;
                }
                break;
            } catch (Throwable ignored) {
                break;
            } finally {
                if (conn != null) conn.disconnect();
            }
        }
        etagOut[0] = etag;
        return new long[]{ foundAsset ? 1L : 0L, contentLen };
    }

    private JSObject buildReleaseObject(String repo, String tag, JSArray fallbackVariants) throws Exception {
        String htmlUrl = "https://github.com/" + repo + "/releases/tag/" + tag;
        String metaUrl = "https://github.com/" + repo + "/releases/download/" + tag + "/release-meta.json";
        String metaBody = fetchTextUrl(metaUrl);

        if (metaBody == null || metaBody.isEmpty()) {
            if (fallbackVariants != null && fallbackVariants.length() > 0) {
                JSArray variantsOut = new JSArray();
                String firstUrl = "";
                String firstName = "";
                long firstSize = 0;
                for (int v = 0; v < fallbackVariants.length(); v++) {
                    JSONObject item = fallbackVariants.optJSONObject(v);
                    if (item == null) continue;
                    String vid = item.optString("id", "");
                    String fName = item.optString("fileName", "");
                    if (vid.isEmpty() || fName.isEmpty()) continue;
                    String dlUrl = "https://github.com/" + repo + "/releases/download/" + tag + "/" + fName;
                    String[] etagOut = new String[]{ "" };
                    long[] probe = probeAsset(dlUrl, etagOut);
                    if (probe[0] == 1L) {
                        JSObject vObj = new JSObject();
                        vObj.put("id", vid);
                        vObj.put("apkName", fName);
                        vObj.put("apkUrl", dlUrl);
                        vObj.put("apkSize", probe[1]);
                        if (!etagOut[0].isEmpty()) vObj.put("etag", etagOut[0]);
                        variantsOut.put(vObj);
                        if (firstUrl.isEmpty()) {
                            firstUrl = dlUrl;
                            firstName = fName;
                            firstSize = probe[1];
                        }
                    }
                }
                if (variantsOut.length() > 0) {
                    JSObject okVar = new JSObject();
                    okVar.put("ok", true);
                    okVar.put("tag", tag);
                    okVar.put("name", tag);
                    okVar.put("htmlUrl", htmlUrl);
                    okVar.put("apkUrl", firstUrl);
                    okVar.put("apkName", firstName);
                    okVar.put("apkSize", firstSize);
                    okVar.put("variants", variantsOut);
                    okVar.put("meta", JSONObject.NULL);
                    return okVar;
                }
            }
            JSObject noMeta = new JSObject();
            noMeta.put("ok", false);
            noMeta.put("tag", tag);
            noMeta.put("htmlUrl", htmlUrl);
            return noMeta;
        }

        JSONObject metaJson = new JSONObject(metaBody);
        JSObject metaObj = JSObject.fromJSONObject(metaJson);

        if (metaJson.has("variants") && metaJson.optJSONObject("variants") != null) {
            JSONObject metaVars = metaJson.optJSONObject("variants");
            JSArray variantsOut = new JSArray();
            String firstUrl = "";
            String firstName = "";
            long firstSize = 0;
            Iterator<String> keys = metaVars.keys();
            while (keys.hasNext()) {
                String vid = keys.next();
                JSONObject vItem = metaVars.optJSONObject(vid);
                if (vItem == null) continue;
                String vApkName = vItem.optString("apkName", "");
                if (vApkName.isEmpty()) continue;
                String dlUrl = "https://github.com/" + repo + "/releases/download/" + tag + "/" + vApkName;
                String[] etagOut = new String[]{ "" };
                long[] probe = probeAsset(dlUrl, etagOut);

                JSObject vObj = new JSObject();
                vObj.put("id", vid);
                vObj.put("apkName", vApkName);
                vObj.put("apkUrl", dlUrl);
                vObj.put("apkSize", probe[1]);
                if (!etagOut[0].isEmpty()) vObj.put("etag", etagOut[0]);
                if (vItem.has("versionCode")) vObj.put("versionCode", vItem.optLong("versionCode", 0));
                if (vItem.has("versionName")) vObj.put("versionName", vItem.optString("versionName", ""));
                if (vItem.has("packageId")) vObj.put("packageId", vItem.optString("packageId", ""));
                if (vItem.has("apkSha256")) vObj.put("apkSha256", vItem.optString("apkSha256", ""));
                variantsOut.put(vObj);
                if (firstUrl.isEmpty()) {
                    firstUrl = dlUrl;
                    firstName = vApkName;
                    firstSize = probe[1];
                }
            }
            if (variantsOut.length() > 0) {
                JSObject okVar = new JSObject();
                okVar.put("ok", true);
                okVar.put("tag", tag);
                okVar.put("name", tag);
                okVar.put("htmlUrl", htmlUrl);
                okVar.put("apkUrl", firstUrl);
                okVar.put("apkName", firstName);
                okVar.put("apkSize", firstSize);
                okVar.put("variants", variantsOut);
                okVar.put("meta", metaObj);
                return okVar;
            }
        }

        String apkName = metaJson.optString("apkName", "");
        String apkUrl = apkName.isEmpty() ? "" : "https://github.com/" + repo + "/releases/download/" + tag + "/" + apkName;
        long apkSize = 0;
        if (!apkUrl.isEmpty()) {
            String[] etagOut = new String[]{ "" };
            long[] probe = probeAsset(apkUrl, etagOut);
            apkSize = probe[1];
        }

        JSObject ok = new JSObject();
        ok.put("ok", true);
        ok.put("tag", tag);
        ok.put("name", tag);
        ok.put("htmlUrl", htmlUrl);
        ok.put("apkUrl", apkUrl);
        ok.put("apkName", apkName);
        ok.put("apkSize", apkSize);
        if (metaJson.has("apkSha256")) {
            ok.put("apkSha256", metaJson.optString("apkSha256", ""));
        }
        ok.put("meta", metaObj);
        return ok;
    }

    @PluginMethod
    public void canRequestPackageInstalls(PluginCall call) {
        boolean allowed = true;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            allowed = getContext().getPackageManager().canRequestPackageInstalls();
        }
        JSObject ret = new JSObject();
        ret.put("allowed", allowed);
        call.resolve(ret);
    }

    @PluginMethod
    public void openInstallPermissionSettings(PluginCall call) {
        Activity act = getActivity();
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            try {
                Intent i = new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + getContext().getPackageName()));
                if (act != null) {
                    act.startActivity(i);
                } else {
                    i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    getContext().startActivity(i);
                }
                call.resolve();
                return;
            } catch (Throwable ignored) {}

            try {
                Intent i = new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES);
                if (act != null) {
                    act.startActivity(i);
                } else {
                    i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    getContext().startActivity(i);
                }
                call.resolve();
                return;
            } catch (Throwable ignored) {}
        }

        openAppSettingsInternal(getContext().getPackageName(), call);
    }

    @PluginMethod
    public void openAppSystemSettings(PluginCall call) {
        String pkg = call.getString("packageId", "");
        if (pkg.isEmpty()) pkg = getContext().getPackageName();
        openAppSettingsInternal(pkg, call);
    }

    private void openAppSettingsInternal(String pkg, PluginCall call) {
        try {
            Activity act = getActivity();
            Intent i = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + pkg));
            if (act != null) {
                act.startActivity(i);
            } else {
                i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                getContext().startActivity(i);
            }
            call.resolve();
        } catch (Throwable err) {
            call.reject("Cannot open settings", err.getMessage());
        }
    }

    @PluginMethod
    public void shareLink(PluginCall call) {
        String title = call.getString("title", "DFWApps");
        String text = call.getString("text", "");
        String url = call.getString("url", "");
        String payload = !url.isEmpty() ? (text.isEmpty() ? url : text + "\\n" + url) : text;
        try {
            Intent send = new Intent(Intent.ACTION_SEND);
            send.setType("text/plain");
            send.putExtra(Intent.EXTRA_SUBJECT, title);
            send.putExtra(Intent.EXTRA_TEXT, payload);
            Intent chooser = Intent.createChooser(send, title);
            Activity act = getActivity();
            if (act != null) {
                act.startActivity(chooser);
            } else {
                chooser.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                getContext().startActivity(chooser);
            }
            JSObject ret = new JSObject();
            ret.put("shared", true);
            call.resolve(ret);
        } catch (Throwable err) {
            call.reject("Share failed", err.getMessage());
        }
    }

    @PluginMethod
    public void getApkCacheInfo(PluginCall call) {
        File dir = new File(getContext().getCacheDir(), "apks");
        int count = 0;
        long total = 0;
        if (dir.exists() && dir.isDirectory()) {
            File[] files = dir.listFiles();
            if (files != null) {
                for (File f : files) {
                    if (f.isFile()) {
                        count++;
                        total += f.length();
                    }
                }
            }
        }
        JSObject ret = new JSObject();
        ret.put("fileCount", count);
        ret.put("totalBytes", total);
        call.resolve(ret);
    }

    @PluginMethod
    public void clearApkCache(PluginCall call) {
        File dir = new File(getContext().getCacheDir(), "apks");
        int deleted = 0;
        long freed = 0;
        if (dir.exists() && dir.isDirectory()) {
            File[] files = dir.listFiles();
            if (files != null) {
                for (File f : files) {
                    if (f.isFile()) {
                        long sz = f.length();
                        if (f.delete()) {
                            deleted++;
                            freed += sz;
                        }
                    }
                }
            }
        }
        JSObject ret = new JSObject();
        ret.put("deletedCount", deleted);
        ret.put("freedBytes", freed);
        call.resolve(ret);
    }

    @PluginMethod
    public void downloadAndInspectApk(PluginCall call) {
        String urlStr = call.getString("url", "");
        String appId = call.getString("appId", "app");
        String expectedPkg = call.getString("expectedPackageId", "");
        String rawExpectedSha = call.getString("expectedSha256", "");
        String expectedSha = rawExpectedSha != null
            ? rawExpectedSha.trim().toLowerCase().replace("sha256:", "")
            : "";
        if (urlStr.isEmpty()) {
            call.reject("Missing APK URL");
            return;
        }

        new Thread(() -> {
            HttpURLConnection conn = null;
            try {
                File dir = new File(getContext().getCacheDir(), "apks");
                if (!dir.exists()) dir.mkdirs();
                File outFile = new File(dir, appId.replaceAll("[^a-zA-Z0-9_-]", "_") + ".apk");

                URL url = new URL(urlStr);
                conn = (HttpURLConnection) url.openConnection();
                conn.setInstanceFollowRedirects(true);
                conn.setConnectTimeout(15000);
                conn.setReadTimeout(30000);
                conn.connect();

                int code = conn.getResponseCode();
                int redirects = 0;
                while ((code == 301 || code == 302 || code == 303 || code == 307 || code == 308) && redirects < 6) {
                    String loc = conn.getHeaderField("Location");
                    conn.disconnect();
                    url = new URL(loc);
                    conn = (HttpURLConnection) url.openConnection();
                    conn.setInstanceFollowRedirects(true);
                    conn.setConnectTimeout(15000);
                    conn.setReadTimeout(30000);
                    conn.connect();
                    code = conn.getResponseCode();
                    redirects++;
                }

                if (code < 200 || code >= 300) {
                    call.reject("HTTP " + code + " downloading APK");
                    return;
                }

                long total = conn.getContentLengthLong();
                long downloaded = 0;
                int lastPct = -1;
                MessageDigest shaMd = MessageDigest.getInstance("SHA-256");
                try (InputStream in = new BufferedInputStream(conn.getInputStream());
                     FileOutputStream out = new FileOutputStream(outFile)) {
                    byte[] buf = new byte[16384];
                    int read;
                    while ((read = in.read(buf)) != -1) {
                        out.write(buf, 0, read);
                        shaMd.update(buf, 0, read);
                        downloaded += read;
                        if (total > 0) {
                            int pct = (int) ((downloaded * 100) / total);
                            if (pct != lastPct && (pct % 5 == 0 || pct == 100)) {
                                lastPct = pct;
                                JSObject ev = new JSObject();
                                ev.put("appId", appId);
                                ev.put("percent", pct);
                                notifyListeners("downloadProgress", ev);
                            }
                        }
                    }
                }

                byte[] shaBytes = shaMd.digest();
                StringBuilder shaSb = new StringBuilder();
                for (byte b : shaBytes) shaSb.append(String.format("%02x", b));
                String actualSha256 = shaSb.toString();

                boolean shaVerified = false;
                if (!expectedSha.isEmpty()) {
                    if (!expectedSha.equalsIgnoreCase(actualSha256)) {
                        outFile.delete();
                        call.reject("V\\u00e9rification SHA-256 \\u00e9chou\\u00e9e : APK corrompu ou modifi\\u00e9.");
                        return;
                    }
                    shaVerified = true;
                }

                PackageManager pm = getContext().getPackageManager();
                int flags = Build.VERSION.SDK_INT >= Build.VERSION_CODES.P
                    ? PackageManager.GET_SIGNING_CERTIFICATES
                    : PackageManager.GET_SIGNATURES;
                PackageInfo archiveInfo = pm.getPackageArchiveInfo(outFile.getAbsolutePath(), flags);

                String pkgName = archiveInfo != null ? archiveInfo.packageName : expectedPkg;
                String archiveVerName = archiveInfo != null && archiveInfo.versionName != null ? archiveInfo.versionName : "";
                long archiveVerCode = archiveInfo != null ? PackageInfoCompat.getLongVersionCode(archiveInfo) : 0;
                List<String> archiveSigs = archiveInfo != null ? getSignatureHashes(archiveInfo) : new ArrayList<>();

                PackageInfo installedInfo = pkgName != null && !pkgName.isEmpty() ? getPkgInfo(pm, pkgName) : null;
                boolean isInstalled = installedInfo != null;
                boolean sigMismatch = false;
                boolean versionDowngrade = false;
                long installedVerCode = 0;

                if (installedInfo != null) {
                    installedVerCode = PackageInfoCompat.getLongVersionCode(installedInfo);
                    if (archiveVerCode > 0 && archiveVerCode < installedVerCode) {
                        versionDowngrade = true;
                    }
                    List<String> instSigs = getSignatureHashes(installedInfo);
                    if (!instSigs.isEmpty() && !archiveSigs.isEmpty()) {
                        boolean match = false;
                        for (String s : archiveSigs) {
                            if (instSigs.contains(s)) {
                                match = true;
                                break;
                            }
                        }
                        sigMismatch = !match;
                    }
                }

                JSObject ret = new JSObject();
                ret.put("apkPath", outFile.getAbsolutePath());
                ret.put("packageName", pkgName);
                ret.put("installed", isInstalled);
                ret.put("installedPackageName", installedInfo != null ? installedInfo.packageName : "");
                ret.put("installedVersionCode", installedVerCode);
                ret.put("archiveVersionCode", archiveVerCode);
                ret.put("archiveVersionName", archiveVerName);
                ret.put("signatureMismatch", sigMismatch);
                ret.put("versionDowngrade", versionDowngrade);
                ret.put("apkSha256", actualSha256);
                ret.put("sha256Verified", shaVerified);
                call.resolve(ret);
            } catch (Throwable err) {
                call.reject("Download/inspect failed", err.getMessage());
            } finally {
                if (conn != null) conn.disconnect();
            }
        }).start();
    }

    @PluginMethod
    public void installApk(PluginCall call) {
        String apkPath = call.getString("apkPath", "");
        if (apkPath.isEmpty()) {
            call.reject("Missing apkPath");
            return;
        }
        File file = new File(apkPath);
        if (!file.exists()) {
            call.reject("APK file not found");
            return;
        }
        try {
            Uri contentUri = FileProvider.getUriForFile(
                getContext(),
                getContext().getPackageName() + ".dfwstore.fileprovider",
                file
            );
            Intent intent = new Intent(Intent.ACTION_VIEW);
            intent.setDataAndType(contentUri, "application/vnd.android.package-archive");
            intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            Activity act = getActivity();
            if (act != null) {
                act.startActivity(intent);
            } else {
                intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                getContext().startActivity(intent);
            }
            call.resolve();
        } catch (Throwable err) {
            call.reject("Failed to launch installer", err.getMessage());
        }
    }

    @PluginMethod
    public void installApkAndWait(PluginCall call) {
        String apkPath = call.getString("apkPath", "");
        String pkg = call.getString("packageId", "");
        long prevCode = call.getData() != null ? call.getData().optLong("previousVersionCode", 0L) : 0L;
        boolean wasInstalled = Boolean.TRUE.equals(call.getBoolean("wasInstalled", false));
        if (apkPath.isEmpty()) {
            call.reject("Missing apkPath");
            return;
        }
        File file = new File(apkPath);
        if (!file.exists()) {
            call.reject("APK file not found");
            return;
        }
        try {
            Uri contentUri = FileProvider.getUriForFile(
                getContext(),
                getContext().getPackageName() + ".dfwstore.fileprovider",
                file
            );
            pendingInstallPkg = pkg;
            pendingInstallPrevCode = prevCode;
            pendingInstallWasInstalled = wasInstalled;
            Intent intent = new Intent(Intent.ACTION_VIEW);
            intent.setDataAndType(contentUri, "application/vnd.android.package-archive");
            intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            intent.putExtra(Intent.EXTRA_RETURN_RESULT, true);
            startActivityForResult(call, intent, "onInstallResult");
        } catch (Throwable err) {
            pendingInstallPkg = null;
            call.reject("Failed to launch installer", err.getMessage());
        }
    }

    @ActivityCallback
    private void onInstallResult(PluginCall call, ActivityResult result) {
        String pkg = pendingInstallPkg;
        long prevCode = pendingInstallPrevCode;
        boolean wasInstalled = pendingInstallWasInstalled;
        pendingInstallPkg = null;
        pendingInstallPrevCode = 0;
        pendingInstallWasInstalled = false;
        if (call == null) return;

        new Handler(Looper.getMainLooper()).postDelayed(() -> {
            PackageInfo pi = (pkg != null && !pkg.isEmpty()) ? getPkgInfo(getContext().getPackageManager(), pkg) : null;
            long newCode = pi != null ? PackageInfoCompat.getLongVersionCode(pi) : 0;
            String newName = pi != null && pi.versionName != null ? pi.versionName : "";
            boolean completed = pi != null && (!wasInstalled || newCode > prevCode || result.getResultCode() == Activity.RESULT_OK);

            JSObject ret = new JSObject();
            ret.put("completed", completed);
            ret.put("resultCode", result.getResultCode());
            ret.put("versionCode", newCode);
            ret.put("versionName", newName);
            call.resolve(ret);
        }, 450);
    }

    @PluginMethod
    public void uninstallPackage(PluginCall call) {
        String pkg = call.getString("packageId", "");
        if (pkg.isEmpty()) {
            call.reject("Missing packageId");
            return;
        }
        try {
            pendingUninstallPkg = pkg;
            Intent intent = new Intent(Intent.ACTION_DELETE, Uri.parse("package:" + pkg));
            intent.putExtra(Intent.EXTRA_RETURN_RESULT, true);
            startActivityForResult(call, intent, "onUninstallResult");
        } catch (Throwable err) {
            pendingUninstallPkg = null;
            call.reject("Uninstall launch failed", err.getMessage());
        }
    }

    @ActivityCallback
    private void onUninstallResult(PluginCall call, ActivityResult result) {
        String pkg = pendingUninstallPkg;
        pendingUninstallPkg = null;
        if (call == null) return;
        boolean stillInstalled = pkg != null && !pkg.isEmpty() && getPkgInfo(getContext().getPackageManager(), pkg) != null;
        if (result.getResultCode() == Activity.RESULT_OK || !stillInstalled) {
            call.resolve();
        } else {
            call.reject("D\\u00e9sinstallation annul\\u00e9e par l'utilisateur");
        }
    }

    @PluginMethod
    public void configureBackgroundChecks(PluginCall call) {
        Context ctx = getContext();
        SharedPreferences prefs = ctx.getSharedPreferences(DFWStoreUpdateWorker.PREFS_NAME, Context.MODE_PRIVATE);
        boolean enabled = Boolean.TRUE.equals(call.getBoolean("enabled", true));
        int intervalHours = Math.max(6, Math.min(72, call.getInt("intervalHours", 24)));
        JSArray tracked = call.getArray("trackedApps");

        SharedPreferences.Editor ed = prefs.edit().putBoolean(DFWStoreUpdateWorker.KEY_ENABLED, enabled);
        if (tracked != null) {
            ed.putString(DFWStoreUpdateWorker.KEY_TRACKED, tracked.toString());
        }
        ed.apply();

        try {
            WorkManager wm = WorkManager.getInstance(ctx);
            if (enabled) {
                Constraints constraints = new Constraints.Builder()
                    .setRequiredNetworkType(NetworkType.CONNECTED)
                    .build();
                PeriodicWorkRequest req = new PeriodicWorkRequest.Builder(
                    DFWStoreUpdateWorker.class,
                    intervalHours,
                    TimeUnit.HOURS
                ).setConstraints(constraints).build();
                wm.enqueueUniquePeriodicWork(
                    DFWStoreUpdateWorker.WORK_NAME,
                    ExistingPeriodicWorkPolicy.UPDATE,
                    req
                );
            } else {
                wm.cancelUniqueWork(DFWStoreUpdateWorker.WORK_NAME);
            }
        } catch (Throwable ignored) {}

        JSObject ret = new JSObject();
        ret.put("enabled", enabled);
        ret.put("lastCheckAt", prefs.getLong(DFWStoreUpdateWorker.KEY_LAST_CHECK, 0));
        ret.put("lastUpdatesCount", prefs.getInt(DFWStoreUpdateWorker.KEY_LAST_COUNT, 0));
        call.resolve(ret);
    }

    @PluginMethod
    public void triggerBackgroundCheckNow(PluginCall call) {
        try {
            Context ctx = getContext();
            Constraints constraints = new Constraints.Builder()
                .setRequiredNetworkType(NetworkType.CONNECTED)
                .build();
            OneTimeWorkRequest req = new OneTimeWorkRequest.Builder(DFWStoreUpdateWorker.class)
                .setConstraints(constraints)
                .build();
            WorkManager.getInstance(ctx).enqueue(req);
            JSObject ret = new JSObject();
            ret.put("queued", true);
            call.resolve(ret);
        } catch (Throwable err) {
            call.reject("WorkManager error", err.getMessage());
        }
    }

    @PluginMethod
    public void getNotificationStatus(PluginCall call) {
        Context ctx = getContext();
        SharedPreferences prefs = ctx.getSharedPreferences(DFWStoreUpdateWorker.PREFS_NAME, Context.MODE_PRIVATE);
        boolean granted = true;
        if (Build.VERSION.SDK_INT >= 33) {
            granted = ContextCompat.checkSelfPermission(ctx, Manifest.permission.POST_NOTIFICATIONS)
                == PackageManager.PERMISSION_GRANTED;
        }
        boolean systemEnabled = NotificationManagerCompat.from(ctx).areNotificationsEnabled();
        JSObject ret = new JSObject();
        ret.put("granted", granted);
        ret.put("systemEnabled", systemEnabled);
        ret.put("enabled", prefs.getBoolean(DFWStoreUpdateWorker.KEY_ENABLED, true));
        ret.put("lastCheckAt", prefs.getLong(DFWStoreUpdateWorker.KEY_LAST_CHECK, 0));
        ret.put("lastUpdatesCount", prefs.getInt(DFWStoreUpdateWorker.KEY_LAST_COUNT, 0));
        ret.put("sdkInt", Build.VERSION.SDK_INT);
        call.resolve(ret);
    }

    @PluginMethod
    public void requestNotificationPermission(PluginCall call) {
        if (Build.VERSION.SDK_INT < 33) {
            JSObject ret = new JSObject();
            ret.put("granted", true);
            call.resolve(ret);
            return;
        }
        if (getPermissionState("notifications") == PermissionState.GRANTED) {
            JSObject ret = new JSObject();
            ret.put("granted", true);
            call.resolve(ret);
            return;
        }
        requestPermissionForAlias("notifications", call, "onNotificationPermResult");
    }

    @PermissionCallback
    private void onNotificationPermResult(PluginCall call) {
        boolean granted = getPermissionState("notifications") == PermissionState.GRANTED;
        JSObject ret = new JSObject();
        ret.put("granted", granted);
        call.resolve(ret);
    }

    @PluginMethod
    public void consumePendingLaunchTab(PluginCall call) {
        String tab = MainActivity.consumePendingTab();
        JSObject ret = new JSObject();
        ret.put("tab", tab != null ? tab : "");
        call.resolve(ret);
    }

    @PluginMethod
    public void launchApp(PluginCall call) {
        DFWSLauncherPlugin helper = new DFWSLauncherPlugin() {
            @Override
            public android.content.Context getContext() {
                return DFWStorePlugin.this.getContext();
            }
        };
        helper.openApp(call);
    }

    @SuppressWarnings("deprecation")
    private PackageInfo getPkgInfo(PackageManager pm, String pkg) {
        try {
            int flags = Build.VERSION.SDK_INT >= Build.VERSION_CODES.P
                ? PackageManager.GET_SIGNING_CERTIFICATES
                : PackageManager.GET_SIGNATURES;
            return pm.getPackageInfo(pkg, flags);
        } catch (PackageManager.NameNotFoundException e) {
            return null;
        }
    }

    @SuppressWarnings("deprecation")
    private List<String> getSignatureHashes(PackageInfo pi) {
        List<String> out = new ArrayList<>();
        try {
            Signature[] sigs = null;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P && pi.signingInfo != null) {
                SigningInfo si = pi.signingInfo;
                sigs = si.hasMultipleSigners() ? si.getApkContentsSigners() : si.getSigningCertificateHistory();
            } else {
                sigs = pi.signatures;
            }
            if (sigs != null) {
                MessageDigest md = MessageDigest.getInstance("SHA-256");
                for (Signature sig : sigs) {
                    byte[] digest = md.digest(sig.toByteArray());
                    StringBuilder sb = new StringBuilder();
                    for (byte b : digest) sb.append(String.format("%02x", b));
                    out.add(sb.toString());
                }
            }
        } catch (Throwable ignored) {}
        return out;
    }
}
`,
  'utf8'
);

// 4. MainActivity.java
fs.writeFileSync(
  path.join(JAVA_DIR, 'MainActivity.java'),
  `package be.dualsfwshield.dfwstore;

import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import com.getcapacitor.BridgeActivity;
import org.json.JSONObject;

public class MainActivity extends BridgeActivity {
    private static volatile String pendingTab = null;

    public static String consumePendingTab() {
        String tab = pendingTab;
        pendingTab = null;
        return tab;
    }

    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(DFWStorePlugin.class);
        registerPlugin(DFWSLauncherPlugin.class);
        super.onCreate(savedInstanceState);
        handleSyncIntent(getIntent());
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        handleSyncIntent(intent);
    }

    private void handleSyncIntent(Intent intent) {
        if (intent == null) return;
        Uri data = intent.getData();
        if (data == null) return;

        String tab = data.getQueryParameter("tab");
        if (tab != null && !tab.isEmpty()) {
            pendingTab = tab;
            if (getBridge() != null && getBridge().getWebView() != null) {
                String quotedTab = JSONObject.quote(tab);
                getBridge().getWebView().post(() ->
                    getBridge().eval("window.__dfwstore_open_tab && window.__dfwstore_open_tab(" + quotedTab + ");", null)
                );
            }
        }

        String token = data.getQueryParameter("dfws_sync");
        if (token != null && !token.isEmpty() && getBridge() != null && getBridge().getWebView() != null) {
            String quoted = JSONObject.quote(token);
            getBridge().getWebView().post(() ->
                getBridge().eval("window.DFWSEngine && window.DFWSEngine.applySyncToken && window.DFWSEngine.applySyncToken(" + quoted + ");", null)
            );
        }
    }
}
`,
  'utf8'
);

// 5. Update AndroidManifest.xml (permissions, FileProvider, queries, deep-link)
if (fs.existsSync(MANIFEST_PATH)) {
  let manifest = fs.readFileSync(MANIFEST_PATH, 'utf8');

  const perms = [
    '<uses-permission android:name="android.permission.INTERNET" />',
    '<uses-permission android:name="android.permission.REQUEST_INSTALL_PACKAGES" />',
    '<uses-permission android:name="android.permission.REQUEST_DELETE_PACKAGES" />',
    '<uses-permission android:name="android.permission.POST_NOTIFICATIONS" />'
  ];
  for (const p of perms) {
    const nameMatch = p.match(/android:name="([^"]+)"/)[1];
    if (!manifest.includes(nameMatch)) {
      manifest = manifest.replace('<application', `${p}\n    <application`);
    }
  }

  if (!manifest.includes('dfwstore.fileprovider')) {
    const provider = `
        <provider
            android:name="be.dualsfwshield.dfwstore.DFWStoreFileProvider"
            android:authorities="\${applicationId}.dfwstore.fileprovider"
            android:exported="false"
            android:grantUriPermissions="true">
            <meta-data
                android:name="android.support.FILE_PROVIDER_PATHS"
                android:resource="@xml/dfwstore_file_paths" />
        </provider>`;
    manifest = manifest.replace('</application>', `${provider}\n    </application>`);
  }

  const defaultFilePaths = path.join(RES_XML_DIR, 'file_paths.xml');
  if (fs.existsSync(defaultFilePaths)) {
    let fp = fs.readFileSync(defaultFilePaths, 'utf8');
    if (!fp.includes('path="apks/"')) {
      fp = fp.replace('</paths>', '    <cache-path name="apks" path="apks/" />\n</paths>');
      fs.writeFileSync(defaultFilePaths, fp, 'utf8');
    }
  }

  if (!manifest.includes('android:scheme="dfws-dfwstore"')) {
    const deepFilter = `
            <intent-filter>
                <action android:name="android.intent.action.VIEW" />
                <category android:name="android.intent.category.DEFAULT" />
                <category android:name="android.intent.category.BROWSABLE" />
                <data android:scheme="dfws-dfwstore" android:host="open" />
            </intent-filter>`;
    manifest = manifest.replace('</activity>', `${deepFilter}\n        </activity>`);
  }

  let pkgIds = [];
  if (fs.existsSync(REGISTRY_PATH)) {
    const reg = JSON.parse(fs.readFileSync(REGISTRY_PATH, 'utf8'));
    for (const app of reg) {
      if (app.packageId) pkgIds.push(app.packageId);
      if (Array.isArray(app.packageIds)) pkgIds.push(...app.packageIds);
    }
  }
  pkgIds = [...new Set(pkgIds)];
  const pkgTags = pkgIds.map((id) => `        <package android:name="${id}" />`).join('\n');
  const queriesBlock = `    <queries>
${pkgTags}
        <intent>
            <action android:name="android.intent.action.VIEW" />
            <category android:name="android.intent.category.BROWSABLE" />
            <data android:scheme="https" />
        </intent>
    </queries>`;

  if (/<queries>[\s\S]*?<\/queries>/.test(manifest)) {
    manifest = manifest.replace(/<queries>[\s\S]*?<\/queries>/, queriesBlock);
  } else {
    manifest = manifest.replace('</manifest>', `\n${queriesBlock}\n</manifest>`);
  }

  fs.writeFileSync(MANIFEST_PATH, manifest, 'utf8');
}

// 6. Update android/app/build.gradle versionCode, versionName & WorkManager dependency
if (fs.existsSync(GRADLE_PATH)) {
  let gradle = fs.readFileSync(GRADLE_PATH, 'utf8');
  const runNum = Number(process.env.RUN_NUM || process.env.GITHUB_RUN_NUMBER || '1');
  const versionCode = 100 + runNum;
  const versionName = `1.0.${runNum}`;
  gradle = gradle.replace(/versionCode\s+\d+/, `versionCode ${versionCode}`);
  gradle = gradle.replace(/versionName\s+"[^"]+"/, `versionName "${versionName}"`);
  if (!gradle.includes('androidx.work:work-runtime')) {
    gradle = gradle.replace(
      /dependencies\s*\{/,
      `dependencies {\n    implementation "androidx.work:work-runtime:2.9.0"`
    );
  }
  fs.writeFileSync(GRADLE_PATH, gradle, 'utf8');
}

// 7. Prepend Maven Central GCS mirror in root android/build.gradle
if (fs.existsSync(ROOT_GRADLE_PATH)) {
  let rootGradle = fs.readFileSync(ROOT_GRADLE_PATH, 'utf8');
  if (!rootGradle.includes('maven-central.storage-download.googleapis.com')) {
    rootGradle = rootGradle.replace(
      /mavenCentral\(\)/g,
      `maven { url 'https://maven-central.storage-download.googleapis.com/maven2' }\n        mavenCentral()`
    );
    fs.writeFileSync(ROOT_GRADLE_PATH, rootGradle, 'utf8');
  }
}

console.log('[DFWStore] Android native plugin, WorkManager, SHA-256, FileProvider, queries & version configured.');
