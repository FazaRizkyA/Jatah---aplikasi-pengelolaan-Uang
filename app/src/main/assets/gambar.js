/* Pixel art dan ikon, dibuat khusus untuk aplikasi ini. */
(function (g) {
  'use strict';
  const TOKOH = [
    '................/.......oo......./.....ooeeoo...../....oeeeeeeo..../...oeeeeeeeeo.../...oeaeeeeeeo.../...oeeeeeeaeo.../..oeeeeeeeeeeo../..oeeeeeeeeeeo../..oeeeeeeeeeeo../...oeeeeeaeeo.../...oeeaeeeeeo.../....oeeeeeeo..../.....ooeeoo...../.......oo.......',
    '................/.......oo......./.....ooeeoo...../....oeeeeeeo..../...oeeeeeeeeo.../...oeaeeeeeeo.../...oeekeekaeo.../..oekeeekeeeko../..okekekekekeo../..oeeekeeekeeo../...oeeeeeaeeo.../...oeeaeeeeeo.../....oeeeeeeo..../.....ooeeoo...../.......oo.......',
    '.....ooooo....../....oyyyyyo...../...oyyyyyyyo..../...oyyyykyyo..../...oyyyykyyrr.../...oyyyyyyprr.../.oooyyyyyyyo..../.oyyaaaayyyyo.../.oyyyaaayyyyo.../.oyyyyyyyyyyo.../..oyyyyyyyyo..../...ooyyyyoo...../.....r..r......./....rr.rr.......',
    '.......cc......./......occo....../.....owwwwo...../.....owwkwo...../.....owwkwrr..../.oo..owwwwcr..../.owo.owwwwco..../.owwoowwwwwo..../.owwwwwwwwwwo.../.owwwaaaawwwo.../..owwwaaawwwo.../..owwwwwwwwo..../...oowwwwoo...../.....r..r......./....rr.rr.......',
    '.......ccc....../.t....occco...../ttt..obbbbo...../tgt..obbkbo...../tggt.obbkbrr..../tgggtobbbbcr..../.tggkkkkbbco..../.obbbbbbbbbbo.../.obbyyyybbbbo.../.obbbyyybbbbo.../.obbbbbbbbbbo.../..obbbbbbbbo..../...oobbbboo...../.....r..r......./....rr.rr.......'
  ];
  const WARNA = { o: '#1A2130', y: '#FFC83D', a: '#E09A1A', k: '#1A2130', r: '#E8622C', p: '#FF8F7A', c: '#D8323F', w: '#FFE9A8', t: '#0B4630', g: '#3FA878', b: '#D9694A', e: '#FFF3D6' };
  // mono: [warna badan, warna mata/paruh/sayap] untuk gambar di uang; satu warna saja untuk siluet.
  function tokoh(i, lebar, mono) {
    const baris = TOKOH[i].split('/'), jalur = {};
    baris.forEach((r, y) => {
      for (let x = 0; x < r.length;) {
        let n = 1; while (x + n < r.length && r[x + n] === r[x]) n++;
        if (r[x] !== '.') { const w = !mono ? WARNA[r[x]] : 'kar'.includes(r[x]) ? mono[1] : mono[0]; jalur[w] = (jalur[w] || '') + 'M' + x + ' ' + y + 'h' + n + 'v1h-' + n + 'z'; }
        x += n;
      }
    });
    return '<svg aria-hidden="true" width="' + lebar + '" height="' + Math.round(lebar * baris.length / 16) + '" viewBox="0 0 16 ' + baris.length + '" shape-rendering="crispEdges">' + Object.keys(jalur).map((w) => '<path fill="' + w + '" d="' + jalur[w] + '"/>').join('') + '</svg>';
  }
  const IKON = {
    cek: '<path d="M5 12.5l4.500 4.500L19 7"/>',
    foto: '<rect x="3" y="5" width="18" height="14" rx="3"/><circle cx="8.500" cy="10" r="1.500"/><path d="M4 17l5-4 3 2 4-4 5 4"/>',
    kalender: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M8 3v4M16 3v4"/>',
    home: '<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/>',
    list: '<path d="M5 6h14M5 12h14M5 18h9"/>',
    bar: '<path d="M5 20V11M12 20V4M19 20v-6"/>',
    set: '<path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="2.5"/><circle cx="8" cy="17" r="2.5"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    next: '<path d="M9 5l7 7-7 7"/>',
    back: '<path d="M20 12H4M11 5l-7 7 7 7"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    search: '<circle cx="11" cy="11" r="6"/><path d="M20 20l-4.5-4.5"/>',
    makan: '<path d="M4 11h16a8 8 0 0 1-16 0zM9 7V4M13 7V4M8 20h8"/>',
    transport: '<rect x="4" y="5" width="16" height="12" rx="2"/><path d="M4 11h16M8 17v2M16 17v2"/>',
    tinggal: '<path d="M4 11l8-7 8 7v9H4zM10 20v-5h4v5"/>',
    pulsa: '<rect x="7" y="3" width="10" height="18" rx="2"/><path d="M11 18h2"/>',
    hiburan: '<path d="M4 7h16v3.5a1.500 1.500 0 0 0 0 3V17H4v-3.500a1.500 1.500 0 0 0 0-3zM14 7v10"/>',
    lain: '<circle cx="5.5" cy="12" r="1.2" fill="currentColor"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/><circle cx="18.5" cy="12" r="1.2" fill="currentColor"/>',
    hapusAngka: '<path d="M9 5h11v14H9l-6-7zM12 9.5l5 5M17 9.5l-5 5"/>',
    belanja: '<path d="M5 8h14l-1 12H6zM9 8V6a3 3 0 0 1 6 0v2"/>',
    sehat: '<path d="M12 20S4 15 4 9.500A4.500 4.500 0 0 1 12 7a4.500 4.500 0 0 1 8 2.500C20 15 12 20 12 20z"/>',
    belajar: '<path d="M3 9l9-4 9 4-9 4zM7 11v5c3 2 7 2 10 0v-5"/>',
    kopi: '<path d="M5 9h11v6a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4zM16 10h2a2 2 0 0 1 0 5h-2M8 5V3M12 5V3"/>',
    hadiah: '<path d="M4 9h16v4H4zM6 13v7h12v-7M12 9v11M12 9C9 9 7 7 8.500 5.500S12 6 12 9c0-3 2-5 3.500-3.500S15 9 12 9z"/>',
    listrik: '<path d="M13 3L5 14h6l-1 7 8-11h-6z"/>'
  };
  const ikon = (n, s, tebal) => '<svg aria-hidden="true" width="' + (s || 24) + '" height="' + (s || 24) + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="' + (tebal || 2.25) + '" stroke-linecap="round" stroke-linejoin="round">' + (IKON[n] || IKON.lain) + '</svg>';
  g.G = { tokoh, ikon, KATEGORI: ['makan', 'transport', 'tinggal', 'pulsa', 'hiburan', 'belanja', 'sehat', 'belajar', 'kopi', 'hadiah', 'listrik', 'lain'] };
})(this);
