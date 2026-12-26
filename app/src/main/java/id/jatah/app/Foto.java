package id.jatah.app;

import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Matrix;
import android.media.ExifInterface;
import android.net.Uri;
import android.util.Base64;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;

/** Foto wallpaper: disalin ke penyimpanan aplikasi, diperkecil, dan ditegakkan. Foto asli tidak disentuh. */
final class Foto {
    private static final int SISI = 1800;
    private static final long MAKS = 60L * 1024 * 1024;

    private Foto() {}

    private static File berkas(Context c) {
        return new File(c.getFilesDir(), "wallpaper.jpg");
    }

    static void hapus(Context c) {
        if (berkas(c).exists() && !berkas(c).delete()) android.util.Log.w("Jatah", "Foto gagal dihapus");
    }

    static void simpan(Context c, Uri uri) throws IOException {
        File mentah = new File(c.getCacheDir(), "foto-mentah"), jadi = new File(c.getFilesDir(), "wallpaper.tmp");
        try {
            InputStream in = c.getContentResolver().openInputStream(uri);
            if (in == null) throw new IOException("Tidak bisa membaca");
            try {
                salin(in, mentah);
            } finally {
                in.close();
            }
            BitmapFactory.Options o = new BitmapFactory.Options();
            o.inJustDecodeBounds = true;
            BitmapFactory.decodeFile(mentah.getPath(), o);
            int sisi = Math.max(o.outWidth, o.outHeight);
            if (sisi <= 0) throw new IOException("Bukan gambar");
            o.inJustDecodeBounds = false;
            o.inSampleSize = 1;
            while (sisi / (o.inSampleSize * 2) >= SISI) o.inSampleSize *= 2;
            Bitmap b = BitmapFactory.decodeFile(mentah.getPath(), o);
            if (b == null) throw new IOException("Bukan gambar");
            Matrix m = new Matrix();
            float k = Math.min(1f, (float) SISI / Math.max(b.getWidth(), b.getHeight()));
            m.postScale(k, k);
            m.postRotate(putaran(mentah));
            Bitmap tegak = Bitmap.createBitmap(b, 0, 0, b.getWidth(), b.getHeight(), m, true);
            OutputStream out = new FileOutputStream(jadi);
            try {
                if (!tegak.compress(Bitmap.CompressFormat.JPEG, 84, out)) throw new IOException("Gagal menyimpan");
            } finally {
                out.close();
            }
            if (!jadi.renameTo(berkas(c))) throw new IOException("Gagal menyimpan");
        } finally {
            mentah.delete();
            jadi.delete();
        }
    }

    private static void salin(InputStream in, File ke) throws IOException {
        OutputStream out = new FileOutputStream(ke);
        try {
            byte[] buf = new byte[65536];
            long total = 0;
            int n;
            while ((n = in.read(buf)) > 0) {
                total += n;
                if (total > MAKS) throw new IOException("Foto terlalu besar");
                out.write(buf, 0, n);
            }
        } finally {
            out.close();
        }
    }

    private static int putaran(File f) {
        try {
            switch (new ExifInterface(f.getPath()).getAttributeInt(ExifInterface.TAG_ORIENTATION, 1)) {
                case ExifInterface.ORIENTATION_ROTATE_90: return 90;
                case ExifInterface.ORIENTATION_ROTATE_180: return 180;
                case ExifInterface.ORIENTATION_ROTATE_270: return 270;
                default: return 0;
            }
        } catch (IOException e) {
            return 0; // Bukan JPEG, jadi tidak ada catatan arah.
        }
    }

    /** Alamat data: untuk halaman, atau teks kosong kalau belum ada foto. */
    static String baca(Context c) {
        File f = berkas(c);
        if (!f.exists()) return "";
        try {
            InputStream in = new FileInputStream(f);
            try {
                ByteArrayOutputStream o = new ByteArrayOutputStream((int) f.length());
                byte[] buf = new byte[65536];
                int n;
                while ((n = in.read(buf)) > 0) o.write(buf, 0, n);
                return "data:image/jpeg;base64," + Base64.encodeToString(o.toByteArray(), Base64.NO_WRAP);
            } finally {
                in.close();
            }
        } catch (IOException e) {
            return "";
        }
    }
}
