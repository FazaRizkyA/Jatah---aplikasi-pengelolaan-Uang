/* Aturan hitung dari PRD. Fungsi murni: tidak menyentuh layar maupun database. */
(function (g) {
  'use strict';
  const HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
  const BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  const dua = (n) => String(n).padStart(2, '0');

  // Tanggal selalu berupa teks 'YYYY-MM-DD'. Hitungan harinya lewat UTC supaya bebas dari zona waktu.
  const teks = (y, m, d) => y + '-' + dua(m + 1) + '-' + dua(d);
  const pecah = (t) => { const [y, m, d] = t.split('-').map(Number); return { y, m: m - 1, d }; };
  const nomor = (t) => { const p = pecah(t); return Math.round(Date.UTC(p.y, p.m, p.d) / 86400000); };
  const dariNomor = (n) => { const x = new Date(n * 86400000); return teks(x.getUTCFullYear(), x.getUTCMonth(), x.getUTCDate()); };
  const geser = (t, n) => dariNomor(nomor(t) + n);
  const selisih = (a, b) => nomor(b) - nomor(a);
  const lokal = (x) => teks(x.getFullYear(), x.getMonth(), x.getDate());

  const akhirBulan = (y, m) => new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  function mulaiDi(y, m, tgl) {
    const x = new Date(Date.UTC(y, m, 1));
    const yy = x.getUTCFullYear(), mm = x.getUTCMonth();
    return teks(yy, mm, Math.min(tgl, akhirBulan(yy, mm)));
  }
  // Periode yang memuat tanggal t. Bila tanggal mulai tidak ada di suatu bulan, dipakai hari terakhirnya.
  function periode(t, tgl) {
    const p = pecah(t);
    let k = 0;
    if (t < mulaiDi(p.y, p.m, tgl)) k = -1;
    return { mulai: mulaiDi(p.y, p.m + k, tgl), akhir: geser(mulaiDi(p.y, p.m + k + 1, tgl), -1) };
  }
  const periodeLalu = (per, tgl) => periode(geser(per.mulai, -1), tgl);

  const bulat500 = (n) => Math.floor(n / 500) * 500;
  /* budget: total periode; sebelum: terpakai sampai kemarin; hariIni: terpakai hari ini. */
  function jatah(budget, sebelum, hariIni, sisaHari) {
    const sisa = budget - sebelum;
    const harian = Math.max(0, bulat500(sisa / sisaHari));
    const aman = harian - hariIni;
    const besok = sisaHari > 1 ? Math.max(0, bulat500((sisa - hariIni) / (sisaHari - 1))) : null;
    return { sisa, sisaHari, harian, aman: Math.max(0, aman), lewat: Math.max(0, -aman), besok, habis: sisa <= 0 };
  }

  // hari: daftar tanggal tercatat, urut naik.
  function streak(hari, hariIni) {
    const ada = new Set(hari);
    let kini = 0, t = ada.has(hariIni) ? hariIni : geser(hariIni, -1);
    while (ada.has(t)) { kini++; t = geser(t, -1); }
    let terbaik = 0, run = 0, prev = null;
    hari.forEach((h) => { run = prev && selisih(prev, h) === 1 ? run + 1 : 1; terbaik = Math.max(terbaik, run); prev = h; });
    return { kini, terbaik, hariIniTercatat: ada.has(hariIni) };
  }
  const AMBANG = [0, 3, 7, 14, 30];
  const tahap = (n) => AMBANG.reduce((a, x, i) => (n >= x ? i : a), 0);

  const PECAHAN = [100000, 50000, 20000, 10000, 5000, 2000, 1000, 500];
  function lembar(n, maks) {
    const out = [];
    PECAHAN.forEach((p) => { while (n >= p && out.length < maks) { out.push(p); n -= p; } });
    return out;
  }
  const pecahanTerbesar = (n) => (n <= 0 ? 0 : PECAHAN.find((p) => p <= n) || 500);

  const ribuan = (n) => String(Math.abs(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const rp = (n) => (n < 0 ? '\u2212' : '') + 'Rp' + ribuan(n);
  const angka = (s) => Number(String(s).replace(/\D/g, '').slice(0, 12)) || 0;
  const tgl = (t, denganTahun) => { const p = pecah(t); return p.d + ' ' + BULAN[p.m] + (denganTahun ? ' ' + p.y : ''); };
  const hariTgl = (t) => HARI[new Date(nomor(t) * 86400000).getUTCDay()] + ', ' + tgl(t);
  function relatif(t, hariIni) {
    const d = selisih(t, hariIni);
    if (d === 0) return 'hari ini';
    if (d === 1) return 'kemarin';
    if (d > 1 && d < 7) return HARI[new Date(nomor(t) * 86400000).getUTCDay()];
    return tgl(t, pecah(t).y !== pecah(hariIni).y);
  }

  // CSV untuk Excel: pemisah titik koma sesuai pengaturan Indonesia, diawali BOM supaya huruf terbaca benar.
  const sel = (v) => { const s = v == null ? '' : String(v); return /[;"\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
  const csv = (baris) => '\ufeff' + baris.map((b) => b.map(sel).join(';')).join('\r\n') + '\r\n';

  const L = { HARI, BULAN, AMBANG, PECAHAN, pecah, geser, selisih, lokal, periode, periodeLalu, jatah, streak, tahap, lembar, pecahanTerbesar, ribuan, rp, angka, tgl, hariTgl, relatif, csv };
  if (typeof module !== 'undefined') module.exports = L; else g.L = L;
})(this);
