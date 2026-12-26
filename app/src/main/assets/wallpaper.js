/* Warna dan wallpaper. Gambar bawaan berupa vektor yang memakai --c1, --c2, --c3, jadi ikut berubah bersama warna pilihan. */
(function (g) {
  'use strict';
  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const hex = (a) => '#' + a.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
  const campur = (a, b, t) => { const x = rgb(a), y = rgb(b); return hex(x.map((v, i) => v + (y[i] - v) * t)); };
  const lin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
  const lumRgb = (r, b, c) => 0.2126 * lin(r) + 0.7152 * lin(b) + 0.0722 * lin(c);
  const lum = (h) => lumRgb(...rgb(h));
  function hsl(h, s, l) {
    h = ((h % 360) + 360) % 360; const a = s * Math.min(l, 1 - l), f = (n) => { const k = (n + h / 30) % 12; return 255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))); };
    return hex([f(0), f(8), f(4)]);
  }
  function rona(h) { // hex -> [hue, saturasi]
    const [r, b, c] = rgb(h).map((v) => v / 255), mx = Math.max(r, b, c), mn = Math.min(r, b, c), d = mx - mn, l = (mx + mn) / 2;
    if (!d) return [0, 0];
    const k = mx === r ? ((b - c) / d + 6) % 6 : mx === b ? (c - r) / d + 2 : (r - b) / d + 4;
    return [k * 60, d / (1 - Math.abs(2 * l - 1))];
  }
  // Batas terang supaya teks di atas wallpaper selalu terbaca, apa pun ronanya.
  const TERANG = 0.47, GELAP = 0.078;
  const cerahkan = (c, min) => { let x = c; for (let t = 0; lum(x) < min && t < 1; t += 0.04) x = campur(c, '#FFFFFF', t); return x; };
  const redupkan = (c, maks) => { let x = c; for (let t = 0; lum(x) > maks && t < 1; t += 0.04) x = campur(c, '#05070C', t); return x; };

  // Warna antarmuka dari satu rona: [kuat, muda, garis, tua]. "kuat" selalu cukup gelap untuk teks putih.
  function palet(h, s) {
    let l = 0.5, kuat = hsl(h, s, l);
    while (1.05 / (lum(kuat) + 0.05) < 4.9 && l > 0.1) { l -= 0.01; kuat = hsl(h, s, l); }
    return [kuat, hsl(h, Math.min(1, s * 0.9), 0.88), hsl(h, s * 0.75, 0.62), hsl(h, s * 0.9, Math.min(0.2, l * 0.62))];
  }
  function cahaya(h, s, gelap) {
    const S = Math.min(0.62, Math.max(0.1, s * 0.95));
    return gelap
      ? { dasar: hsl(h, S * 0.55, 0.075), c1: redupkan(hsl(h, S, 0.36), GELAP), c2: redupkan(hsl(h + 50, S, 0.38), GELAP), c3: redupkan(hsl(h - 42, S, 0.34), GELAP) }
      : { dasar: hsl(h, S * 0.7, 0.94), c1: cerahkan(hsl(h, S, 0.7), TERANG), c2: cerahkan(hsl(h + 50, S, 0.76), TERANG), c3: cerahkan(hsl(h - 42, S * 0.9, 0.79), TERANG) };
  }

  const WARNA = [['zamrud', 'Zamrud', 158, 0.66], ['laut', 'Biru laut', 200, 0.8], ['nila', 'Nila', 232, 0.7], ['ungu', 'Ungu', 268, 0.6], ['magenta', 'Magenta', 322, 0.68], ['merah', 'Merah bata', 8, 0.68], ['madu', 'Madu', 36, 0.85], ['grafit', 'Grafit', 218, 0.14]];

  let urut = 0;
  const kanvas = (isi) => '<svg aria-hidden="true" viewBox="0 0 412 892" preserveAspectRatio="xMidYMid slice">' + isi + '</svg>';
  const henti = (xs) => xs.map((x) => '<stop offset="' + x[0] + '" style="stop-color:' + x[1] + (x[2] == null ? '' : ';stop-opacity:' + x[2]) + '"/>').join('');
  const GAMBAR = {
    gelembung(i) {
      const B = [[338, 176, 128, 1], [40, 356, 104, 2], [322, 520, 74, 3], [92, 742, 150, 1], [372, 806, 70, 2], [196, 72, 34, 3], [214, 372, 24, 1], [240, 640, 30, 2]];
      return kanvas('<defs><radialGradient id="g' + i + '" cx=".33" cy=".25" r=".9">' + henti([[0, 'var(--kilap)', 0.95], [0.38, 'var(--kilap)', 0], [0.72, 'var(--kilap)', 0], [1, 'var(--kilap)', 0.75]]) + '</radialGradient></defs>'
        + B.map((b) => ['var(--c' + b[3] + ')', 'url(#g' + i + ')'].map((f) => '<circle cx="' + b[0] + '" cy="' + b[1] + '" r="' + b[2] + '" fill="' + f + '"/>').join('')).join(''));
    },
    pita(i) {
      const P = ['M-80 250C80 60 210 420 500 170', 'M-80 470C120 300 230 640 500 400', 'M-80 760C90 560 260 900 500 640'];
      return kanvas('<defs>' + [[1, 2], [3, 1], [2, 3]].map((c, k) => '<linearGradient id="p' + i + k + '">' + henti([[0, 'var(--c' + c[0] + ')'], [1, 'var(--c' + c[1] + ')']]) + '</linearGradient>').join('') + '</defs>'
        + P.map((p, k) => '<g fill="none" stroke-linecap="round"><path d="' + p + '" stroke="url(#p' + i + k + ')" stroke-width="118"/><path d="' + p + '" stroke="var(--kilap)" stroke-opacity=".5" stroke-width="2" transform="translate(0 -58)"/><path d="' + p + '" stroke="var(--kilap)" stroke-opacity=".28" stroke-width="34" transform="translate(0 -26)"/></g>').join(''));
    },
    geometri() {
      let s = ''; const u = 103;
      for (let y = 0; y < 9; y++) for (let x = 0; x < 4; x++) {
        const k = (x * 7 + y * 5 + x * y) % 6, c = 'var(--c' + ((x + y * 2) % 3 + 1) + ')', X = x * u, Y = y * u - 18;
        if (k === 0) s += '<circle cx="' + (X + u / 2) + '" cy="' + (Y + u / 2) + '" r="' + u / 2 + '" fill="' + c + '"/>';
        else if (k < 4) { const q = [[X, Y, 1, 1], [X + u, Y, -1, 1], [X, Y + u, 1, -1]][k - 1]; s += '<path d="M' + q[0] + ' ' + q[1] + 'h' + u * q[2] + 'A' + u + ' ' + u + ' 0 0 ' + (q[2] * q[3] > 0 ? 1 : 0) + ' ' + q[0] + ' ' + (q[1] + u * q[3]) + 'z" fill="' + c + '"/>'; } else if (k === 4) s += '<rect x="' + X + '" y="' + Y + '" width="' + u + '" height="' + u + '" fill="' + c + '" opacity=".55"/>';
      }
      return kanvas(s);
    },
    senja(i) {
      return '<div class="alam senja">' + kanvas('<defs><linearGradient id="s' + i + '" x2="0" y2="1">' + henti([[0, 'var(--a1)'], [0.5, 'var(--a2)'], [1, 'var(--a3)']]) + '</linearGradient></defs><rect width="412" height="892" fill="url(#s' + i + ')"/><circle cx="286" cy="330" r="92" fill="var(--a4)"/><path d="M0 470C70 400 120 430 180 474S300 380 412 452V892H0z" fill="var(--a5)"/><path d="M0 590C90 510 170 590 240 560S350 510 412 560V892H0z" fill="var(--a6)"/><path d="M0 726C80 670 190 730 270 696S370 690 412 676V892H0z" fill="var(--a7)"/>') + '</div>';
    },
    laut(i) {
      const O = [[250, 5], [372, 6], [494, 7], [616, 5], [738, 6]];
      return '<div class="alam laut">' + kanvas('<defs><linearGradient id="l' + i + '" x2="0" y2="1">' + henti([[0, 'var(--a1)'], [1, 'var(--a2)']]) + '</linearGradient></defs><rect width="412" height="892" fill="url(#l' + i + ')"/><circle cx="96" cy="150" r="58" fill="var(--a4)"/>'
        + O.map((o, k) => { const d = k % 2 ? 40 : -40, y = o[0]; return '<g transform="translate(' + d + ')"><path d="M-80 ' + y + 'c60-54 100-54 160 0s100 54 160 0 100-54 160 0 100 54 160 0V900H-80z" fill="var(--a' + o[1] + ')"/><path d="M-80 ' + y + 'c60-54 100-54 160 0s100 54 160 0 100-54 160 0 100 54 160 0" fill="none" stroke="var(--kilap)" stroke-opacity=".6" stroke-width="3"/></g>'; }).join('')) + '</div>';
    },
    aurora: () => '<div class="aurora"></div>',
    kertas: () => '<div class="aurora kertas"></div>',
    polos: () => ''
  };
  const DAFTAR = [['gelembung', 'Gelembung'], ['pita', 'Pita'], ['geometri', 'Geometri'], ['aurora', 'Aurora'], ['senja', 'Senja'], ['laut', 'Laut'], ['kertas', 'Kertas'], ['polos', 'Polos']];
  const gambar = (n) => (GAMBAR[n] || GAMBAR.gelembung)('w' + urut++);

  /* Foto pengguna: hitung sebaran terangnya, lalu tentukan selubung minimum supaya teks tetap terbaca. */
  function ukurFoto(img) {
    const c = document.createElement('canvas'); c.width = 48; c.height = 104; const x = c.getContext('2d');
    const k = Math.max(48 / img.naturalWidth, 104 / img.naturalHeight), w = img.naturalWidth * k, h = img.naturalHeight * k;
    x.drawImage(img, (48 - w) / 2, (104 - h) / 2, w, h);
    const d = x.getImageData(0, 0, 48, 104).data, p = [];
    for (let i = 0; i < d.length; i += 4) p.push([lumRgb(d[i], d[i + 1], d[i + 2]), hex([d[i], d[i + 1], d[i + 2]])]);
    p.sort((a, b) => a[0] - b[0]);
    const cari = (warna, ke, ok) => { let t = 0; while (t < 0.94 && !ok(lum(campur(warna, ke, t)))) t += 0.02; return Math.round(t * 100) / 100; };
    return {
      gelap: p.reduce((a, q) => a + q[0], 0) / p.length < 0.32,
      terangi: cari(p[Math.floor(p.length * 0.02)][1], '#FFFFFF', (l) => l >= 0.42), gelapkan: cari(p[Math.floor(p.length * 0.98)][1], '#05070C', (l) => l <= 0.1)
    };
  }

  g.W = { hsl, rona, palet, cahaya, WARNA, DAFTAR, gambar, ukurFoto, rgb, lum };
})(this);
