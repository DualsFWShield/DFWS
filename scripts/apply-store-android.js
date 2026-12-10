/**
 * Injects DFWStorePlugin, DFWSLauncherPlugin, MainActivity, FileProvider,
 * PackageManager queries, and versionCode/versionName into Capacitor Android project.
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const ANDROID_MAIN = path.join(ROOT, 'android', 'app', 'src', 'main');
const JAVA_DIR = path.join(ANDROID_MAIN, 'java', 'be', 'dualsfwshield', 'dfwstore');
const RES_XML_DIR = path.join(ANDROID_MAIN, 'res', 'xml');
const MANIFEST_PATH = path.join(ANDROID_MAIN, 'AndroidManifest.xml');
const GRADLE_PATH = path.join(ROOT, 'android', 'app', 'build.gradle');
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

// 2b. DFWStoreFileProvider.java (dedicated FileProvider avoiding collision with Capacitor's default FileProvider)
fs.writeFileSync(
  path.join(JAVA_DIR, 'DFWStoreFileProvider.java'),
  `package be.dualsfwshield.dfwstore;

import androidx.core.content.FileProvider;

public class DFWStoreFileProvider extends FileProvider {
}
`,
  'utf8'
);

// 3. DFWStorePlugin.java
fs.writeFileSync(
  path.join(JAVA_DIR, 'DFWStorePlugin.java'),
  `package be.dualsfwshield.dfwstore;

import android.app.Activity;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.content.pm.Signature;
import android.content.pm.SigningInfo;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import androidx.activity.result.ActivityResult;
import androidx.core.content.FileProvider;
import androidx.core.content.pm.PackageInfoCompat;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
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
import org.json.JSONObject;

@CapacitorPlugin(name = "DFWStore")
public class DFWStorePlugin extends Plugin {

    private String pendingUninstallPkg = null;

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
                String currentUrl = "https://github.com/" + repo + "/releases/latest";
                String tag = "";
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
                            code = conn.getResponseCode();
                        }
                        String loc = conn.getHeaderField("Location");
                        if (loc == null || loc.isEmpty()) {
                            break;
                        }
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
                            tag = URLDecoder.decode(rawTag, "UTF-8");
                            break;
                        }
                    } finally {
                        if (conn != null) conn.disconnect();
                    }
                }

                if (tag.isEmpty()) {
                    JSObject fail = new JSObject();
                    fail.put("ok", false);
                    fail.put("error", "no_tag");
                    call.resolve(fail);
                    return;
                }

                String htmlUrl = "https://github.com/" + repo + "/releases/tag/" + tag;
                String metaUrl = "https://github.com/" + repo + "/releases/download/" + tag + "/release-meta.json";
                String metaBody = null;
                String walkUrl = metaUrl;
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
                            metaBody = sb.toString();
                        }
                        break;
                    } finally {
                        if (conn != null) conn.disconnect();
                    }
                }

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
                            String probeUrl = dlUrl;
                            long contentLen = 0;
                            boolean foundAsset = false;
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
                                    String etag = "";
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
                            if (foundAsset) {
                                JSObject vObj = new JSObject();
                                vObj.put("id", vid);
                                vObj.put("apkName", fName);
                                vObj.put("apkUrl", dlUrl);
                                vObj.put("apkSize", contentLen);
                                if (!etag.isEmpty()) vObj.put("etag", etag);
                                variantsOut.put(vObj);
                                if (firstUrl.isEmpty()) {
                                    firstUrl = dlUrl;
                                    firstName = fName;
                                    firstSize = contentLen;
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
                            call.resolve(okVar);
                            return;
                        }
                    }
                    JSObject noMeta = new JSObject();
                    noMeta.put("ok", false);
                    noMeta.put("tag", tag);
                    noMeta.put("htmlUrl", htmlUrl);
                    call.resolve(noMeta);
                    return;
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
                        String probeUrl = dlUrl;
                        long contentLen = 0;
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
                                }
                                break;
                            } catch (Throwable ignored) {
                                break;
                            } finally {
                                if (conn != null) conn.disconnect();
                            }
                        }
                        JSObject vObj = new JSObject();
                        vObj.put("id", vid);
                        vObj.put("apkName", vApkName);
                        vObj.put("apkUrl", dlUrl);
                        vObj.put("apkSize", contentLen);
                        if (!etag.isEmpty()) vObj.put("etag", etag);
                        if (vItem.has("versionCode")) vObj.put("versionCode", vItem.optLong("versionCode", 0));
                        if (vItem.has("versionName")) vObj.put("versionName", vItem.optString("versionName", ""));
                        if (vItem.has("packageId")) vObj.put("packageId", vItem.optString("packageId", ""));
                        variantsOut.put(vObj);
                        if (firstUrl.isEmpty()) {
                            firstUrl = dlUrl;
                            firstName = vApkName;
                            firstSize = contentLen;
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
                        call.resolve(okVar);
                        return;
                    }
                }

                String apkName = metaJson.optString("apkName", "");
                String apkUrl = apkName.isEmpty() ? "" : "https://github.com/" + repo + "/releases/download/" + tag + "/" + apkName;

                JSObject ok = new JSObject();
                ok.put("ok", true);
                ok.put("tag", tag);
                ok.put("name", tag);
                ok.put("htmlUrl", htmlUrl);
                ok.put("apkUrl", apkUrl);
                ok.put("apkName", apkName);
                ok.put("apkSize", 0);
                ok.put("meta", metaObj);
                call.resolve(ok);
            } catch (Throwable err) {
                JSObject fail = new JSObject();
                fail.put("ok", false);
                fail.put("error", err.getMessage() != null ? err.getMessage() : "fetch_error");
                call.resolve(fail);
            }
        }).start();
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

        try {
            Intent i = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + getContext().getPackageName()));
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
    public void downloadAndInspectApk(PluginCall call) {
        String urlStr = call.getString("url", "");
        String appId = call.getString("appId", "app");
        String expectedPkg = call.getString("expectedPackageId", "");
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
                try (InputStream in = new BufferedInputStream(conn.getInputStream());
                     FileOutputStream out = new FileOutputStream(outFile)) {
                    byte[] buf = new byte[16384];
                    int read;
                    while ((read = in.read(buf)) != -1) {
                        out.write(buf, 0, read);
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
            call.reject("Désinstallation annulée par l'utilisateur");
        }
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
    '<uses-permission android:name="android.permission.REQUEST_DELETE_PACKAGES" />'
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

  if (!manifest.includes('<queries>')) {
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
    const queries = `
    <queries>
${pkgTags}
        <intent>
            <action android:name="android.intent.action.VIEW" />
            <category android:name="android.intent.category.BROWSABLE" />
            <data android:scheme="https" />
        </intent>
    </queries>`;
    manifest = manifest.replace('</manifest>', `${queries}\n</manifest>`);
  }

  fs.writeFileSync(MANIFEST_PATH, manifest, 'utf8');
}

// 6. Update android/app/build.gradle versionCode & versionName
if (fs.existsSync(GRADLE_PATH)) {
  let gradle = fs.readFileSync(GRADLE_PATH, 'utf8');
  const runNum = Number(process.env.RUN_NUM || process.env.GITHUB_RUN_NUMBER || '1');
  const versionCode = 100 + runNum;
  const versionName = `1.0.${runNum}`;
  gradle = gradle.replace(/versionCode\s+\d+/, `versionCode ${versionCode}`);
  gradle = gradle.replace(/versionName\s+"[^"]+"/, `versionName "${versionName}"`);
  fs.writeFileSync(GRADLE_PATH, gradle, 'utf8');
}

console.log('[DFWStore] Android native plugin, FileProvider, queries & version configured.');
