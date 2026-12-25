/* Penyimpanan. Semua SQL ada di sini; Android hanya menjalankannya lewat jembatan Native. */
(function (g) {
  'use strict';
  const L = g.L;
  const SKEMA = [
    'CREATE TABLE IF NOT EXISTS kategori (id INTEGER PRIMARY KEY AUTOINCREMENT, nama TEXT NOT NULL, ikon TEXT NOT NULL, arsip INTEGER NOT NULL DEFAULT 0)',
    'CREATE TABLE IF NOT EXISTS dompet (id INTEGER PRIMARY KEY AUTOINCREMENT, nama TEXT NOT NULL, saldo_awal INTEGER NOT NULL DEFAULT 0, arsip INTEGER NOT NULL DEFAULT 0)',
    'CREATE TABLE IF NOT EXISTS transaksi (id INTEGER PRIMARY KEY AUTOINCREMENT, jenis TEXT NOT NULL, nominal INTEGER NOT NULL CHECK (nominal > 0), tanggal TEXT NOT NULL, kategori_id INTEGER, dompet_id INTEGER NOT NULL, tujuan_id INTEGER, catatan TEXT NOT NULL DEFAULT \'\', dibuat TEXT NOT NULL)',
    'CREATE TABLE IF NOT EXISTS budget (mulai TEXT PRIMARY KEY, akhir TEXT NOT NULL, nominal INTEGER NOT NULL, awal INTEGER NOT NULL DEFAULT 0)',
    'CREATE TABLE IF NOT EXISTS hari (tanggal TEXT PRIMARY KEY, cara TEXT NOT NULL)',
    'CREATE TABLE IF NOT EXISTS atur (kunci TEXT PRIMARY KEY, nilai TEXT NOT NULL)',
    'CREATE INDEX IF NOT EXISTS idx_tanggal ON transaksi (tanggal)',
    'CREATE INDEX IF NOT EXISTS idx_kategori ON transaksi (kategori_id)',
    'CREATE INDEX IF NOT EXISTS idx_dompet ON transaksi (dompet_id, jenis, nominal)',
    'CREATE INDEX IF NOT EXISTS idx_tujuan ON transaksi (tujuan_id, nominal)'
  ];
  const KOLOM = {
    kategori: ['id', 'nama', 'ikon', 'arsip'],
    dompet: ['id', 'nama', 'saldo_awal', 'arsip'],
    transaksi: ['id', 'jenis', 'nominal', 'tanggal', 'kategori_id', 'dompet_id', 'tujuan_id', 'catatan', 'dibuat'],
    budget: ['mulai', 'akhir', 'nominal', 'awal'],
    hari: ['tanggal', 'cara'],
    atur: ['kunci', 'nilai']
  };

  function q(sql, args) {
    const r = JSON.parse(g.Native.kueri(sql, JSON.stringify(args || [])));
    if (r.galat) throw new Error(r.galat);
    return r.baris;
  }
  // Satu paket perintah berjalan dalam satu transaksi: semua berhasil atau tidak ada yang tersimpan.
  function x(paket) {
    const r = JSON.parse(g.Native.jalankan(JSON.stringify(paket)));
    if (r.galat) throw new Error(r.galat);
    return r.id;
  }
  const satu = (sql, args) => q(sql, args)[0];
  const hariIni = () => L.lokal(new Date());
  const kini = () => { const d = new Date(); return L.lokal(d) + 'T' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };

  const ambil = (k, bawaan) => { const r = satu('SELECT nilai FROM atur WHERE kunci = ?', [k]); return r ? r.nilai : bawaan; };
  const perintahAtur = (k, v) => ['INSERT OR REPLACE INTO atur (kunci, nilai) VALUES (?, ?)', [k, String(v)]];
  const atur = (k, v) => x([perintahAtur(k, v)]);

  function siap() {
    x(SKEMA.map((s) => [s, []]));
    if (!satu('SELECT id FROM kategori LIMIT 1')) {
      x([['Makan', 'makan'], ['Transport', 'transport'], ['Tempat tinggal', 'tinggal'], ['Pulsa', 'pulsa'], ['Hiburan', 'hiburan'], ['Lainnya', 'lain']]
        .map((k) => ['INSERT INTO kategori (nama, ikon) VALUES (?, ?)', k]).concat([perintahAtur('pakai_sejak', hariIni())]));
    }
  }

  const kategori = (semua) => q('SELECT k.*, EXISTS (SELECT 1 FROM transaksi t WHERE t.kategori_id = k.id) AS dipakai FROM kategori k ' + (semua ? '' : 'WHERE arsip = 0 ') + 'ORDER BY arsip, id');
  const dompet = (semua) => q('SELECT d.*, d.saldo_awal'
    + " + COALESCE((SELECT SUM(CASE jenis WHEN 'masuk' THEN nominal ELSE -nominal END) FROM transaksi WHERE dompet_id = d.id), 0)"
    + ' + COALESCE((SELECT SUM(nominal) FROM transaksi WHERE tujuan_id = d.id), 0) AS saldo,'
    + ' (EXISTS (SELECT 1 FROM transaksi WHERE dompet_id = d.id) OR EXISTS (SELECT 1 FROM transaksi WHERE tujuan_id = d.id)) AS dipakai'
    + ' FROM dompet d ' + (semua ? '' : 'WHERE arsip = 0 ') + 'ORDER BY arsip, id');

  // Daftar ringan untuk pilihan, tanpa menghitung saldo.
  const nama = (tabel) => q('SELECT * FROM ' + (tabel === 'dompet' ? 'dompet' : 'kategori') + ' ORDER BY arsip, id');

  /* Hari ini tercatat bila ada pengeluaran bertanggal hari ini yang juga dibuat hari ini,
     atau pengguna menekan "Tidak belanja hari ini". Hari yang sudah lewat tidak diubah. */
  function segarkanHari() {
    const t = hariIni();
    const ada = satu("SELECT id FROM transaksi WHERE tanggal = ? AND jenis = 'keluar' AND substr(dibuat, 1, 10) = ? LIMIT 1", [t, t]);
    if (ada) x([["INSERT OR REPLACE INTO hari (tanggal, cara) VALUES (?, 'transaksi')", [t]]]);
    else x([["DELETE FROM hari WHERE tanggal = ? AND cara = 'transaksi'", [t]]]);
  }
  const nihil = (ya) => x([ya ? ["INSERT OR IGNORE INTO hari (tanggal, cara) VALUES (?, 'nihil')", [hariIni()]] : ["DELETE FROM hari WHERE tanggal = ? AND cara = 'nihil'", [hariIni()]]]);
  const caraHariIni = () => { const r = satu('SELECT cara FROM hari WHERE tanggal = ?', [hariIni()]); return r ? r.cara : null; };
  const streak = () => L.streak(q('SELECT tanggal FROM hari ORDER BY tanggal').map((r) => r.tanggal), hariIni());

  const sisip = (t) => ['INSERT INTO transaksi (' + KOLOM.transaksi.join(', ') + ') VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)', KOLOM.transaksi.map((k) => (t[k] === undefined ? null : t[k]))];
  function periksa(t) {
    if (!(Number.isSafeInteger(t.nominal) && t.nominal > 0)) throw new Error('Nominal harus lebih dari 0.');
    if (t.jenis === 'keluar' && !t.kategori_id) throw new Error('Pilih kategori dulu.');
    if (t.jenis === 'pindah' && (!t.tujuan_id || t.tujuan_id === t.dompet_id)) throw new Error('Pilih dua dompet yang berbeda.');
    if (t.tanggal > hariIni()) throw new Error('Tanggal tidak boleh lewat dari hari ini.');
  }
  const rapi = (t) => ({ ...t, kategori_id: t.jenis === 'keluar' ? t.kategori_id : null, tujuan_id: t.jenis === 'pindah' ? t.tujuan_id : null, catatan: (t.catatan || '').trim() });
  // Mengembalikan daftar id yang dibuat (transfer dengan biaya admin menghasilkan dua catatan).
  function catat(t, biaya) {
    const a = rapi(t); periksa(a);
    const dibuat = kini(), ids = [];
    let n = (satu('SELECT COALESCE(MAX(id), 0) AS n FROM transaksi').n) + 1;
    // AUTOINCREMENT tidak memakai ulang id lama, jadi ikuti penghitungnya bila lebih besar.
    const urut = satu("SELECT seq FROM sqlite_sequence WHERE name = 'transaksi'");
    if (urut && urut.seq >= n) n = urut.seq + 1;
    const paket = [sisip({ ...a, id: n, dibuat })]; ids.push(n);
    if (a.jenis === 'pindah' && biaya > 0) {
      const lain = satu("SELECT id FROM kategori WHERE ikon = 'lain' ORDER BY id LIMIT 1") || satu('SELECT id FROM kategori ORDER BY id LIMIT 1');
      paket.push(sisip({ id: n + 1, jenis: 'keluar', nominal: biaya, tanggal: a.tanggal, kategori_id: lain.id, dompet_id: a.dompet_id, catatan: 'Biaya admin transfer', dibuat }));
      ids.push(n + 1);
    }
    paket.push(perintahAtur('dompet_terakhir', a.dompet_id));
    x(paket); segarkanHari();
    return ids;
  }
  function ubah(t) {
    const a = rapi(t); periksa(a);
    x([['UPDATE transaksi SET nominal = ?, tanggal = ?, kategori_id = ?, dompet_id = ?, tujuan_id = ?, catatan = ? WHERE id = ?', [a.nominal, a.tanggal, a.kategori_id, a.dompet_id, a.tujuan_id, a.catatan, a.id]]]);
    segarkanHari();
  }
  const transaksi = (id) => satu('SELECT * FROM transaksi WHERE id = ?', [id]);
  function hapus(ids) {
    const lama = ids.map(transaksi).filter(Boolean);
    x(lama.map((t) => ['DELETE FROM transaksi WHERE id = ?', [t.id]])); segarkanHari();
    return lama;
  }
  function pulihkanBaris(baris) { x(baris.map(sisip)); segarkanHari(); }

  const mulaiPeriode = () => Number(ambil('tgl_mulai', 1));
  function budget() {
    const per = L.periode(hariIni(), mulaiPeriode());
    let b = satu('SELECT * FROM budget WHERE mulai = ?', [per.mulai]);
    if (!b) {
      const lama = satu('SELECT * FROM budget ORDER BY mulai DESC LIMIT 1');
      if (!lama) return { per, budget: null };
      x([['INSERT INTO budget (mulai, akhir, nominal, awal) VALUES (?, ?, ?, 0)', [per.mulai, per.akhir, lama.nominal]]]);
      b = { nominal: lama.nominal, awal: 0 };
    }
    return { per, budget: b.nominal, awal: b.awal };
  }
  function aturBudget(nominal, tglMulai, awal) {
    const t = hariIni(), per = L.periode(t, tglMulai);
    const paket = [perintahAtur('tgl_mulai', tglMulai), ['DELETE FROM budget WHERE akhir >= ?', [t]]];
    if (nominal > 0) paket.push(['INSERT OR REPLACE INTO budget (mulai, akhir, nominal, awal) VALUES (?, ?, ?, ?)', [per.mulai, per.akhir, nominal, awal]]);
    else paket.push(['DELETE FROM budget', []]);
    x(paket);
  }
  const jumlah = (a, b) => satu("SELECT COALESCE(SUM(nominal), 0) AS n FROM transaksi WHERE jenis = 'keluar' AND tanggal >= ? AND tanggal <= ?", [a, b]).n;
  function ringkas() {
    const t = hariIni(), b = budget();
    const kemarin = t === b.per.mulai ? 0 : jumlah(b.per.mulai, L.geser(t, -1));
    const kini_ = jumlah(t, t), sebelum = kemarin + (b.awal || 0);
    const sisaHari = L.selisih(t, b.per.akhir) + 1;
    return { hariIni: t, per: b.per, budget: b.budget, awal: b.awal || 0, tercatat: kemarin, sebelum, kini: kini_, total: sebelum + kini_, sisaHari, j: b.budget == null ? null : L.jatah(b.budget, sebelum, kini_, sisaHari) };
  }

  const PILIH = 'SELECT t.*, k.nama AS kategori, k.ikon AS ikon, d.nama AS dompet, u.nama AS tujuan FROM transaksi t LEFT JOIN kategori k ON k.id = t.kategori_id LEFT JOIN dompet d ON d.id = t.dompet_id LEFT JOIN dompet u ON u.id = t.tujuan_id';
  const terakhir = (n) => q(PILIH + ' ORDER BY t.tanggal DESC, t.id DESC LIMIT ' + Number(n));
  function saring(f) {
    const w = [], a = [];
    if (f.dari) { w.push('t.tanggal >= ?'); a.push(f.dari); }
    if (f.sampai) { w.push('t.tanggal <= ?'); a.push(f.sampai); }
    if (f.kategori) { w.push('t.kategori_id = ?'); a.push(f.kategori); }
    if (f.dompet) { w.push('(t.dompet_id = ? OR t.tujuan_id = ?)'); a.push(f.dompet, f.dompet); }
    if (f.cari && f.cari.trim()) {
      const s = '%' + f.cari.trim().replace(/[\\%_]/g, '\\$&') + '%';
      w.push("(t.catatan LIKE ? ESCAPE '\\' OR k.nama LIKE ? ESCAPE '\\' OR d.nama LIKE ? ESCAPE '\\' OR u.nama LIKE ? ESCAPE '\\')");
      a.push(s, s, s, s);
    }
    return { w: w.length ? ' WHERE ' + w.join(' AND ') : '', a };
  }
  function riwayat(f, batas) {
    const s = saring(f);
    const baris = q(PILIH + s.w + ' ORDER BY t.tanggal DESC, t.id DESC LIMIT ' + (Number(batas) + 1), s.a);
    const lagi = baris.length > batas; if (lagi) baris.pop();
    const total = {};
    q("SELECT t.tanggal, SUM(CASE t.jenis WHEN 'keluar' THEN t.nominal ELSE 0 END) AS n FROM transaksi t LEFT JOIN kategori k ON k.id = t.kategori_id LEFT JOIN dompet d ON d.id = t.dompet_id LEFT JOIN dompet u ON u.id = t.tujuan_id"
      + s.w + (baris.length ? (s.w ? ' AND' : ' WHERE') + ' t.tanggal >= ?' : '') + ' GROUP BY t.tanggal', s.a.concat(baris.length ? [baris[baris.length - 1].tanggal] : []))
      .forEach((r) => { total[r.tanggal] = r.n; });
    return { baris, total, lagi };
  }

  const perKategori = (a, b) => q("SELECT k.id, k.nama, k.ikon, SUM(t.nominal) AS n FROM transaksi t JOIN kategori k ON k.id = t.kategori_id WHERE t.jenis = 'keluar' AND t.tanggal >= ? AND t.tanggal <= ? GROUP BY k.id ORDER BY n DESC, k.id", [a, b]);
  function daftarPeriode() {
    const tglM = mulaiPeriode(), awal = satu('SELECT MIN(tanggal) AS t FROM transaksi').t;
    const out = [L.periode(hariIni(), tglM)];
    while (awal && out[out.length - 1].mulai > awal && out.length < 36) out.push(L.periodeLalu(out[out.length - 1], tglM));
    return out;
  }
  // Periode berjalan dibandingkan dengan jumlah hari yang sama di periode lalu, supaya adil.
  function laporan(per) {
    const t = hariIni(), berjalan = per.akhir >= t;
    const lalu = L.periodeLalu(per, mulaiPeriode());
    const hariKe = L.selisih(per.mulai, berjalan ? t : per.akhir) + 1;
    let batas = lalu.akhir;
    if (berjalan) { const c = L.geser(lalu.mulai, hariKe - 1); if (c < batas) batas = c; }
    const kini_ = perKategori(per.mulai, per.akhir), dulu = perKategori(lalu.mulai, batas), peta = {};
    kini_.forEach((k) => { peta[k.id] = { ...k, lalu: 0 }; });
    dulu.forEach((k) => { peta[k.id] = { ...(peta[k.id] || { ...k, n: 0 }), lalu: k.n }; });
    const isi = Object.values(peta).sort((a, b) => b.n - a.n || b.lalu - a.lalu || a.id - b.id);
    const jml = (xs) => xs.reduce((a, k) => a + k.n, 0);
    return { isi, total: jml(kini_), totalLalu: jml(dulu), adaLalu: dulu.length > 0, berjalan, hariKe };
  }

  function ekspor() {
    const isi = {};
    Object.keys(KOLOM).forEach((t) => { isi[t] = q('SELECT ' + KOLOM[t].join(', ') + ' FROM ' + t + ' ORDER BY 1'); });
    return JSON.stringify({ aplikasi: 'jatah', versi: 1, dibuat: kini(), isi });
  }
  function bacaCadangan(s) {
    let d;
    try { d = JSON.parse(s); } catch (e) { throw new Error('Berkas ini bukan cadangan Jatah.'); }
    if (!d || d.aplikasi !== 'jatah' || !d.isi || Object.keys(KOLOM).some((t) => !Array.isArray(d.isi[t]))) throw new Error('Berkas ini bukan cadangan Jatah.');
    if (d.versi !== 1) throw new Error('Cadangan ini dibuat oleh versi aplikasi yang lebih baru.');
    return d;
  }
  function pulihkan(d) {
    const paket = [];
    Object.keys(KOLOM).forEach((t) => {
      paket.push(['DELETE FROM ' + t, []]);
      d.isi[t].forEach((r) => paket.push(['INSERT INTO ' + t + ' (' + KOLOM[t].join(', ') + ') VALUES (' + KOLOM[t].map(() => '?').join(', ') + ')', KOLOM[t].map((k) => (r[k] === undefined ? null : r[k]))]));
    });
    x(paket);
  }
  function csv() {
    const J = { keluar: 'Pengeluaran', masuk: 'Pemasukan', pindah: 'Transfer' };
    return L.csv([['Tanggal', 'Jenis', 'Nominal', 'Kategori', 'Dompet', 'Dompet tujuan', 'Catatan', 'Dibuat']]
      .concat(q(PILIH + ' ORDER BY t.tanggal, t.id').map((t) => [t.tanggal, J[t.jenis], t.nominal, t.kategori, t.dompet, t.tujuan, t.catatan, t.dibuat.replace('T', ' ')])));
  }

  const simpanKategori = (id, nama, ikon) => x([id ? ['UPDATE kategori SET nama = ?, ikon = ? WHERE id = ?', [nama, ikon, id]] : ['INSERT INTO kategori (nama, ikon) VALUES (?, ?)', [nama, ikon]]]);
  const simpanDompet = (id, nama, saldo) => x([id ? ['UPDATE dompet SET nama = ?, saldo_awal = ? WHERE id = ?', [nama, saldo, id]] : ['INSERT INTO dompet (nama, saldo_awal) VALUES (?, ?)', [nama, saldo]]]);
  const arsipkan = (tabel, id, ya) => x([['UPDATE ' + (tabel === 'dompet' ? 'dompet' : 'kategori') + ' SET arsip = ? WHERE id = ?', [ya ? 1 : 0, id]]]);
  const buang = (tabel, id) => x([['DELETE FROM ' + (tabel === 'dompet' ? 'dompet' : 'kategori') + ' WHERE id = ?', [id]]]);
  const banyak = () => satu('SELECT COUNT(*) AS n FROM transaksi').n;

  g.D = { siap, ambil, atur, kategori, dompet, nama, jumlah, nihil, caraHariIni, streak, catat, ubah, hapus, pulihkanBaris, transaksi, budget, aturBudget, mulaiPeriode, ringkas, terakhir, riwayat, daftarPeriode, laporan, ekspor, bacaCadangan, pulihkan, csv, simpanKategori, simpanDompet, arsipkan, buang, banyak, hariIni };
})(this);
