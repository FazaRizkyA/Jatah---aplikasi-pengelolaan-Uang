package id.jatah.app;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;

import java.text.SimpleDateFormat;
import java.util.Calendar;
import java.util.Date;
import java.util.Locale;

/** Satu notifikasi per hari pada jam pilihan pengguna, dilewati kalau hari itu sudah tercatat. */
public final class Pengingat extends BroadcastReceiver {
    static final String INGATKAN = "id.jatah.app.INGATKAN";
    private static final String SALURAN = "pengingat";

    static SharedPreferences atur(Context c) {
        return c.getSharedPreferences("perangkat", Context.MODE_PRIVATE);
    }

    @Override
    public void onReceive(Context c, Intent i) {
        if (!atur(c).getBoolean("ingat", false)) return;
        if (INGATKAN.equals(i.getAction())) {
            String hari = new SimpleDateFormat("yyyy-MM-dd", Locale.US).format(new Date());
            if (!Basis.tercatat(c, hari)) tampilkan(c);
        }
        jadwalkan(c);
    }

    private static PendingIntent niat(Context c) {
        return PendingIntent.getBroadcast(c, 1, new Intent(c, Pengingat.class).setAction(INGATKAN),
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    static void jadwalkan(Context c) {
        AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
        PendingIntent p = niat(c);
        am.cancel(p);
        if (!atur(c).getBoolean("ingat", false)) return;
        String[] jam = atur(c).getString("jam", "20:00").split(":");
        Calendar k = Calendar.getInstance();
        k.set(Calendar.HOUR_OF_DAY, Integer.parseInt(jam[0]));
        k.set(Calendar.MINUTE, Integer.parseInt(jam[1]));
        k.set(Calendar.SECOND, 0);
        k.set(Calendar.MILLISECOND, 0);
        if (k.getTimeInMillis() <= System.currentTimeMillis()) k.add(Calendar.DAY_OF_MONTH, 1);
        // Tidak memakai alarm presisi, jadi tidak perlu izin khusus. Bisa bergeser beberapa menit.
        am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, k.getTimeInMillis(), p);
    }

    static void siapkanSaluran(Context c) {
        if (Build.VERSION.SDK_INT < 26) return;
        try {
            // Lewat refleksi supaya bisa dikompilasi dengan android.jar API 23.
            Class<?> kelas = Class.forName("android.app.NotificationChannel");
            Object s = kelas.getConstructor(String.class, CharSequence.class, int.class)
                    .newInstance(SALURAN, "Pengingat mencatat", 3);
            NotificationManager.class.getMethod("createNotificationChannel", kelas)
                    .invoke(c.getSystemService(Context.NOTIFICATION_SERVICE), s);
        } catch (Exception e) {
            android.util.Log.w("Jatah", "Saluran notifikasi gagal dibuat", e);
        }
    }

    private static void tampilkan(Context c) {
        siapkanSaluran(c);
        PendingIntent buka = PendingIntent.getActivity(c, 2, new Intent(c, Utama.class),
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        Notification.Builder b = new Notification.Builder(c);
        if (Build.VERSION.SDK_INT >= 26) {
            try {
                Notification.Builder.class.getMethod("setChannelId", String.class).invoke(b, SALURAN);
            } catch (Exception e) {
                android.util.Log.w("Jatah", "Saluran notifikasi gagal dipasang", e);
            }
        }
        Notification n = b.setSmallIcon(R.drawable.notif)
                .setColor(0xFF17704F)
                .setContentTitle("Hari ini belum dicatat")
                .setContentText("Catat belanjamu, atau tandai tidak belanja.")
                .setContentIntent(buka)
                .setAutoCancel(true)
                .build();
        ((NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE)).notify(1, n);
    }
}
