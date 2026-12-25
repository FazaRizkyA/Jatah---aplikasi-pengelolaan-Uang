package id.jatah.app;

import android.content.Context;
import android.database.Cursor;
import android.database.sqlite.SQLiteDatabase;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/** Menjalankan SQL dari data.js. Skema dan aturan data ada di sana, bukan di sini. */
final class Basis {
    private static SQLiteDatabase db;

    private Basis() {}

    static synchronized SQLiteDatabase db(Context c) {
        if (db == null || !db.isOpen()) {
            db = c.getApplicationContext().openOrCreateDatabase("jatah.db", Context.MODE_PRIVATE, null);
        }
        return db;
    }

    static synchronized String kueri(Context c, String sql, String args) {
        Cursor k = null;
        try {
            JSONArray a = new JSONArray(args);
            String[] teks = new String[a.length()];
            for (int i = 0; i < teks.length; i++) teks[i] = a.isNull(i) ? "" : a.getString(i);
            k = db(c).rawQuery(sql, teks);
            String[] nama = k.getColumnNames();
            JSONArray baris = new JSONArray();
            while (k.moveToNext()) {
                JSONObject o = new JSONObject();
                for (int i = 0; i < nama.length; i++) {
                    switch (k.getType(i)) {
                        case Cursor.FIELD_TYPE_NULL: o.put(nama[i], JSONObject.NULL); break;
                        case Cursor.FIELD_TYPE_INTEGER: o.put(nama[i], k.getLong(i)); break;
                        case Cursor.FIELD_TYPE_FLOAT: o.put(nama[i], k.getDouble(i)); break;
                        default: o.put(nama[i], k.getString(i));
                    }
                }
                baris.put(o);
            }
            return new JSONObject().put("baris", baris).toString();
        } catch (Exception e) {
            return galat(e);
        } finally {
            if (k != null) k.close();
        }
    }

    static synchronized String jalankan(Context c, String paket) {
        SQLiteDatabase d = null;
        try {
            JSONArray p = new JSONArray(paket);
            d = db(c);
            d.beginTransaction();
            for (int i = 0; i < p.length(); i++) {
                JSONArray perintah = p.getJSONArray(i);
                JSONArray a = perintah.getJSONArray(1);
                Object[] isi = new Object[a.length()];
                for (int j = 0; j < isi.length; j++) {
                    Object v = a.isNull(j) ? null : a.get(j);
                    isi[j] = v instanceof Integer ? Long.valueOf((Integer) v) : v;
                }
                d.execSQL(perintah.getString(0), isi);
            }
            long id = 0;
            Cursor k = d.rawQuery("SELECT last_insert_rowid()", null);
            try {
                if (k.moveToFirst()) id = k.getLong(0);
            } finally {
                k.close();
            }
            d.setTransactionSuccessful();
            return new JSONObject().put("id", id).toString();
        } catch (Exception e) {
            return galat(e);
        } finally {
            if (d != null && d.inTransaction()) d.endTransaction();
        }
    }

    /** Dipakai pengingat: apakah hari ini sudah tercatat. */
    static synchronized boolean tercatat(Context c, String tanggal) {
        Cursor k = null;
        try {
            k = db(c).rawQuery("SELECT 1 FROM hari WHERE tanggal = ?", new String[] {tanggal});
            return k.moveToFirst();
        } catch (Exception e) {
            return false;
        } finally {
            if (k != null) k.close();
        }
    }

    private static String galat(Exception e) {
        try {
            return new JSONObject().put("galat", "Data tidak tersimpan (" + e.getMessage() + ")").toString();
        } catch (JSONException x) {
            return "{\"galat\":\"Data tidak tersimpan\"}";
        }
    }
}
