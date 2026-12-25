(function (g) {
  'use strict';
  const { L, D, G } = g, N = () => g.Native;
  const $ = (s) => document.querySelector(s), $$ = (s) => Array.from(document.querySelectorAll(s));
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');
  const rp = L.rp;

  // Warna mengikuti pecahan rupiah: [layar, kertas, garis, angka]
  const UANG = {
    100000: ['#A8326B', '#F7CFE0', '#D585A8', '#6E1742'], 50000: ['#1E5FAE', '#C9DEF7', '#7FA8D9', '#123F78'],
    20000: ['#17704F', '#BFE6D0', '#4E9C79', '#0B4630'], 10000: ['#6B3FA0', '#DCCBF3', '#9A78CC', '#43207A'],
    5000: ['#8A5A1F', '#F0DCBD', '#C49A62', '#5C3A0E'], 2000: ['#56616E', '#D9DFE7', '#97A3B2', '#2E3846'],
    1000: ['#5F6B12', '#E3E9B5', '#A3AE52', '#3D450A'], 500: ['#56616E', '#E6EAF0', '#97A3B2', '#2E3846'], 0: ['#1A2130', '', '', '']
  };
  const TAHAP = [['Telur', 'mulai'], ['Menetas', '3 hari'], ['Anak ayam', '7 hari'], ['Ayam muda', '14 hari'], ['Celengan', '30 hari']];
  let gelap = false;
  const diam = () => g.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const getar = () => { if (N().getar) N().getar(); };

  /* ---------- Suasana: seluruh warna mengikuti pecahan yang masih aman ---------- */
  const TETANGGA = { 100000: 10000, 50000: 20000, 20000: 50000, 10000: 100000, 5000: 100000, 2000: 50000, 1000: 20000, 500: 50000 };
  const pecah3 = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const campur = (a, b, t) => { const x = pecah3(a), y = pecah3(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
  let dasar = '#E4F3EA', nada = 20000;
  // n: sisa jatah. Nol berarti jatah lewat, jadi suasananya abu-abu tenang, bukan merah.
  function suasana(n) {
    nada = n; const p = L.pecahanTerbesar(n), u = p ? UANG[p] : ['#2B3446', '#D5DAE2', '#A9B3C1', '#1A2130'], t = p ? UANG[TETANGGA[p]] : ['#56616E', '#D9DFE7', '#C2B9C9', '#2E3846'];
    const v = gelap
      ? { dasar: campur(u[0], '#0D1119', 0.8), c1: campur(u[0], '#0D1119', 0.32), c2: campur(t[0], '#0D1119', 0.45), utama: u[1], teks: u[3] }
      : { dasar: campur(u[1], '#FFFFFF', 0.42), c1: campur(u[2], '#FFFFFF', 0.18), c2: campur(t[2], '#FFFFFF', 0.3), utama: u[0], teks: '#FFFFFF' };
    dasar = v.dasar;
    const st = document.documentElement.style, set = { '--dasar': v.dasar, '--cahaya1': v.c1, '--cahaya2': v.c2, '--kuat': u[0], '--tua': u[3], '--utama': v.utama, '--utama-t': v.teks, '--bayang': pecah3(u[3]).join(', ') };
    Object.keys(set).forEach((k) => st.setProperty(k, set[k]));
  }

  /* ---------- Navigasi ---------- */
  let tumpuk = [{ n: 'beranda' }], S = {}, arah = 'tab', amanTampil = null, idBaru = [];
  const kini = () => tumpuk[tumpuk.length - 1];
  function buka(n, a) { arah = n === 'tambah' ? 'mekar' : 'maju'; if ($('.isi')) kini().gulir = $('.isi').scrollTop; tumpuk.push({ n, a }); gambar(true); }
  function akar(n) { arah = 'tab'; tumpuk = n === 'beranda' ? [{ n }] : [{ n: 'beranda' }, { n }]; gambar(true); }
  function kembali() {
    if ($('#lembar').innerHTML) { tutup({ a: 'tutup' }); return true; }
    if (tumpuk.length > 1) { arah = 'mundur'; tumpuk.pop(); gambar(true); return true; }
    return false;
  }
  function bilah(atas, bawah) {
    const terang = (h) => { const v = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)); return v[0] * 0.3 + v[1] * 0.59 + v[2] * 0.11 > 150; };
    N().bilah(atas, bawah, terang(atas), terang(bawah));
  }

  function gambar(baru) {
    const k = kini(), app = $('#app'), gulir = $('.isi') ? $('.isi').scrollTop : 0;
    if (baru) S = k.S = k.S || {};
    document.body.classList.remove('ketik');
    const r = LAYAR[k.n](k.a);
    if (r.aman !== undefined) suasana(r.aman);
    app.className = (r.nav ? 'bernav ' : '') + (baru ? 'segar ' : '');
    app.innerHTML = r.html;
    if (baru) { void app.offsetWidth; app.classList.add(arah); }
    muat();
    bilah(r.atas || dasar, dasar);
    if (r.sesudah) r.sesudah();
    document.body.classList.toggle('tanpaNav', !r.nav);
    if (baru && !r.nav) hilang();
    if (baru) { const h = $('#app h1'); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); } if (k.gulir && $('.isi')) $('.isi').scrollTop = k.gulir; } else if ($('.isi')) $('.isi').scrollTop = gulir;
  }
  // Angka besar mengecil sendiri kalau tidak muat (HP kecil atau huruf sistem besar).
  function muat() {
    $$('.besar').forEach((e) => {
      e.style.fontSize = '';
      const p = getComputedStyle(e.parentElement), ada = e.parentElement.clientWidth - parseFloat(p.paddingLeft) - parseFloat(p.paddingRight);
      const r = document.createRange(); r.selectNodeContents(e);
      let px = parseFloat(getComputedStyle(e).fontSize);
      for (let i = 0; i < 4; i++) { // Diulang karena sistem bisa memperbesar lagi ukuran yang kita tulis.
        const w = r.getBoundingClientRect().width; if (w <= ada) break;
        px = Math.floor(px * ada / w * 0.98); e.style.fontSize = px + 'px';
      }
    });
  }
  function nav(aktif) {
    const t = (n, teks, i) => '<button data-a="akar" data-v="' + n + '"' + (aktif === n ? ' aria-current="page"' : '') + '>' + G.ikon(i) + teks + '</button>';
    return '<nav class="kaca buram" aria-label="Navigasi utama">' + t('beranda', 'Beranda', 'home') + t('riwayat', 'Riwayat', 'list')
      + '<button class="plus tekan" data-a="buka" data-v="tambah" aria-label="Catat pengeluaran">' + G.ikon('plus', 28, 2.75) + '</button>'
      + t('laporan', 'Laporan', 'bar') + t('pengaturan', 'Pengaturan', 'set') + '</nav>';
  }
  const kepala = (t, balik) => '<header>' + (balik ? '<button class="ikon" data-a="kembali" aria-label="Kembali">' + G.ikon('back') + '</button>' : '') + '<h1>' + t + '</h1></header>';

  /* ---------- Kabar dan lembar ---------- */
  let jam = 0, batal = null;
  const hilang = () => { clearTimeout(jam); $('#kabar').innerHTML = ''; batal = null; };
  function kabar(teks, urungkan) {
    clearTimeout(jam); batal = urungkan || null;
    $('#kabar').innerHTML = '<div><span>' + esc(teks) + '</span>' + (batal ? '<button data-a="batal">Batalkan</button>' : '') + '</div>';
    jam = setTimeout(hilang, 5000);
  }
  const lembar = (judul, isi) => { hilang(); clearTimeout(jamLembar); $('#lembar').className = ''; $('#lembar').innerHTML = '<button class="tirai" data-a="tutup" aria-label="Tutup" tabindex="-1"></button><section class="kertas kaca buram" role="dialog" aria-modal="true" aria-label="' + esc(judul) + '"><div class="judul"><h1 tabindex="-1">' + esc(judul) + '</h1><button class="ikon" data-a="tutup" aria-label="Tutup">' + G.ikon('x') + '</button></div>' + isi + '</section>'; $('#lembar h1').focus(); };
  let jamLembar = 0;
  const tutup = (e) => {
    const l = $('#lembar'); clearTimeout(jamLembar);
    if (e && e.a === 'tutup' && !diam()) { l.className = 'tutup'; jamLembar = setTimeout(() => { l.innerHTML = ''; l.className = ''; }, 200); } else { l.innerHTML = ''; l.className = ''; }
  };
  function coba(f) { try { return f(); } catch (e) { kabar(e.message); return undefined; } }

  /* ---------- Potongan ---------- */
  const barisTrx = (t, hariIni) => {
    const nama = t.catatan || (t.jenis === 'pindah' ? 'Transfer' : t.jenis === 'masuk' ? 'Pemasukan' : t.kategori);
    const info = (t.catatan ? [t.jenis === 'pindah' ? 'Transfer' : t.jenis === 'masuk' ? 'Pemasukan' : t.kategori] : []).concat([t.jenis === 'pindah' ? t.dompet + ' ke ' + t.tujuan : t.dompet]).concat(hariIni ? [L.relatif(t.tanggal, hariIni)] : []);
    return '<button class="baris' + (idBaru.includes(t.id) ? ' baru' : '') + '" data-a="buka" data-v="ubah" data-id="' + t.id + '"><span><b>' + esc(nama) + '</b><small>' + esc(info.join(', ')) + '</small></span><span class="n' + (t.jenis === 'pindah' ? ' pudar' : t.jenis === 'masuk' ? ' masuk' : '') + '">' + (t.jenis === 'masuk' ? '+' : '') + rp(t.nominal) + '</span></button>';
  };
  // Uang kertas menyembul dari kantong kaca. kelas 'datang' menyembul masuk, 'pergi' terbang keluar.
  const SUSUN = { 1: [[13, 4, -2, 74]], 2: [[0, 8, -4, 57], [42, 4, 3.5, 57]], 3: [[0, 10, -5, 47], [26, 2, -1, 47], [53, 8, 4.5, 47]], 4: [[0, 12, -6, 43], [19, 4, -2.5, 43], [38, 3, 1.5, 43], [57, 11, 5, 43]] };
  function lembaran(n, tk, kelas, lama) {
    const l = L.lembar(n, 4), sisa = (lama || []).slice();
    return '<div class="uang ' + kelas + (l.length > 3 ? ' rapat empat' : l.length > 2 ? ' rapat' : '') + '"' + (kelas === 'pergi' ? ' aria-hidden="true"' : ' role="img" aria-label="Setara lembar ' + l.map(L.ribuan).join(', ') + '"') + '>' + l.map((p, i) => {
      const u = UANG[p], s = SUSUN[l.length][i], ada = sisa.indexOf(p); if (ada >= 0) sisa.splice(ada, 1);
      return '<div style="--i:' + i + ';--x:' + s[0] + '%;--y:' + s[1] + 'px;--r:' + s[2] + 'deg;--l:' + s[3] + '%"><div class="lbr' + (lama && ada < 0 ? ' baru' : '') + '" style="background:var(--serat) ' + i * 40 + 'px 0 / 180px,' + u[1] + ';color:' + u[3] + '"><div style="border-color:' + u[2] + '"><i style="color:' + u[2] + '"></i><b>' + L.ribuan(p) + '</b>' + G.tokoh(tk, l.length < 3 ? 60 : l.length < 4 ? 44 : 34, [u[2], u[0]]) + '</div></div></div>';
    }).join('') + '</div>';
  }
  // Angka berjalan dari nilai lama ke nilai baru; teks akhirnya sudah benar sejak awal untuk pembaca layar.
  function jalankan(e, dari, ke) {
    if (!e || dari === ke || diam()) return;
    const t0 = performance.now(), akhir = rp(ke); e.setAttribute('aria-label', akhir);
    (function langkah(t) {
      if (!e.isConnected) return;
      const k = Math.min(1, Math.max(0, (t - t0) / 620)), m = 1 - Math.pow(1 - k, 3);
      e.textContent = k < 1 ? rp(Math.round((dari + (ke - dari) * m) / 500) * 500) : akhir;
      if (k < 1) requestAnimationFrame(langkah);
    })(t0);
  }
  function konfeti() {
    if (diam()) return;
    const d = document.createElement('div'); d.className = 'konfeti'; const w = Object.values(UANG).map((u) => u[2]).filter(Boolean), a = (x, y) => x + Math.random() * (y - x);
    d.innerHTML = Array.from({ length: 34 }, (_, i) => '<i style="--x:' + a(0, 98).toFixed(1) + '%;--w:' + w[i % w.length] + ';--d:' + a(1500, 2700).toFixed(0) + 'ms;--t:' + a(0, 420).toFixed(0) + 'ms;--g:' + a(-70, 70).toFixed(0) + 'px;--p:' + a(-420, 420).toFixed(0) + 'deg"></i>').join('');
    document.body.appendChild(d); setTimeout(() => d.remove(), 3300);
  }
  const pilihan = (xs, v) => xs.map((x) => '<option value="' + esc(x[0]) + '"' + (String(x[0]) === String(v) ? ' selected' : '') + '>' + esc(x[1]) + '</option>').join('');
  const isian = (l, isi) => '<label class="isian">' + l + isi + '</label>';
  const pilih = (l, id, xs, v) => isian(l, '<select id="' + id + '">' + pilihan(xs, v) + '</select>');
  const besarkan = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  const isianTgl = (l, v) => isian(l, '<span class="tgl"><span id="tglTeks">' + besarkan(L.relatif(v, D.hariIni())) + '</span>' + G.ikon('kalender', 20) + '<input type="date" id="tanggal" aria-label="' + l + '" value="' + v + '" max="' + D.hariIni() + '"></span>');
  const isianUang = (l, id, v, besar) => isian(l, '<input id="' + id + '" class="uang-input' + (besar ? ' uangbesar' : '') + '" inputmode="numeric" autocomplete="off" value="' + (v ? rp(v) : '') + '" placeholder="Rp0">');
  const dompetAktif = (...ikut) => D.nama('dompet').filter((d) => !d.arsip || ikut.includes(d.id)).map((d) => [d.id, d.nama]);

  /* ---------- Layar ---------- */
  const LAYAR = {
    mulai() {
            return { aman: 10000, html: '<div class="isi"><div style="min-height:100%;display:flex;flex-direction:column"><div style="display:flex;align-items:flex-end;justify-content:space-between;gap:12px;padding:26px 24px 6px"><h1 style="font-size:34px;font-weight:800;line-height:1.08;letter-spacing:-.02em;color:' + (gelap ? '#FFFFFF' : 'var(--tua)') + '">Atur sekali, lalu tinggal catat</h1>' + G.tokoh(0, 104) + '</div><div class="form" style="flex:1;min-height:0">'
        + formBudget(0, 25, 0)
        + '<div class="dua">' + isian('Dompet pertama', '<input id="dnama" value="Tunai" maxlength="30">') + isianUang('Saldo sekarang', 'dsaldo', 0) + '</div>'
        + '<div class="ruang"></div><div><button class="tombol tekan" data-a="selesaiMulai">Mulai mencatat</button><button class="tombol polos" data-a="lewatiMulai">Lewati, isi nanti</button></div></div></div></div>', sesudah: hitungBudget };
    },
    beranda() {
      const r = D.ringkas(), s = D.streak(), tk = L.tahap(s.terbaik), t = D.terakhir(5), cara = D.caraHariIni(), j = r.j;
      const aman = j ? j.aman : 20000, lama = amanTampil && amanTampil.hari === r.hariIni ? amanTampil.n : null, ubah = j && lama !== null && lama !== aman;
      let h = '<div class="isi"><div class="pucuk"><p>' + L.hariTgl(r.hariIni) + '</p><button class="runtun kaca tekan" data-a="buka" data-v="karakter" aria-label="Karakter, ' + s.kini + ' hari tanpa putus">' + G.tokoh(tk, 34) + s.kini + ' hari</button></div>';
      if (!j) {
        h += '<div class="kantong rata"><section class="muka kaca"><h1>Terpakai hari ini</h1><p class="besar">' + rp(r.kini) + '</p><button class="tombol garis kecil tekan" style="margin:10px 0 12px" data-a="buka" data-v="budget">Isi budget untuk melihat jatah</button></section></div>';
      } else {
        const judul = j.lewat > 0 ? (j.harian === 0 ? 'Budget periode ini sudah habis' : 'Lewat ' + rp(j.lewat) + ' dari jatah hari ini') : j.harian === 0 ? 'Budget periode ini sudah habis' : 'Aman dibelanjakan hari ini';
        h += '<div class="kantong">' + (ubah && lama > aman && lama >= 500 ? lembaran(lama, tk, 'pergi') : '')
          + (aman >= 500 ? lembaran(aman, tk, 'datang', ubah ? L.lembar(lama, 4) : null) : '<div class="slip kertas-a kotak">' + (j.besok == null ? 'Periode baru mulai besok' : j.besok > 0 ? 'Jatah besok jadi ' + rp(j.besok) : 'Budget baru mulai ' + L.tgl(L.geser(r.per.akhir, 1))) + '</div>')
          + '<section class="muka kaca buram"><h1>' + judul + '</h1><p class="besar" id="aman">' + rp(aman) + '</p><button class="rinci" data-a="rincian">' + (r.kini ? 'Jatah ' + rp(j.harian) + ', terpakai ' + rp(r.kini) : 'Jatah penuh, belum ada yang terpakai') + G.ikon('next', 18) + '</button></section></div>';
        const persen = Math.min(100, Math.round(r.total / r.budget * 100));
        h += '<section class="periode kaca"><p><span><b>' + rp(r.total) + '</b> dari ' + rp(r.budget) + '</span><span>' + (r.sisaHari === 1 ? 'hari terakhir' : r.sisaHari + ' hari lagi') + '</span></p><div class="bar" role="img" aria-label="' + persen + ' persen budget periode ini terpakai"><i style="width:' + persen + '%"></i></div></section>';
      }
      h += '<section class="blok">';
      if (perluCadangan()) h += '<div class="catatan kaca" style="margin-bottom:12px">Sudah sebulan datamu belum dicadangkan. Kalau HP hilang, catatannya ikut hilang.<button class="tombol garis kecil" style="margin-top:10px" data-a="cadangkan">Cadangkan sekarang</button></div>';
      if (cara !== 'transaksi') h += '<p style="margin:4px 0 10px">' + (cara === 'nihil' ? 'Hari ini tercatat tanpa belanja.' : 'Belum ada catatan hari ini.') + '</p><button class="tombol garis kecil tekan" aria-pressed="' + (cara === 'nihil') + '" data-a="nihil">' + (cara === 'nihil' ? 'Tercatat: tidak belanja' : 'Tidak belanja hari ini') + '</button>';
      h += t.length ? '<div class="struk kertas-a"><div class="judul"><h2>Transaksi terakhir</h2><button class="tautan" data-a="akar" data-v="riwayat">Lihat semua</button></div>' + t.map((x) => barisTrx(x, r.hariIni)).join('') + '</div>' : '<p class="kosong">Tekan tombol + untuk mencatat belanja pertamamu.</p>';
      return { nav: 1, aman, html: h + '</section></div>' + nav('beranda'), sesudah() {
        idBaru = []; if (!j) return;
        if (ubah) { jalankan($('#aman'), lama, aman); const p = $('.uang.pergi'); if (p) setTimeout(() => p.remove(), 1000); }
        amanTampil = { hari: r.hariIni, n: aman };
      } };
    },
    tambah() {
      const ds = dompetAktif(), kat = D.nama('kategori').filter((k) => !k.arsip);
      if (!S.jenis) {
        const akhir = Number(D.ambil('dompet_terakhir', 0)), ada = ds.some((d) => d[0] === akhir);
        Object.assign(S, { jenis: 'keluar', a: '', kat: 0, dari: ada ? akhir : ds[0][0], ke: 0, tanggal: D.hariIni(), catatan: '', biaya: 0 });
        S.ke = (ds.find((d) => d[0] !== S.dari) || [0])[0];
      }
      const J = [['keluar', 'Pengeluaran'], ['masuk', 'Pemasukan'], ['pindah', 'Transfer']];
      let p = '';
      if (S.jenis === 'keluar') p += '<div class="tiga" role="group" aria-label="Kategori">' + kat.map((k) => '<button class="kat tekan" aria-pressed="' + (S.kat === k.id) + '" data-a="kat" data-id="' + k.id + '">' + G.ikon(k.ikon, 22) + esc(k.nama) + '</button>').join('') + '</div>';
      if (S.jenis === 'pindah') p += ds.length < 2 ? '<p class="catatan kaca">Transfer butuh dua dompet. Tambah dompet lain dulu di Pengaturan.</p>' : '<div class="dua">' + pilih('Dari', 'dari', ds, S.dari) + pilih('Ke', 'ke', ds, S.ke) + '</div>' + isianUang('Biaya admin (opsional)', 'biaya', S.biaya);
      p += S.jenis === 'pindah' ? isianTgl('Tanggal', S.tanggal) : '<div class="dua">' + pilih(S.jenis === 'masuk' ? 'Masuk ke' : 'Dompet', 'dari', ds, S.dari) + isianTgl('Tanggal', S.tanggal) + '</div>';
      p += isian('Catatan (opsional)', '<input id="catatan" maxlength="80" autocomplete="off" value="' + esc(S.catatan) + '">');
      return { aman: nadaTambah(), html: '<div class="kepalaTambah"><button class="ikon" data-a="kembali" aria-label="Tutup">' + G.ikon('x') + '</button><div class="jenis kaca" role="group" aria-label="Jenis catatan">' + J.map((x) => '<button aria-pressed="' + (S.jenis === x[0]) + '" data-a="jenis" data-v="' + x[0] + '">' + x[1] + '</button>').join('') + '</div></div><div class="kantong ' + (tinggi() ? 'pendek' : 'rata') + '"><div id="sisaUang"></div><section class="muka kaca buram"><h1 class="besar" style="--uk:' + (tinggi() ? 54 : 44) + 'px" id="angka"></h1><p id="pesan" aria-live="polite"></p></section></div><div class="isi"><div class="pilih">' + p + '</div></div>'
        + '<div class="papan kaca"><div class="tiga" role="group" aria-label="Papan angka">' + ['1', '2', '3', '4', '5', '6', '7', '8', '9', '000', '0'].map((k) => '<button data-a="tombol" data-v="' + k + '">' + k + '</button>').join('') + '<button class="hps" data-a="tombol" data-v="h" aria-label="Hapus satu angka">' + G.ikon('hapusAngka', 26) + '</button></div><button class="tombol tekan" id="simpan" data-a="simpan"></button></div>', sesudah: segarTambah };
    },
    ubah(id) {
      const t = D.transaksi(id); if (!t) return LAYAR.riwayat();
      if (!S.t) S.t = { ...t };
      const ds = dompetAktif(t.dompet_id, t.tujuan_id), kat = D.nama('kategori').filter((k) => !k.arsip || k.id === t.kategori_id).map((k) => [k.id, k.nama]);
      const nama = { keluar: 'pengeluaran', masuk: 'pemasukan', pindah: 'transfer' }[t.jenis];
      return { html: kepala('Ubah ' + nama, 1) + '<div class="isi"><div class="form">' + isianUang('Nominal', 'nominal', t.nominal, 1) + isian('Catatan', '<input id="catatan" maxlength="80" autocomplete="off" value="' + esc(t.catatan) + '">')
        + (t.jenis === 'keluar' ? pilih('Kategori', 'kategori', kat, t.kategori_id) : '')
        + '<div class="dua">' + pilih(t.jenis === 'pindah' ? 'Dari' : 'Dompet', 'dari', ds, t.dompet_id) + (t.jenis === 'pindah' ? pilih('Ke', 'ke', ds, t.tujuan_id) : isianTgl('Tanggal', t.tanggal)) + '</div>' + (t.jenis === 'pindah' ? isianTgl('Tanggal', t.tanggal) : '')
        + '<p class="galat" id="galat" role="alert"></p><div class="ruang"></div><div><button class="tombol tekan" data-a="simpanUbah">Simpan perubahan</button><button class="tombol hapus" data-a="hapusTrx" data-id="' + id + '">Hapus ' + nama + '</button></div></div></div>' };
    },
    riwayat() {
      if (!S.f) S.f = { p: 'ini', kategori: '', dompet: '', cari: '', batas: 100 };
      const sel = (id, l, xs, v) => '<select id="' + id + '" aria-label="' + l + '">' + pilihan(xs, v) + '</select>';
      return { nav: 1, html: kepala('Riwayat') + '<div class="saring"><div class="cari">' + G.ikon('search', 22) + '<input id="cari" type="search" aria-label="Cari transaksi" placeholder="Cari transaksi" autocomplete="off" value="' + esc(S.f.cari) + '"></div><div class="tiga">'
        + sel('fp', 'Tanggal', [['ini', 'Periode ini'], ['hari', 'Hari ini'], ['lalu', 'Periode lalu'], ['', 'Semua']], S.f.p)
        + sel('fk', 'Kategori', [['', 'Kategori']].concat(D.nama('kategori').map((k) => [k.id, k.nama])), S.f.kategori)
        + sel('fd', 'Dompet', [['', 'Dompet']].concat(D.nama('dompet').map((d) => [d.id, d.nama])), S.f.dompet) + '</div></div><div class="isi"><div class="blok" id="daftar" style="padding-top:0"></div></div>' + nav('riwayat'), sesudah: isiRiwayat };
    },
    laporan() {
      const ps = D.daftarPeriode(); if (S.i == null) S.i = 0;
      const per = ps[S.i], r = D.laporan(per), maks = Math.max(1, ...r.isi.map((k) => Math.max(k.n, k.lalu))), beda = r.total - r.totalLalu;
      const thn = (p) => L.tgl(p.mulai) + ' sampai ' + L.tgl(p.akhir, L.pecah(p.akhir).y !== L.pecah(D.hariIni()).y);
      const acuan = r.berjalan ? r.hariKe + ' hari pertama periode lalu' : 'periode sebelumnya';
      return { nav: 1, html: kepala('Laporan') + '<div class="saring"><select id="per" aria-label="Periode laporan">' + ps.map((p, i) => '<option value="' + i + '"' + (i === S.i ? ' selected' : '') + '>' + thn(p) + '</option>').join('') + '</select></div><div class="isi"><div class="blok" style="padding-top:4px"><div class="kaca" style="padding:14px 20px 16px"><p class="besar" style="--uk:44px">' + rp(r.total) + '</p><p style="margin-top:6px;text-wrap:balance">' + (!r.adaLalu ? 'Belum ada data ' + (r.berjalan ? 'periode lalu' : 'periode sebelumnya') + ' untuk dibandingkan.' : beda === 0 ? 'Sama dengan ' + acuan + '.' : rp(Math.abs(beda)) + (beda < 0 ? ' lebih sedikit dari ' : ' lebih banyak dari ') + acuan + '.') + '</p></div>'
        + (r.isi.length ? '<div class="struk kertas-a"><div class="judul"><h2>Per kategori</h2>' + (r.adaLalu ? '<span class="legenda"><i></i>periode lalu</span>' : '') + '</div><ul>' + r.isi.map((k) => { const d = k.n - k.lalu; return '<li class="lap">' + G.ikon(k.ikon) + '<div><div class="atas"><span>' + esc(k.nama) + '</span><span>' + rp(k.n) + '</span></div><div class="batang" aria-hidden="true"><i style="width:' + (k.n / maks * 100) + '%"></i>' + (r.adaLalu ? '<u style="left:max(0px, calc(' + (k.lalu / maks * 100) + '% - 3px))"></u>' : '') + '</div>' + (r.adaLalu ? '<small>' + (d === 0 ? 'sama' : (d > 0 ? 'naik ' : 'turun ') + rp(Math.abs(d))) + '</small>' : '') + '</div></li>'; }).join('') + '</ul></div>' : '<p class="kosong">Belum ada pengeluaran di periode ini.</p>') + '</div></div>' + nav('laporan') };
    },
    karakter() {
      const s = D.streak(), i = L.tahap(s.terbaik), sisa = i < 4 ? L.AMBANG[i + 1] - s.kini : 0;
      const w = gelap ? ['#F2C94C', '#2F5D86', '#2C6B54', '#1F5140'] : ['#FFD764', '#8FBCE6', '#7CC4A0', '#4E9C79'];
      return { atas: gelap ? '#1C3452' : '#BFDDF6', html: '<div class="isi"><section class="panggung"><button class="ikon" data-a="kembali" aria-label="Kembali">' + G.ikon('back') + '</button><svg aria-hidden="true" viewBox="0 0 412 320" preserveAspectRatio="xMidYMax slice"><g style="--i:0"><circle cx="318" cy="84" r="38" fill="' + w[0] + '"/></g><g style="--i:1"><path d="M0 190C60 130 120 150 170 186S290 130 412 176V330H0z" fill="' + w[1] + '"/></g><g style="--i:2"><path d="M0 236C90 190 160 240 230 222S350 196 412 226V330H0z" fill="' + w[2] + '"/></g><g style="--i:3"><path d="M0 272C80 250 200 262 270 268S370 262 412 254V330H0z" fill="' + w[3] + '"/></g></svg><button class="tokoh" data-a="sapa" aria-label="Sapa ' + TAHAP[i][0].toLowerCase() + '">' + G.tokoh(i, 176) + '</button></section><div class="lapor kaca buram"><h1>' + (s.kini ? s.kini + ' hari tanpa putus' : 'Mulai catat hari ini') + '</h1><p>' + (i < 4 ? 'Catat ' + sisa + ' hari ' + (s.kini ? 'lagi' : 'berturut-turut') + (i ? ' untuk jadi ' + TAHAP[i + 1][0].toLowerCase() : ' sampai telurnya menetas') + '.' : 'Ayammu sudah jadi celengan. Rekor terbaikmu ' + s.terbaik + ' hari.') + '</p></div><div class="blok"><h2 style="margin:8px 0 12px">Tahap pertumbuhan</h2><ol class="tahap">'
        + TAHAP.map((t, k) => '<li class="' + (k > i ? 'kunci' : k === i ? 'kini' : '') + '"' + (k === i ? ' aria-current="step"' : '') + '><span class="petak">' + G.tokoh(k, 46, k > i ? ['#8492A5', '#8492A5'] : null) + '</span><b>' + t[0] + '</b>' + t[1] + '</li>').join('')
        + '</ol><p style="line-height:1.5">Ayammu tumbuh karena kamu rajin mencatat, bukan karena belanja sedikit. Kalau terlewat sehari, hitungan mulai lagi, tapi tahapnya tidak turun.</p></div></div>' };
    },
    pengaturan() {
      const b = D.budget(), ds = D.dompet(true), p = JSON.parse(N().pengingat()), cad = D.ambil('cadangan_terakhir', ''), tema = D.ambil('tema', 'ikut');
      const set = (l, v, a, x) => '<button class="set" data-a="' + a + '"' + (x || '') + '><span>' + l + '</span><span>' + v + G.ikon('next', 18) + '</span></button>';
      const saklar = (l, on, a) => '<button class="set" role="switch" aria-checked="' + !!on + '" data-a="' + a + '"><span>' + l + '</span><span class="sakelar"><i></i></span></button>';
      const grup = (t, xs) => '<section class="grup"><h2>' + t + '</h2><div class="kaca">' + xs.join('') + '</div></section>';
      const T = [['ikut', 'Ikuti HP'], ['terang', 'Terang'], ['gelap', 'Gelap']];
      return { nav: 1, html: kepala('Pengaturan') + '<div class="isi" style="padding-top:8px">'
        + grup('Budget', [set('Budget per periode', b.budget ? rp(b.budget) : 'Belum diisi', 'buka', ' data-v="budget"'), set('Periode mulai', 'Tanggal ' + D.mulaiPeriode(), 'buka', ' data-v="budget"')])
        + grup('Dompet', ds.map((d) => set(esc(d.nama), d.arsip ? 'Diarsipkan' : rp(d.saldo), 'buka', ' data-v="dompet" data-id="' + d.id + '"').replace('class="set"', 'class="set' + (d.arsip ? ' pudar' : '') + '"')).concat([set('Tambah dompet', '', 'buka', ' data-v="dompet"')]))
        + grup('Kategori', [set('Atur kategori', D.nama('kategori').filter((k) => !k.arsip).length + ' aktif', 'buka', ' data-v="kategori"')])
        + grup('Kebiasaan dan tampilan', [saklar('Ingatkan kalau belum mencatat', p.aktif, 'ingat')].concat(p.aktif ? ['<label class="set"><span>Jam pengingat</span><span class="v">' + p.jam.replace(':', '.') + G.ikon('next', 18) + '</span><input type="time" id="jam" aria-label="Jam pengingat" value="' + p.jam + '"></label>'] : []).concat([saklar('Kunci dengan PIN atau sidik jari HP', N().terkunci(), 'kunci'), '<label class="set"><span>Tema</span><span class="v">' + T.find((x) => x[0] === tema)[1] + G.ikon('next', 18) + '</span><select id="tema" aria-label="Tema">' + pilihan(T, tema) + '</select></label>']))
        + grup('Data', [set('Cadangkan data', cad ? L.tgl(cad, true) : 'Belum pernah', 'cadangkan'), set('Pulihkan cadangan', '', 'pulihkan'), set('Ekspor CSV untuk Excel', '', 'csv')])
        + '<p class="bantu" style="padding:0 20px 24px">Semua data hanya tersimpan di HP ini. Aplikasi tidak punya izin internet. Versi ' + esc(N().versi()) + '.</p></div>' + nav('pengaturan') };
    },
    budget() {
      const b = D.budget();
      return { html: kepala('Budget', 1) + '<div class="isi"><div class="form">' + formBudget(b.budget || 0, D.mulaiPeriode(), b.awal || 0) + '<div class="ruang"></div><button class="tombol tekan" data-a="simpanBudget">Simpan budget</button></div></div>', sesudah: hitungBudget };
    },
    dompet(id) {
      const d = id ? D.dompet(true).find((x) => x.id === Number(id)) : { nama: '', saldo_awal: 0, saldo: 0 };
      const aktif = D.dompet().length;
      return { html: kepala(id ? 'Ubah dompet' : 'Tambah dompet', 1) + '<div class="isi"><div class="form">' + isian('Nama', '<input id="dnama" maxlength="30" autocomplete="off" placeholder="Misalnya GoPay" value="' + esc(d.nama) + '">') + isianUang('Saldo sekarang', 'dsaldo', Math.max(0, d.saldo)) + (id ? '<p class="bantu">Kalau saldonya tidak cocok dengan aslinya, isi angka yang benar di sini. Riwayat transaksi tidak berubah.</p>' : '')
        + '<p class="galat" id="galat" role="alert"></p><div class="ruang"></div><div><button class="tombol tekan" data-a="simpanDompet" data-id="' + (id || '') + '">Simpan dompet</button>' + (id ? (d.arsip ? '<button class="tombol polos" data-a="arsip" data-v="dompet" data-ya="0" data-id="' + id + '">Aktifkan lagi</button>' : aktif > 1 ? (d.dipakai ? '<button class="tombol polos" data-a="arsip" data-v="dompet" data-ya="1" data-id="' + id + '">Arsipkan dompet</button>' : '<button class="tombol hapus" data-a="buang" data-v="dompet" data-id="' + id + '">Hapus dompet</button>') : '') : '') + '</div></div></div>' };
    },
    kategori() {
      return { html: kepala('Kategori', 1) + '<div class="isi" style="padding-top:8px"><section class="grup"><div class="kaca">' + D.kategori(true).map((k) => '<button class="set' + (k.arsip ? ' pudar' : '') + '" data-a="buka" data-v="ubahKategori" data-id="' + k.id + '"><span style="display:flex;align-items:center;gap:12px">' + G.ikon(k.ikon) + esc(k.nama) + '</span><span>' + (k.arsip ? 'Diarsipkan' : '') + G.ikon('next', 18) + '</span></button>').join('') + '</div></section><div style="padding:0 20px 24px"><button class="tombol garis tekan" data-a="buka" data-v="ubahKategori">Tambah kategori</button></div></div>' };
    },
    ubahKategori(id) {
      const k = id ? D.kategori(true).find((x) => x.id === Number(id)) : { nama: '', ikon: 'belanja' };
      if (!S.ikon) S.ikon = k.ikon;
      const nama = S.nama == null ? k.nama : S.nama, aktif = D.kategori().length;
      return { html: kepala(id ? 'Ubah kategori' : 'Tambah kategori', 1) + '<div class="isi"><div class="form">' + isian('Nama', '<input id="knama" maxlength="24" autocomplete="off" value="' + esc(nama) + '">') + '<div class="tiga" role="group" aria-label="Ikon" style="grid-template-columns:repeat(4,minmax(0,1fr))">' + G.KATEGORI.map((i) => '<button class="kat" aria-label="Ikon ' + i + '" aria-pressed="' + (S.ikon === i) + '" data-a="ikon" data-v="' + i + '">' + G.ikon(i, 26) + '</button>').join('') + '</div>'
        + '<p class="galat" id="galat" role="alert"></p><div class="ruang"></div><div><button class="tombol tekan" data-a="simpanKategori" data-id="' + (id || '') + '">Simpan kategori</button>' + (id ? (k.arsip ? '<button class="tombol polos" data-a="arsip" data-v="kategori" data-ya="0" data-id="' + id + '">Aktifkan lagi</button>' : aktif > 1 ? (k.dipakai ? '<button class="tombol polos" data-a="arsip" data-v="kategori" data-ya="1" data-id="' + id + '">Arsipkan kategori</button>' : '<button class="tombol hapus" data-a="buang" data-v="kategori" data-id="' + id + '">Hapus kategori</button>') : '') : '') + '</div></div></div>' };
    }
  };

  /* ---------- Bagian yang diperbarui sebagian ---------- */
  function formBudget(n, tgl, awal) {
    return isianUang('Budget belanja per periode', 'bnominal', n, 1) + pilih('Periode mulai setiap tanggal', 'btgl', Array.from({ length: 31 }, (_, i) => [i + 1, String(i + 1)]), tgl)
      + '<div id="bawal">' + isianUang('', 'bterpakai', awal).replace('<label class="isian">', '<label class="isian"><span id="blabel"></span>') + '</div><p class="catatan kaca" id="bhasil" aria-live="polite"></p>';
  }
  function hitungBudget() {
    const n = L.angka($('#bnominal').value), t = Number($('#btgl').value), hari = D.hariIni(), per = L.periode(hari, t);
    const baru = per.mulai === hari;
    $('#bawal').hidden = baru; $('#blabel').textContent = 'Sudah terpakai sejak ' + L.tgl(per.mulai) + ', di luar yang tercatat di sini';
    const sisa = L.selisih(hari, per.akhir) + 1, awal = baru ? 0 : L.angka($('#bterpakai').value) + D.jumlah(per.mulai, L.geser(hari, -1));
    const j = L.jatah(n, awal, 0, sisa);
    $('#bhasil').textContent = !n ? 'Isi budget untuk melihat jatah harianmu.' : j.habis ? 'Budget periode ini sudah habis. Jatah baru mulai ' + L.tgl(L.geser(per.akhir, 1)) + '.' : 'Jatahmu sekitar ' + rp(j.harian) + ' per hari sampai ' + L.tgl(per.akhir) + '.';
  }
  function simpanFormBudget() {
    const t = Number($('#btgl').value), baru = L.periode(D.hariIni(), t).mulai === D.hariIni();
    D.aturBudget(L.angka($('#bnominal').value), t, baru ? 0 : L.angka($('#bterpakai').value));
  }
  // Sisa jatah hanya berubah untuk pengeluaran bertanggal hari ini.
  function dampak() {
    const n = Number(S.a || 0);
    if (S.jenis === 'masuk') return { teks: 'Saldo bertambah, budget tetap.' };
    if (S.jenis === 'pindah') return { teks: 'Transfer tidak memotong jatah.' };
    if (!S.r) S.r = D.ringkas();
    if (!S.r.j) return { teks: 'Budget belum diisi.' };
    if (S.tanggal !== S.r.hariIni) return { teks: 'Dicatat untuk ' + L.relatif(S.tanggal, S.r.hariIni) + '.' };
    const j = L.jatah(S.r.budget, S.r.sebelum, S.r.kini + n, S.r.sisaHari);
    return { sisa: j.aman, teks: j.lewat ? 'Lewat ' + rp(j.lewat) + ' dari jatah hari ini' : 'Sisa jatah hari ini ' + (n ? 'jadi ' : '') + rp(j.aman) };
  }
  const tinggi = () => g.innerHeight >= 700;
  function nadaTambah() { const d = dampak(); return d.sisa == null ? 2000 : d.sisa; }
  function segarTambah() {
    const n = Number(S.a || 0), d = dampak(), b = $('#simpan'), a = $('#angka'), tn = nadaTambah();
    if (tn !== nada) { suasana(tn); bilah(dasar, dasar); }
    if (a.textContent && a.textContent !== rp(n)) { a.classList.remove('denyut'); void a.offsetWidth; a.classList.add('denyut'); }
    a.textContent = rp(n); a.style.opacity = n ? 1 : 0.62; $('#pesan').textContent = d.teks;
    muat();
    // Lembar yang tidak lagi cukup terbang keluar selagi nominal diketik.
    const uang = tinggi() && d.sisa >= 500 ? L.lembar(d.sisa, 4) : [], kunci = uang.join();
    if (S.uang !== kunci || !$('#sisaUang').innerHTML) {
      const lama = S.uang == null ? null : S.uang ? S.uang.split(',').map(Number) : [], tk = S.tk == null ? (S.tk = L.tahap(D.streak().terbaik)) : S.tk;
      const jml = (x) => x.reduce((p, q) => p + q, 0);
      $('#sisaUang').innerHTML = (lama && lama.length && jml(lama) > jml(uang) ? lembaran(jml(lama), tk, 'pergi') : '') + (uang.length ? lembaran(jml(uang), tk, 'datang', lama) : '');
      const p = $('#sisaUang .pergi'); if (p) setTimeout(() => p.remove(), 1000);
      S.uang = kunci;
    }
    const kurang = !n ? 'Isi nominal dulu' : S.jenis === 'keluar' && !S.kat ? 'Pilih kategori' : S.jenis === 'pindah' && (!S.ke || S.ke === S.dari) ? 'Pilih dua dompet berbeda' : '';
    b.disabled = !!kurang; b.textContent = kurang || 'Simpan';
  }
  function isiRiwayat() {
    const t = D.hariIni(), per = L.periode(t, D.mulaiPeriode()), lalu = L.periodeLalu(per, D.mulaiPeriode()), f = S.f;
    const r = D.riwayat({ dari: f.p === 'hari' ? t : f.p === 'ini' ? per.mulai : f.p === 'lalu' ? lalu.mulai : '', sampai: f.p === 'lalu' ? lalu.akhir : f.p === '' ? '' : t, kategori: Number(f.kategori), dompet: Number(f.dompet), cari: f.cari }, f.batas);
    let h = '', hari = '';
    r.baris.forEach((x) => { if (x.tanggal !== hari) { if (hari) h += '</div>'; hari = x.tanggal; h += '<div class="struk kertas-a"><div class="hari"><h2>' + L.hariTgl(hari) + (L.pecah(hari).y !== L.pecah(t).y ? ' ' + L.pecah(hari).y : '') + '</h2><span>' + rp(r.total[hari] || 0) + '</span></div>'; } h += barisTrx(x); });
    if (hari) h += '</div>';
    if (!h) h = '<p class="kosong">' + (D.banyak() ? 'Tidak ada transaksi yang cocok. Coba kata lain atau longgarkan filternya.' : 'Belum ada transaksi. Tekan tombol + untuk mencatat yang pertama.') + '</p>';
    if (r.lagi) h += '<button class="tombol garis kecil" style="margin-top:12px" data-a="lagi">Tampilkan lebih banyak</button>';
    $('#daftar').innerHTML = h;
  }
  function rincian() {
    const r = D.ringkas(), j = r.j; if (!j) return;
    const b = (l, v, t) => '<div class="hitung' + (t ? ' tebal' : '') + '"><span>' + l + '</span><span>' + v + '</span></div>';
    lembar('Dari mana ' + rp(j.aman) + '?', b('Budget periode ini', rp(r.budget)) + (r.awal ? b('Terpakai sebelum dicatat di sini', rp(-r.awal)) : '') + b('Tercatat sampai kemarin', rp(-r.tercatat)) + b('Sisa budget pagi ini', rp(j.sisa)) + b('Dibagi sisa hari, termasuk hari ini', r.sisaHari + ' hari') + b('Jatah hari ini', rp(j.harian), 1) + b('Terpakai hari ini', rp(-r.kini)) + b(j.lewat ? 'Lewat dari jatah' : 'Aman dibelanjakan', rp(j.lewat || j.aman), 1)
      + '<p class="bantu" style="margin-top:8px">' + (j.besok == null ? 'Besok periode baru dimulai dengan budget penuh.' : 'Kalau hari ini tidak belanja lagi, jatah besok ' + rp(j.besok) + '.') + ' Jatah dibulatkan ke bawah ke Rp500 terdekat.</p><button class="tombol garis" data-a="keBudget">Ubah budget</button>');
  }
  const perluCadangan = () => D.banyak() > 0 && L.selisih(D.ambil('cadangan_terakhir', '') || D.ambil('pakai_sejak', D.hariIni()), D.hariIni()) >= 30;
  const terapkanTema = () => { const t = D.ambil('tema', 'ikut'); gelap = t === 'gelap' || (t === 'ikut' && N().gelap()); document.documentElement.classList.toggle('gelap', gelap); suasana(nada); };
  // Pengaturan huruf besar di HP tidak terbaca dari CSS, jadi lebar huruf sebenarnya dibandingkan dengan kanvas.
  function ukurHuruf() {
    const e = document.createElement('span'); e.textContent = 'Pengeluaran'; e.style.cssText = 'position:absolute;visibility:hidden;font-family:sans-serif;font-size:100px';
    document.body.appendChild(e); const w = e.getBoundingClientRect().width; e.remove();
    const c = document.createElement('canvas').getContext('2d'); c.font = '100px sans-serif';
    document.documentElement.classList.toggle('hurufBesar', w / c.measureText('Pengeluaran').width > 1.1);
  }
  const galat = (s) => { $('#galat').textContent = s; };

  /* ---------- Aksi ---------- */
  const AKSI = {
    akar: (e) => akar(e.v), buka: (e) => buka(e.v, e.id ? Number(e.id) : undefined), kembali, tutup, rincian,
    keBudget() { tutup(); buka('budget'); },
    batal() { const f = batal; hilang(); if (f) { coba(f); gambar(); } },
    nihil() { D.nihil(D.caraHariIni() !== 'nihil'); gambar(); },
    jenis(e) { S.jenis = e.v; gambar(); }, kat(e) { S.kat = Number(e.id); $$('.kat').forEach((b) => b.setAttribute('aria-pressed', b.dataset.id === e.id)); segarTambah(); },
    sapa() { const t = $('.tokoh'); t.classList.remove('lompat'); void t.offsetWidth; t.classList.add('lompat'); getar(); },
    tombol(e) { getar(); S.a = e.v === 'h' ? S.a.slice(0, -1) : (S.a + e.v).replace(/^0+/, '').slice(0, 10); segarTambah(); },
    simpan() {
      const sblm = L.tahap(D.streak().terbaik);
      const ids = coba(() => D.catat({ jenis: S.jenis, nominal: Number(S.a), tanggal: S.tanggal, kategori_id: S.kat, dompet_id: S.dari, tujuan_id: S.ke, catatan: S.catatan }, S.jenis === 'pindah' ? S.biaya : 0));
      if (!ids) return;
      const naik = L.tahap(D.streak().terbaik), n = Number(S.a); idBaru = ids; getar();
      kembali(); kabar(naik > sblm ? 'Tersimpan. Ayammu naik ke tahap ' + TAHAP[naik][0].toLowerCase() + '!' : rp(n) + ' tersimpan', () => D.hapus(ids)); if (naik > sblm) konfeti();
    },
    simpanUbah() {
      const t = { ...S.t, nominal: L.angka($('#nominal').value), catatan: $('#catatan').value, tanggal: $('#tanggal').value || S.t.tanggal, dompet_id: Number($('#dari').value) };
      if (t.jenis === 'keluar') t.kategori_id = Number($('#kategori').value); if (t.jenis === 'pindah') t.tujuan_id = Number($('#ke').value);
      try { D.ubah(t); } catch (e) { galat(e.message); return; }
      kembali(); kabar('Perubahan tersimpan');
    },
    hapusTrx(e) { const l = coba(() => D.hapus([Number(e.id)])); if (l) { kembali(); kabar('Transaksi dihapus', () => D.pulihkanBaris(l)); } },
    lagi() { S.f.batas += 200; isiRiwayat(); },
    simpanBudget() { if (coba(() => { simpanFormBudget(); return true; })) { kembali(); kabar('Budget tersimpan'); } },
    selesaiMulai() { if (coba(() => { simpanFormBudget(); D.simpanDompet(0, $('#dnama').value.trim() || 'Tunai', L.angka($('#dsaldo').value)); D.atur('sudah_mulai', 1); return true; })) akar('beranda'); },
    lewatiMulai() { D.simpanDompet(0, 'Tunai', 0); D.atur('sudah_mulai', 1); akar('beranda'); },
    simpanDompet(e) {
      const nama = $('#dnama').value.trim(), id = Number(e.id) || 0, d = id && D.dompet(true).find((x) => x.id === id); let s = L.angka($('#dsaldo').value);
      if (!nama) return galat('Isi nama dompet dulu.');
      if (D.dompet(true).some((x) => x.id !== id && x.nama.toLowerCase() === nama.toLowerCase())) return galat('Nama ini sudah dipakai dompet lain.');
      // Yang disimpan adalah saldo awal, supaya saldo selalu cocok dengan riwayat. Saldo minus yang tidak diubah dibiarkan.
      if (d) s = d.saldo < 0 && s === 0 ? d.saldo_awal : d.saldo_awal + (s - d.saldo);
      if (coba(() => { D.simpanDompet(id, nama, s); return true; })) { kembali(); kabar('Dompet tersimpan'); }
    },
    ikon(e) { S.nama = $('#knama').value; S.ikon = e.v; $$('.kat').forEach((b) => b.setAttribute('aria-pressed', b.dataset.v === e.v)); },
    simpanKategori(e) {
      const nama = $('#knama').value.trim(), id = Number(e.id) || 0;
      if (!nama) return galat('Isi nama kategori dulu.');
      if (D.kategori(true).some((x) => x.id !== id && x.nama.toLowerCase() === nama.toLowerCase())) return galat('Nama ini sudah dipakai kategori lain.');
      if (coba(() => { D.simpanKategori(id, nama, S.ikon); return true; })) { kembali(); kabar('Kategori tersimpan'); }
    },
    arsip(e) { D.arsipkan(e.v, Number(e.id), e.ya === '1'); kembali(); kabar(e.ya === '1' ? 'Diarsipkan. Riwayatnya tetap ada.' : 'Aktif lagi'); },
    buang(e) { D.buang(e.v, Number(e.id)); kembali(); kabar('Dihapus'); },
    ingat() { const p = JSON.parse(N().pengingat()); N().aturPengingat(!p.aktif, p.jam); gambar(); },
    kunci() { if (!N().aturKunci(!N().terkunci())) kabar('Aktifkan dulu PIN atau sidik jari di pengaturan HP.'); gambar(); },
    cadangkan() { N().simpanBerkas('cadangan', 'jatah-cadangan-' + D.hariIni() + '.json', 'application/json', D.ekspor()); },
    csv() { if (!D.banyak()) return kabar('Belum ada transaksi untuk diekspor.'); N().simpanBerkas('csv', 'jatah-' + D.hariIni() + '.csv', 'text/csv', D.csv()); },
    pulihkan() { N().bukaBerkas(); },
    yaPulihkan() { const d = S.cad; tutup(); if (coba(() => { D.pulihkan(d); D.atur('cadangan_terakhir', String(d.dibuat).slice(0, 10)); return true; })) { terapkanTema(); akar('beranda'); kabar('Cadangan dipulihkan'); } }
  };
  document.addEventListener('click', (ev) => { const b = ev.target.closest('[data-a]'); if (b && !b.disabled) AKSI[b.dataset.a](b.dataset); });
  document.addEventListener('input', (ev) => {
    const e = ev.target, n = kini().n;
    if (e.classList.contains('uang-input')) { const v = L.angka(e.value); e.value = v ? rp(v) : ''; e.setSelectionRange(e.value.length, e.value.length); }
    if (e.id === 'biaya') S.biaya = L.angka(e.value);
    if (e.id === 'catatan' && n === 'tambah') S.catatan = e.value;
    if (e.id === 'cari') { S.f.cari = e.value; S.f.batas = 100; clearTimeout(S.tunda); S.tunda = setTimeout(isiRiwayat, 120); }
    if (e.id === 'bnominal' || e.id === 'bterpakai') hitungBudget();
  });
  document.addEventListener('change', (ev) => {
    const e = ev.target, n = kini().n;
    if (e.id === 'tanggal') { if (!e.value || e.value > D.hariIni()) e.value = D.hariIni(); $('#tglTeks').textContent = besarkan(L.relatif(e.value, D.hariIni())); if (n === 'tambah') { S.tanggal = e.value; segarTambah(); } }
    if (n === 'tambah' && (e.id === 'dari' || e.id === 'ke')) { S[e.id] = Number(e.value); segarTambah(); }
    if (e.id === 'btgl') hitungBudget();
    const F = { fp: 'p', fk: 'kategori', fd: 'dompet' }; if (F[e.id]) { S.f[F[e.id]] = e.value; S.f.batas = 100; isiRiwayat(); $('.isi').scrollTop = 0; }
    if (e.id === 'per') { S.i = Number(e.value); gambar(); }
    if (e.id === 'jam' && e.value) { N().aturPengingat(true, e.value); gambar(); }
    if (e.id === 'tema') { D.atur('tema', e.value); terapkanTema(); gambar(); }
  });
  // Papan angka disembunyikan selama papan ketik HP terbuka supaya isian tidak tertutup.
  const mengetik = (e) => e.matches('input:not([type=date]):not([type=time])');
  document.addEventListener('focusin', (ev) => { if (mengetik(ev.target)) { document.body.classList.add('ketik'); setTimeout(() => ev.target.scrollIntoView({ block: 'center' }), 250); } });
  document.addEventListener('focusout', () => document.body.classList.remove('ketik'));
  document.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' && ev.target.matches('input')) ev.target.blur(); });
  g.addEventListener('resize', () => { if (kini().n !== 'tambah') muat(); });

  g.App = {
    mulai() {
      try { D.siap(); } catch (e) { $('#app').innerHTML = '<p class="blok">Data tidak bisa dibuka: ' + esc(e.message) + '</p>'; return; }
      ukurHuruf();
      terapkanTema(); suasana(20000); tumpuk = [{ n: D.ambil('sudah_mulai', '') ? 'beranda' : 'mulai' }]; gambar(true);
    },
    kembali,
    // Dipanggil saat aplikasi dibuka lagi: hari bisa sudah berganti.
    lanjut() { terapkanTema(); const n = kini().n; if (n === 'beranda' || n === 'laporan' || n === 'karakter' || n === 'pengaturan') gambar(); else if (n === 'tambah') { S.r = null; segarTambah(); } },
    izinDitolak() { kabar('Izinkan notifikasi Jatah di pengaturan HP supaya pengingat bisa muncul.'); gambar(); },
    berkas(jenis, ok) {
      if (jenis === 'cadangan' && ok) { D.atur('cadangan_terakhir', D.hariIni()); gambar(); }
      if (jenis === 'cadangan' || jenis === 'csv') { kabar(ok ? 'Berkas tersimpan' : 'Berkas tidak jadi disimpan'); return; }
      if (!ok) { kabar('Tidak ada berkas yang dibuka'); return; }
      const d = coba(() => D.bacaCadangan(N().ambilBerkas())); if (!d) return;
      S.cad = d;
      lembar('Ganti semua data?', '<p style="line-height:1.5">Cadangan ini dibuat ' + L.tgl(String(d.dibuat).slice(0, 10), true) + ' dan berisi ' + L.ribuan(d.isi.transaksi.length) + ' transaksi. ' + (D.banyak() ? 'Data di HP ini (' + L.ribuan(D.banyak()) + ' transaksi) akan diganti dan tidak bisa dikembalikan.' : 'HP ini belum punya transaksi.') + '</p><button class="tombol" data-a="yaPulihkan">Pulihkan cadangan</button><button class="tombol polos" data-a="tutup">Batal</button>');
    }
  };
  if (g.Native) g.App.mulai();
})(this);
