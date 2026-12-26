package id.jatah.app;

import android.app.Activity;
import android.app.KeyguardManager;
import android.content.ActivityNotFoundException;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.res.Configuration;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.SystemClock;
import android.view.HapticFeedbackConstants;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;

import org.json.JSONException;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;

public final class Utama extends Activity {
    private static final int SIMPAN = 1, BUKA = 2, KUNCI = 3, IZIN = 4, FOTO = 5;
    private static final long JEDA_KUNCI = 30_000;
    private static final int MAKS_BERKAS = 50 * 1024 * 1024;

    private WebView web;
    private boolean siap, terbuka, menungguKunci, menungguBerkas;
    private int tepiAtas, tepiBawah;
    private long ditinggal;
    private volatile String jenisBerkas = "", isiBerkas = "";

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        web = new WebView(this);
        web.setBackgroundColor(getResources().getColor(R.color.latar, getTheme()));
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setAllowContentAccess(false);
        s.setSaveFormData(false);
        web.setWebViewClient(new WebViewClient() {
            @Override
            public void onPageFinished(WebView v, String url) {
                siap = true;
                kirimTepi();
            }

            @Override
            @SuppressWarnings("deprecation")
            public boolean shouldOverrideUrlLoading(WebView v, String url) {
                return true; // Halaman lain tidak pernah dibuka di sini.
            }
        });
        web.addJavascriptInterface(new Jembatan(), "Native");
        FrameLayout akar = new FrameLayout(this);
        akar.addView(web, new FrameLayout.LayoutParams(-1, -1));
        setContentView(akar);
        layarPenuh((getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK)
                != Configuration.UI_MODE_NIGHT_YES);
        akar.setOnApplyWindowInsetsListener(new View.OnApplyWindowInsetsListener() {
            @Override
            public WindowInsets onApplyWindowInsets(View v, WindowInsets in) {
                aturTepi(in);
                return in.consumeSystemWindowInsets();
            }
        });
        terbuka = !terkunci();
        web.setVisibility(terbuka ? View.VISIBLE : View.INVISIBLE);
        lindungi();
        web.loadUrl("file:///android_asset/index.html");
        Pengingat.siapkanSaluran(this);
        Pengingat.jadwalkan(this);
    }

    @Override
    protected void onResume() {
        super.onResume();
        web.onResume();
        if (!isFinishing() && terkunci() && !menungguKunci && !menungguBerkas
                && (!terbuka || SystemClock.elapsedRealtime() - ditinggal > JEDA_KUNCI)) {
            mintaKunci();
        }
        if (siap) js("App.lanjut()");
    }

    @Override
    protected void onPause() {
        ditinggal = SystemClock.elapsedRealtime();
        web.onPause();
        super.onPause();
    }

    @Override
    protected void onDestroy() {
        web.destroy();
        super.onDestroy();
    }

    @Override
    public void onConfigurationChanged(Configuration c) {
        super.onConfigurationChanged(c);
        if (siap) js("App.lanjut()");
    }

    @Override
    public void onBackPressed() {
        if (!siap) {
            moveTaskToBack(true);
            return;
        }
        web.evaluateJavascript("App.kembali()", new ValueCallback<String>() {
            @Override
            public void onReceiveValue(String v) {
                if (!"true".equals(v)) moveTaskToBack(true);
            }
        });
    }

    /* ---------- Layar penuh ---------- */

    @SuppressWarnings("deprecation")
    private void layarPenuh(boolean terang) {
        int f = View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION;
        if (terang) f |= View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR;
        if (terang && Build.VERSION.SDK_INT >= 26) f |= 0x10; // SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR
        getWindow().setStatusBarColor(Color.TRANSPARENT);
        // Sebelum Android 8 ikon navigasi selalu putih, jadi latarnya perlu digelapkan.
        getWindow().setNavigationBarColor(Build.VERSION.SDK_INT >= 26 ? Color.TRANSPARENT : 0x73000000);
        getWindow().getDecorView().setSystemUiVisibility(f);
    }

    /** Papan ketik memendekkan halaman; bilah HP hanya memberi jarak aman lewat CSS. */
    @SuppressWarnings("deprecation")
    private void aturTepi(WindowInsets in) {
        int bawah = in.getSystemWindowInsetBottom(), tetap = in.getStableInsetBottom();
        boolean mengetik = bawah > tetap;
        FrameLayout.LayoutParams p = (FrameLayout.LayoutParams) web.getLayoutParams();
        int jarak = mengetik ? bawah : 0;
        if (p.bottomMargin != jarak) {
            p.bottomMargin = jarak;
            web.setLayoutParams(p);
        }
        float d = getResources().getDisplayMetrics().density;
        tepiAtas = Math.round(in.getSystemWindowInsetTop() / d);
        tepiBawah = mengetik ? 0 : Math.round(bawah / d);
        kirimTepi();
    }

    private void kirimTepi() {
        if (siap) js("App.tepi(" + tepiAtas + ", " + tepiBawah + ")");
    }

    private void js(String s) {
        web.evaluateJavascript(s, null);
    }

    /* ---------- Kunci layar bawaan HP ---------- */

    private boolean terkunci() {
        return Pengingat.atur(this).getBoolean("kunci", false);
    }

    /** Isi aplikasi tidak muncul di daftar aplikasi terbaru selama kunci aktif. */
    private void lindungi() {
        if (terkunci()) getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);
        else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_SECURE);
    }

    @SuppressWarnings("deprecation")
    private void mintaKunci() {
        KeyguardManager k = (KeyguardManager) getSystemService(Context.KEYGUARD_SERVICE);
        Intent i = k.createConfirmDeviceCredentialIntent("Jatah terkunci", "Buka dengan kunci HP kamu");
        if (i == null) { // Kunci HP sudah dimatikan pemiliknya, jadi tidak ada yang bisa diminta.
            bukaKunci();
            return;
        }
        terbuka = false;
        menungguKunci = true;
        web.setVisibility(View.INVISIBLE);
        startActivityForResult(i, KUNCI);
    }

    private void bukaKunci() {
        terbuka = true;
        web.setVisibility(View.VISIBLE);
    }

    /* ---------- Berkas ---------- */

    @Override
    protected void onActivityResult(final int kode, int hasil, Intent data) {
        super.onActivityResult(kode, hasil, data);
        if (kode == KUNCI) {
            menungguKunci = false;
            if (hasil == RESULT_OK) {
                ditinggal = SystemClock.elapsedRealtime();
                bukaKunci();
            } else {
                finish(); // Bukan moveTaskToBack: onResume berikutnya akan langsung meminta kunci lagi.
            }
            return;
        }
        if (kode != SIMPAN && kode != BUKA && kode != FOTO) return;
        menungguBerkas = false;
        ditinggal = SystemClock.elapsedRealtime();
        final Uri uri = hasil == RESULT_OK && data != null ? data.getData() : null;
        if (uri == null) {
            selesaiBerkas(kode, false);
            return;
        }
        new Thread(new Runnable() {
            @Override
            public void run() {
                boolean ok = true;
                try {
                    if (kode == SIMPAN) tulis(uri);
                    else if (kode == FOTO) Foto.simpan(Utama.this, uri);
                    else isiBerkas = baca(uri);
                } catch (Exception | OutOfMemoryError e) {
                    android.util.Log.w("Jatah", "Berkas gagal diproses", e);
                    ok = false;
                }
                final boolean berhasil = ok;
                runOnUiThread(new Runnable() {
                    @Override
                    public void run() {
                        selesaiBerkas(kode, berhasil);
                    }
                });
            }
        }).start();
    }

    private void selesaiBerkas(int kode, boolean ok) {
        if (kode == SIMPAN) isiBerkas = "";
        js("App.berkas('" + (kode == SIMPAN ? jenisBerkas : kode == FOTO ? "foto" : "buka") + "', " + ok + ")");
    }

    private void tulis(Uri uri) throws IOException {
        OutputStream o = getContentResolver().openOutputStream(uri, "wt");
        if (o == null) throw new IOException("Tidak bisa menulis");
        try {
            o.write(isiBerkas.getBytes("UTF-8"));
        } finally {
            o.close();
        }
    }

    private String baca(Uri uri) throws IOException {
        InputStream in = getContentResolver().openInputStream(uri);
        if (in == null) throw new IOException("Tidak bisa membaca");
        try {
            ByteArrayOutputStream o = new ByteArrayOutputStream();
            byte[] buf = new byte[65536];
            int n;
            while ((n = in.read(buf)) > 0) {
                o.write(buf, 0, n);
                if (o.size() > MAKS_BERKAS) throw new IOException("Berkas terlalu besar");
            }
            return o.toString("UTF-8");
        } finally {
            in.close();
        }
    }

    /* ---------- Jembatan untuk app.js dan data.js ---------- */

    private final class Jembatan {
        @JavascriptInterface
        public String kueri(String sql, String args) {
            return Basis.kueri(Utama.this, sql, args);
        }

        @JavascriptInterface
        public String jalankan(String paket) {
            return Basis.jalankan(Utama.this, paket);
        }

        @JavascriptInterface
        public boolean gelap() {
            return (getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK)
                    == Configuration.UI_MODE_NIGHT_YES;
        }

        /** Getaran ketikan halus; mengikuti pengaturan getar HP dan tidak butuh izin. */
        @JavascriptInterface
        public void getar() {
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    web.performHapticFeedback(HapticFeedbackConstants.KEYBOARD_TAP);
                }
            });
        }

        @JavascriptInterface
        public String versi() {
            try {
                return getPackageManager().getPackageInfo(getPackageName(), 0).versionName;
            } catch (PackageManager.NameNotFoundException e) {
                return "";
            }
        }

        /** Wallpaper tembus ke belakang bilah HP; di sini hanya warna ikonnya yang diatur. */
        @JavascriptInterface
        public void bilah(final boolean terang) {
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    layarPenuh(terang);
                }
            });
        }

        @JavascriptInterface
        public void pilihFoto() {
            mulai(new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("image/*"), FOTO);
        }

        @JavascriptInterface
        public String foto() {
            return Foto.baca(Utama.this);
        }

        @JavascriptInterface
        public void hapusFoto() {
            Foto.hapus(Utama.this);
        }

        @JavascriptInterface
        public void simpanBerkas(String jenis, final String nama, final String mime, String isi) {
            jenisBerkas = "csv".equals(jenis) ? "csv" : "cadangan";
            isiBerkas = isi;
            mulai(new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
                    .setType(mime).putExtra(Intent.EXTRA_TITLE, nama), SIMPAN);
        }

        @JavascriptInterface
        public void bukaBerkas() {
            mulai(new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*"), BUKA);
        }

        private void mulai(final Intent i, final int kode) {
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    try {
                        menungguBerkas = true;
                        startActivityForResult(i, kode);
                    } catch (ActivityNotFoundException e) {
                        menungguBerkas = false;
                        selesaiBerkas(kode, false);
                    }
                }
            });
        }

        @JavascriptInterface
        public String ambilBerkas() {
            String s = isiBerkas;
            isiBerkas = "";
            return s;
        }

        @JavascriptInterface
        public String pengingat() throws JSONException {
            return new JSONObject().put("aktif", Pengingat.atur(Utama.this).getBoolean("ingat", false))
                    .put("jam", Pengingat.atur(Utama.this).getString("jam", "20:00")).toString();
        }

        @JavascriptInterface
        public void aturPengingat(boolean aktif, String jam) {
            if (!jam.matches("([01]\\d|2[0-3]):[0-5]\\d")) return;
            Pengingat.atur(Utama.this).edit().putBoolean("ingat", aktif).putString("jam", jam).commit();
            Pengingat.jadwalkan(Utama.this);
            if (aktif && Build.VERSION.SDK_INT >= 33
                    && checkSelfPermission("android.permission.POST_NOTIFICATIONS") != PackageManager.PERMISSION_GRANTED) {
                runOnUiThread(new Runnable() {
                    @Override
                    public void run() {
                        requestPermissions(new String[] {"android.permission.POST_NOTIFICATIONS"}, IZIN);
                    }
                });
            }
        }

        @JavascriptInterface
        public boolean terkunci() {
            return Utama.this.terkunci();
        }

        @JavascriptInterface
        public boolean aturKunci(boolean aktif) {
            KeyguardManager k = (KeyguardManager) getSystemService(Context.KEYGUARD_SERVICE);
            if (aktif && !k.isDeviceSecure()) return false;
            Pengingat.atur(Utama.this).edit().putBoolean("kunci", aktif).commit();
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    lindungi();
                }
            });
            return true;
        }
    }

    @Override
    public void onRequestPermissionsResult(int kode, String[] izin, int[] hasil) {
        if (kode == IZIN && (hasil.length == 0 || hasil[0] != PackageManager.PERMISSION_GRANTED)) {
            // Tanpa izin notifikasi pengingat tidak akan muncul, jadi jangan tampil aktif.
            Pengingat.atur(this).edit().putBoolean("ingat", false).commit();
            Pengingat.jadwalkan(this);
            js("App.izinDitolak()");
        }
    }
}
