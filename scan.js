'use strict';
// Liest EAN-13, EAN-8 und UPC-A aus einem Kamerabild. Eigener Leser, weil Safari auf dem iPhone keinen mitbringt.
const SCAN = (() => {
  const A = ['3211', '2221', '2122', '1411', '1132', '1231', '1114', '1312', '1213', '3112'].map(s => [...s].map(Number)), B = A.map(a => [...a].reverse());
  const FIRST = ['AAAAAA', 'AABABB', 'AABBAB', 'AABBBA', 'ABAABB', 'ABBAAB', 'ABBBAA', 'ABABAB', 'ABABBA', 'ABBABA'];
  // Prüfziffer: von rechts abwechselnd einfach und dreifach
  const valid = c => /^(\d{8}|\d{12,13})$/.test(c) && [...c].reverse().reduce((s, x, i) => s + x * (i % 2 ? 3 : 1), 0) % 10 === 0;
  // Einheitliche Schreibweise: 8 oder 13 Stellen
  const norm = c => { const s = String(c).replace(/\D/g, '').replace(/^0+/, ''); return s.length <= 8 ? s.padStart(8, '0') : s.padStart(13, '0'); };
  const digit = (r, i, both) => {
    const w = r[i] + r[i + 1] + r[i + 2] + r[i + 3]; let best = null, e1 = 9, e2 = 9;
    for (const [set, t] of both ? [['A', A], ['B', B]] : [['A', A]]) for (let d = 0; d < 10; d++) {
      let e = 0; for (let k = 0; k < 4; k++) e += Math.abs(r[i + k] * 7 / w - t[d][k]);
      if (e < e1) { e2 = e1; e1 = e; best = { d, set, w }; } else if (e < e2) e2 = e;
    }
    return e1 < 1.7 && e2 - e1 > .15 ? best : null;
  };
  // Unscharfe Ziffern: Helligkeitsverlauf mit ebenso unscharfen Mustern vergleichen. Davor steht immer Dunkel, danach Hell (rechts umgekehrt).
  const N = 21, soft = [.25, .45, .65, .85].map(sg => ['A', 'B'].map(set => (set === 'A' ? A : B).map(t => {
    const m = [0, 0, ...t.flatMap((n, k) => Array(n).fill(k % 2 ? 0 : 1)), 1], v = Array.from({ length: N }, (_, j) => { const x = (j + .5) / N * 7 + 2; let a = 0, b = 0; for (let q = 0; q < 60; q++) { const y = (q / 59 - .5) * 6 * sg, e = Math.exp(-y * y / (2 * sg * sg)); a += e * m[Math.max(0, Math.min(m.length - 1, Math.floor(x + y)))]; b += e; } return a / b; });
    return unit(v);
  })));
  function unit(v) { const a = v.reduce((x, y) => x + y, 0) / v.length, d = v.map(x => x - a), l = Math.hypot(...d) || 1; return d.map(x => x / l); }
  const blurry = (g, pos, i, n) => {
    const mid = i + 3 + n * 4, seg = Array.from({ length: n * 2 }, (_, k) => { const a = k < n ? i + 3 + k * 4 : mid + 5 + (k - n) * 4, x0 = pos[a], x1 = pos[a + 4]; return unit(Array.from({ length: N }, (_, j) => { const x = x0 + (x1 - x0) * (j + .5) / N - .5, f = Math.max(0, Math.min(g.length - 2, Math.floor(x))); return (g[f] + (g[f + 1] - g[f]) * (x - f)) * (k < n ? 1 : -1); })); });
    let best = null;
    for (const lv of soft) {
      let s = '', p = '', sum = 0, low = 1;
      for (let k = 0; k < n * 2; k++) { let c1 = -1, c2 = -1, h; for (let q = 0; q < (k < n && n === 6 ? 2 : 1); q++) for (let d = 0; d < 10; d++) { const t = lv[q][d]; let c = 0; for (let j = 0; j < N; j++) c += seg[k][j] * t[j]; if (c > c1) { c2 = c1; c1 = c; h = [d, q]; } else if (c > c2) c2 = c; } sum += c1; low = Math.min(low, c1 - c2 > .02 ? c1 : 0); s += h[0]; if (k < n) p += 'AB'[h[1]]; }
      if (low > .9 && (!best || sum > best.sum)) best = { s, p, sum };
    }
    if (!best) return null; if (n === 4) return valid(best.s) ? best.s : null;
    const f = FIRST.indexOf(best.p); return f >= 0 && valid(f + best.s) ? f + best.s : null;
  };
  // r: Breiten der Streifen, beginnend mit einem dunklen bei Stelle i
  const read = (r, i, n, g, pos) => {
    const len = n * 8 + 11; if (i + len > r.length) return null;
    let sum = 0; for (let k = 0; k < len; k++) sum += r[i + k]; const m = sum / (n * 14 + 11), ok = k => r[k] > m * .3 && r[k] < m * 2;
    if ((i > 0 && r[i - 1] < m * 4) || (i + len < r.length && r[i + len] < m * 4)) return null;
    const mid = i + 3 + n * 4; for (const k of [i, i + 1, i + 2, mid, mid + 1, mid + 2, mid + 3, mid + 4, i + len - 3, i + len - 2, i + len - 1]) if (!ok(k)) return null;
    let s = '', p = '';
    for (let k = 0; k < n * 2; k++) { const left = k < n, x = digit(r, left ? i + 3 + k * 4 : mid + 5 + (k - n) * 4, left && n === 6); if (!x || Math.abs(x.w - 7 * m) > 2.2 * m) return blurry(g, pos, i, n); s += x.d; if (left) p += x.set; }
    if (n === 6) { const f = FIRST.indexOf(p); if (f < 0) return blurry(g, pos, i, n); s = f + s; }
    return valid(s) ? s : blurry(g, pos, i, n);
  };
  // Eine Bildzeile (Helligkeit 0 bis 255): Hell und Dunkel in der Mitte zwischen örtlich hellstem und dunkelstem Wert trennen, Kanten zwischen den Bildpunkten genau bestimmen
  const line = (g, win) => {
    const n = g.length, edges = [], lo = new Float32Array(n), st = Math.max(1, win >> 3), bl = Math.ceil(n / st), mn = new Float32Array(bl).fill(255), mx = new Float32Array(bl);
    for (let i = 0; i < n; i++) { const k = i / st | 0; if (g[i] < mn[k]) mn[k] = g[i]; if (g[i] > mx[k]) mx[k] = g[i]; }
    for (let k = 0; k < bl; k++) { let a = 255, b = 0; for (let q = Math.max(0, k - 8); q <= Math.min(bl - 1, k + 8); q++) { a = Math.min(a, mn[q]); b = Math.max(b, mx[q]); } const mid = (a + b) / 2, flat = b - a < 24; for (let i = k * st; i < Math.min(n, (k + 1) * st); i++) lo[i] = flat ? 0 : g[i] - mid; }
    let dark = false; const HY = 6; let last = 0;
    for (let i = 1; i < n; i++) if (dark ? lo[i] > HY : lo[i] < -HY) { let k = i; while (k > last && (dark ? lo[k - 1] > 0 : lo[k - 1] < 0)) k--; const a = lo[k - 1] ?? 0, b = lo[k]; edges.push(k - 1 + (a === b ? .5 : a / (a - b))); dark = !dark; last = i; }
    if (edges.length < 43) return null;
    // Beide Leserichtungen; pos[i] ist der Anfang von Streifen i, ungerade Streifen sind dunkel
    for (const back of [false, true]) {
      const h = back ? Float32Array.from(g).reverse() : g; let e = back ? edges.map(x => n - x).reverse() : edges; if (back && dark) e = e[0] === 0 ? e.slice(1) : [0, ...e];
      const pos = [0, ...e, n], q = pos.slice(1).map((x, i) => x - pos[i]);
      for (let i = 1; i < q.length - 42; i += 2) { const c = read(q, i, 6, h, pos) || read(q, i, 4, h, pos); if (c) return c; }
    }
    return null;
  };
  // Nachschärfen: verstärkt den Unterschied zur Umgebung von R Bildpunkten
  const sharp = (g, R) => { const n = g.length, sum = new Float64Array(n + 1); for (let i = 0; i < n; i++) sum[i + 1] = sum[i] + g[i]; return g.map((v, i) => { const a = Math.max(0, i - R), b = Math.min(n, i + R + 1); return Math.max(0, Math.min(255, v + 2.2 * (v - (sum[b] - sum[a]) / (b - a)))); }); };
  // Tastet das Bild waagerecht und senkrecht ab. Gültig ist nur, was mindestens zwei Zeilen übereinstimmend zeigen.
  const image = ({ data, width: w, height: h }) => {
    const votes = new Map(), lum = (x, y) => { const i = (y * w + x) * 4; return data[i] * .3 + data[i + 1] * .59 + data[i + 2] * .11; };
    const test = (len, f) => { const g = new Float32Array(len); for (let i = 0; i < len; i++) g[i] = (f(i, -1) + f(i, 0) + f(i, 1)) / 3; for (const [q, R] of [[24, 0], [60, 0], [24, 4], [24, 7], [16, 11]]) { const c = line(R ? sharp(g, R) : g, Math.max(8, Math.round(len / q))); if (c) { votes.set(c, (votes.get(c) || 0) + 1); return votes.get(c) > 1 ? c : null; } } return null; };
    for (let k = 0; k < 24; k++) { const y = Math.min(h - 2, Math.max(1, Math.round(h * (.5 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * .036)))), c = test(w, (i, o) => lum(i, y + o)); if (c) return c; }
    for (let k = 0; k < 12; k++) { const x = Math.min(w - 2, Math.max(1, Math.round(w * (.5 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * .06)))), c = test(h, (i, o) => lum(x + o, i)); if (c) return c; }
    return null;
  };
  // Kamera starten; hört von selbst auf, wenn das Bild nicht mehr angezeigt wird. Liefert den Code oder null.
  const camera = async video => {
    const s = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } } });
    const stop = () => { s.getTracks().forEach(t => t.stop()); video.srcObject = null; };
    if (!video.isConnected) { stop(); return null; }
    video.srcObject = s; await video.play().catch(() => {});
    const c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true }); let before = null;
    while (video.isConnected && !document.hidden && s.active) {
      const vw = video.videoWidth, vh = video.videoHeight;
      if (vw) {
        // Nur der sichtbare mittlere Ausschnitt, höchstens 1280 Punkte breit
        const q = video.clientWidth / video.clientHeight || 1.5, sw = Math.min(vw, vh * q), sh = sw / q, k = Math.min(1, 1280 / sw); c.width = Math.round(sw * k); c.height = Math.round(sh * k);
        x.drawImage(video, (vw - sw) / 2, (vh - sh) / 2, sw, sh, 0, 0, c.width, c.height); const code = image(x.getImageData(0, 0, c.width, c.height));
        if (code && code === before) { stop(); return norm(code); } if (code) before = code;
      }
      await new Promise(r => setTimeout(r, 90));
    }
    stop(); return null;
  };
  return { valid, norm, image, camera, A, B, FIRST };
})();
