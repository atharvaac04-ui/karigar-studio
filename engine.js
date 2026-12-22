// Reel engine: photos + facts -> beat-cut timeline -> frames -> MP4. Everything runs on the device.
import { ROOMS, TILES, HARD, cityIn } from './parse.js';
import { headsAt } from './media.js';
import { mix, SR, STYLES } from './music.js';

export const W = 1080, H = 1920, FPS = 30;
export const THEMES = {
  chalk: { hi: 'नीला', en: 'Blue', main: '#1539cf', deep: '#0d2590', ink: '#ffffff', hot: '#ffd21a', hotInk: '#10195a' },
  oxide: { hi: 'लाल', en: 'Red', main: '#a3231b', deep: '#6d130e', ink: '#ffffff', hot: '#ffe3a3', hotInk: '#5c0f0b' },
  green: { hi: 'हरा', en: 'Green', main: '#0b5a41', deep: '#063627', ink: '#ffffff', hot: '#f4c64e', hotInk: '#052e21' },
  stone: { hi: 'काला', en: 'Black', main: '#1c1c1e', deep: '#000000', ink: '#ffffff', hot: '#ff5a2b', hotInk: '#1a0700' }
};
const WORDS = {
  hi: { before: 'पहले', work: 'काम चालू', after: 'अब', area: 'एरिया', size: 'टाइल साइज़', tile: 'टाइल', days: 'समय', call: 'काम के लिए फ़ोन करें', karigar: 'टाइल कारीगर', d: n => n + ' दिन', u: { sqft: 'वर्ग फुट', gaj: 'गज', sqm: 'वर्ग मीटर' } },
  hl: { before: 'Pehle', work: 'Kaam chalu', after: 'Ab', area: 'Area', size: 'Tile size', tile: 'Tile', days: 'Samay', call: 'Kaam ke liye phone karein', karigar: 'Tile karigar', d: n => n + ' din', u: { sqft: 'sq ft', gaj: 'gaj', sqm: 'sq m' } },
  en: { before: 'Before', work: 'In progress', after: 'After', area: 'Area', size: 'Tile size', tile: 'Tile', days: 'Time', call: 'Call for tile work', karigar: 'Tile contractor', d: n => n + (n == 1 ? ' day' : ' days'), u: { sqft: 'sq ft', gaj: 'gaj', sqm: 'sq m' } }
};
export const label = (dict, id, lang) => dict[id] ? dict[id][lang] : id || '';
export const hardText = (job, lang) => job.hard.map(h => label(HARD, h, lang)).filter(Boolean);

/** Opening lines. Only offers a line whose facts are known. */
export function hooks(job, lang) {
  const r = label(ROOMS, job.room, lang) || { hi: 'काम', hl: 'kaam', en: 'job' }[lang], d = job.days, f = ROOMS[job.room]?.g === 'f';
  return ({
    hi: ['आख़िरी टाइल तक देखना', d && (job.room ? `${d} दिन में ${f ? 'नई' : 'नया'} ${r}` : `${d} दिन में काम पूरा`), job.room && `ये ${r} पहचानोगे?`, `पहले और अब, फ़र्क देखो`],
    hl: ['Aakhri tile tak dekhna', d && (job.room ? `${d} din mein ${f ? 'nayi' : 'naya'} ${r}` : `${d} din mein kaam poora`), job.room && `Ye ${r} pehchanoge?`, 'Pehle aur ab, fark dekho'],
    en: ['Wait for the last tile', d && (job.room ? `New ${r} in ${d} day${d == 1 ? '' : 's'}` : `Done in ${d} day${d == 1 ? '' : 's'}`), job.room && `Same ${r}. Really.`, 'Before and after, see it']
  })[lang].filter(Boolean);
}

/* ---------- photos ---------- */
const mk = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
export async function loadPhoto(blob) {
  let src;
  try { src = await createImageBitmap(blob, { imageOrientation: 'from-image' }); }
  catch { src = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('photo')); i.src = URL.createObjectURL(blob); }); }
  const w = src.width, h = src.height, k = Math.min(1, 1920 / Math.max(w, h) * (w > h ? 1.25 : 1)), c = mk(Math.round(w * k), Math.round(h * k));
  const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(src, 0, 0, c.width, c.height); src.close?.();
  return c;
}
/** Base photo -> photo used in the reel: light fix, then the blur spots burned in. */
export function bake(p, enhance) {
  const b = p.base, c = mk(b.width, b.height), x = c.getContext('2d', { willReadFrequently: false }); x.drawImage(b, 0, 0);
  if (enhance) {
    const s = mk(80, 80), sx = s.getContext('2d'); sx.drawImage(b, 0, 0, 80, 80);
    const d = sx.getImageData(0, 0, 80, 80).data, l = []; for (let i = 0; i < d.length; i += 4) l.push(d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11); l.sort((a, b) => a - b);
    const lo = Math.min(26, l[64] * .8), hi = Math.max(l[6336], 150), g = 250 / hi, mid = Math.min(1, Math.max(0, (l[3200] - lo) / (hi - lo))), gam = mid < .42 ? Math.max(.74, Math.log(.42) / Math.log(Math.max(mid, .1))) : 1;
    if (g > 1.03 || lo > 6 || gam < .97) {
      const lut = new Uint8ClampedArray(256).map((_, v) => 255 * Math.pow(Math.max(0, (v - lo) / (Math.min(255, hi * 1.02) - lo)), gam));
      const im = x.getImageData(0, 0, c.width, c.height), a = im.data; for (let i = 0; i < a.length; i += 4) { a[i] = lut[a[i]]; a[i + 1] = lut[a[i + 1]]; a[i + 2] = lut[a[i + 2]]; } x.putImageData(im, 0, 0);
    }
  }
  hide(c, p.blurs); p.out = p.still = c; return p;
}
/** Average each spot down to a few blocks, so nothing readable is left to recover. */
export function hide(c, spots) {
  const x = c.getContext('2d'), S = Math.min(c.width, c.height);
  for (const q of spots) {
    const r = q.r * S, cx = q.x * c.width, cy = q.y * c.height; let s = mk(Math.max(5, r | 0), Math.max(5, r | 0)); s.getContext('2d').drawImage(c, cx - r, cy - r, 2 * r, 2 * r, 0, 0, s.width, s.height);
    while (s.width > 10) { const t = mk(s.width >> 1, s.height >> 1), tx = t.getContext('2d'); tx.imageSmoothingQuality = 'high'; tx.drawImage(s, 0, 0, t.width, t.height); s = t; }
    x.save(); x.beginPath(); x.arc(cx, cy, r, 0, 7); x.clip(); x.fillStyle = '#888'; x.fillRect(cx - r, cy - r, 2 * r, 2 * r); x.imageSmoothingQuality = 'high'; x.drawImage(s, cx - r, cy - r, 2 * r, 2 * r); x.restore();
  }
}

/* ---------- timeline ---------- */
let bare = null; // plain cement, for a job with no old photo
function cement() { if (bare) return bare; const n = mk(54, 96), nx = n.getContext('2d'), im = nx.createImageData(54, 96); for (let i = 0; i < im.data.length; i += 4) { const v = 118 + Math.random() * 34; im.data.set([v, v * .97, v * .92, 255], i); } nx.putImageData(im, 0, 0); const c = mk(540, 960), x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(n, 0, 0, 540, 960); x.globalAlpha = .5; x.drawImage(n, -200, -300, 1400, 2400); return bare = { out: c, still: c, role: 'blank', focus: .5 }; }
export function plan(state) {
  const { photos, job, opts, voice } = state, beat = 60 / (STYLES[opts.music]?.bpm || 100), sc = [];
  const B = photos.filter(p => p.role === 'before'), A = photos.filter(p => p.role === 'after'), last = A.at(-1), add = (k, b, x) => sc.push({ k, b, ...x }), hard = hardText(job, opts.lang);
  if (!last) return null;
  add('hook', 4, { p: B[0] || cement(), tag: B.length ? 'before' : null });
  B.slice(1).forEach(p => add('shot', p.clip ? 4 : 3, { p, tag: 'before', hard: hard.shift() }));
  add('lay', 7, { from: sc.at(-1).p, p: A[0] });
  A.slice(1).forEach((p, i) => add('shot', 4, { p, tag: 'after', spec: !i, hard: i ? hard.shift() : null }));
  if (B.length) add('slide', 5, { a: B.at(-1), p: A[0] });
  if (state.me.name || state.me.firm || state.me.phone) add('card', 6, { p: A[0] }); // no details, no empty card
  const total = () => sc.reduce((a, s) => a + s.b, 0), vsec = voice ? voice.length / SR + 1.2 : 0;
  const lo = Math.ceil(Math.max(15, Math.min(vsec, 40)) / beat), hi = Math.max(lo, Math.floor(20 / beat));
  for (let i = 0; total() < lo; i++) sc[i % sc.length].b++;
  for (let i = 0, miss = 0; total() > hi && miss < sc.length; i++) { const s = sc[(sc.length - 1 - i % sc.length + sc.length) % sc.length], min = { lay: 6, hook: 3, card: 5, slide: 4, shot: 2 }[s.k]; if (s.b > min) { s.b--; miss = 0; } else miss++; }
  let t = 0; for (const s of sc) { s.t = t; s.d = s.b * beat; t += s.d; }
  const l = sc.find(s => s.k === 'lay');
  return { scenes: sc, dur: t, beat, lay: l ? { start: l.t, rows: 7, step: beat / 2, end: l.t + 4 * beat } : null };
}

/* ---------- drawing ---------- */
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), out3 = t => 1 - (1 - clamp(t)) ** 3, io = t => (t = clamp(t), t * t * (3 - 2 * t));
const back = t => { t = clamp(t) - 1; return 1 + 2.2 * t ** 3 + 1.2 * t * t; };
const DISP = '"Khand","Mukta","Noto Sans Devanagari",sans-serif', BODY = '"Mukta","Noto Sans Devanagari",sans-serif';

function cover(x, p, q, zoom = 1) { // wide pictures are framed on their busiest part and drift across it
  const c = p.out, s = Math.max(W / c.width, H / c.height) * zoom, w = c.width * s, h = c.height * s, room = w - W, wide = c.width / c.height > .8;
  const pan = wide ? (io(q) - .5) * Math.min(room, W * (p.clip ? .12 : .3)) : 0, at = clamp((p.focus ?? .5) * w - W / 2 + pan, 0, room);
  x.drawImage(c, -at, -(h - H) / 2, w, h);
}
const font = (x, s, f = DISP, w = 700) => x.font = `${w} ${s}px ${f}`;
function wrap(x, text, max) { const out = []; let l = ''; for (const w of text.split(' ')) { const n = l ? l + ' ' + w : w; if (l && x.measureText(n).width > max) { out.push(l); l = w; } else l = n; } if (l) out.push(l); return out; }
function lines(x, text, size, max, n, f) { for (; ; size -= 6) { font(x, size, f); const l = wrap(x, text, max); if ((l.length <= n && l.every(s => x.measureText(s).width <= max)) || size < 40) return { size, l: even(x, text, l, max) }; } }
/** Two-line text splits where the lines come out closest in length. */
function even(x, text, l, max) { if (l.length !== 2) return l; const w = text.split(' '); let best = l, m = 1e9; for (let i = 1; i < w.length; i++) { const a = [w.slice(0, i).join(' '), w.slice(i).join(' ')], k = Math.max(...a.map(s => x.measureText(s).width)); if (k < m && k <= max) { m = k; best = a; } } return best; }
/** A text block set like a laid tile. Returns its height. */
function plate(x, text, px, py, size, bg, fg, t = 1, f = DISP, w = 700, padX = .3) {
  font(x, size, f, w); const tw = x.measureText(text).width, bw = tw + size * padX * 2, bh = size * (f === DISP ? 1.18 : 1.5), k = back(t);
  if (t <= 0) return bh;
  x.save(); x.translate(px, py); x.globalAlpha *= clamp(t * 4); const s = 1 + (1 - k) * .28; x.translate(bw * .1, bh / 2); x.scale(s, s); x.translate(-bw * .1, -bh / 2);
  x.fillStyle = bg; x.fillRect(0, 0, bw, bh); x.fillStyle = fg; x.textBaseline = 'alphabetic'; x.textAlign = 'left'; x.fillText(text, size * padX, bh * (f === DISP ? .765 : .69)); x.restore(); return bh;
}
function shade(x, a, b, y0, y1) { const g = x.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, `rgba(0,0,0,${a})`); g.addColorStop(1, `rgba(0,0,0,${b})`); x.fillStyle = g; x.fillRect(0, Math.min(y0, y1), W, Math.abs(y1 - y0)); }
const X0 = 64, TOP = 250, BOT = 1500; // clear of the Instagram and WhatsApp buttons

function facts(state) {
  const { job, opts } = state, w = WORDS[opts.lang], o = [];
  if (job.area) o.push([job.area + ' ' + w.u[job.unit], w.area]);
  if (job.size) o.push([job.size, w.size]);
  if (job.tile) o.push([label(TILES, job.tile, opts.lang), w.tile]);
  if (job.days) o.push([w.d(job.days), w.days]);
  return o;
}
function spec(x, state, t, T) {
  const f = facts(state); if (!f.length) return;
  const g = 10, cw = (W - X0 * 2 - g) / 2, ch = 176, rows = Math.ceil(f.length / 2), y0 = BOT - rows * (ch + g);
  f.forEach(([v, l], i) => {
    const q = clamp((t - i * .12) / .32); if (q <= 0) return; const lone = f.length % 2 && i === f.length - 1, w = lone ? cw * 2 + g : cw, px = X0 + (i % 2) * (cw + g), py = y0 + (i >> 1) * (ch + g), s = 1 + (1 - back(q)) * .22;
    x.save(); x.globalAlpha = clamp(q * 3); x.translate(px + w / 2, py + ch / 2); x.scale(s, s); x.translate(-w / 2, -ch / 2);
    x.fillStyle = i % 3 ? T.main : T.hot; x.fillRect(0, 0, w, ch); x.fillStyle = i % 3 ? T.ink : T.hotInk; x.textAlign = 'left'; font(x, 34, BODY, 600); x.fillText(l, 28, 52); const z = lines(x, v, 96, w - 52, 1).size; font(x, z); x.fillText(v, 28, 138); x.restore();
  });
}
const tag = (x, state, k, t, T, py = TOP) => k && plate(x, WORDS[state.opts.lang][k], X0, py, 84, k === 'after' ? T.hot : '#ffffff', k === 'after' ? T.hotInk : '#14161c', t / .3);

function motif(x, T, t, y0) { // Athangudi-style floor behind the card
  const s = 180; x.save(); x.beginPath(); x.rect(0, y0, W, H - y0); x.clip(); x.fillStyle = T.main; x.fillRect(0, y0, W, H - y0); x.fillStyle = T.deep; x.globalAlpha = .55;
  for (let j = 0; y0 + j * s < H; j++) for (let i = 0; i < 6; i++) { x.save(); x.translate(i * s + s / 2, y0 + j * s + s / 2); for (let k = 0; k < 4; k++) { x.rotate(Math.PI / 2); x.beginPath(); x.moveTo(0, -12); x.quadraticCurveTo(34, -52, 0, -90); x.quadraticCurveTo(-34, -52, 0, -12); x.fill(); x.beginPath(); x.arc(90, 90, 30, 0, 7); x.fill(); } x.restore(); }
  x.restore();
}

export function draw(x, state, tl, time) {
  const T = THEMES[state.opts.theme], lang = state.opts.lang, w = WORDS[lang], { job, me } = state;
  time = clamp(time, 0, tl.dur - 1e-4); const s = tl.scenes.findLast(s => s.t <= time + 1e-6), t = time - s.t, q = t / s.d, cw = W / x.canvas.width;
  x.setTransform(1 / cw, 0, 0, 1 / cw, 0, 0); x.globalAlpha = 1; x.imageSmoothingQuality = 'medium'; x.fillStyle = '#111'; x.fillRect(0, 0, W, H);
  const punch = 1 + .07 * Math.exp(-t * 8), kb = 1.02 + .07 * q;
  if (s.k === 'hook') {
    cover(x, s.p, q, kb * punch); shade(x, .45, 0, 0, 620); shade(x, 0, .72, 760, H);
    tag(x, state, s.tag, 9, T);
    const h = lines(x, state.opts.hook || hooks(job, lang)[0], 190, W - X0 * 2 - 110, 3), ph = h.size * 1.18, y = BOT - h.l.length * (ph + 8);
    const sub = [label(ROOMS, job.room, lang), cityIn(job.city, lang)].filter(Boolean).join(' · '); if (sub) plate(x, sub, X0, y - 108, 60, '#ffffff', '#14161c', (t + .3) / .3, BODY, 700);
    h.l.forEach((l, i) => plate(x, l, X0, y + i * (ph + 8), h.size, i % 2 ? T.main : T.hot, i % 2 ? T.ink : T.hotInk, (t + .24 - i * .05) / .34, DISP, 700, .16));
  } else if (s.k === 'shot') {
    cover(x, s.p, q, kb * punch); shade(x, .42, 0, 0, 560); if (s.hard || s.spec) shade(x, 0, .6, 900, H);
    tag(x, state, s.tag, t, T);
    if (s.hard) { const h = lines(x, s.hard, 116, W - X0 * 2 - 80, 2), ph = h.size * 1.18; h.l.forEach((l, i) => plate(x, l, X0, BOT - (h.l.length - i) * (ph + 8), h.size, T.main, T.ink, (t - .15 - i * .1) / .3, DISP, 700, .22)); }
    if (s.spec) spec(x, state, t - .25, T);
  } else if (s.k === 'lay') {
    const L = tl.lay, laid = L.end - L.start, rows = L.rows, cols = 4, tw = W / cols, th = H / rows; cover(x, s.from, 1, 1.09);
    x.fillStyle = `rgba(0,0,0,${.3 * clamp(t / .4)})`; x.fillRect(0, 0, W, H);
    if (t < laid) {
      const img = tileSheet(s.p, x.canvas.width / W);
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
        const k = (t - r * L.step - c * L.step / 4) / .17; if (k <= 0) continue; const e = out3(k), z = 1.32 - .32 * e, y = H - (r + 1) * th, g = 5, a = clamp(k * 2.5);
        x.save(); x.globalAlpha = a; x.translate((c + .5) * tw, y + th / 2 - (1 - e) * 26); x.rotate((1 - e) * .07 * (c % 2 ? 1 : -1)); x.scale(z, z);
        if (e < .99) { x.fillStyle = 'rgba(0,0,0,.35)'; x.fillRect(-tw / 2 + 14 * (1 - e) * 2, -th / 2 + 40 * (1 - e) + 6, tw, th); }
        x.fillStyle = '#d9d6cf'; x.fillRect(-tw / 2, -th / 2, tw, th); const m = img.width / W;
        x.drawImage(img, (c * tw + g) * m, (y + g) * m, (tw - 2 * g) * m, (th - 2 * g) * m, -tw / 2 + g, -th / 2 + g, tw - 2 * g, th - 2 * g);
        x.fillStyle = 'rgba(255,255,255,.3)'; x.fillRect(-tw / 2 + g, -th / 2 + g, tw - 2 * g, 3); x.restore();
      }
      if (s.from.role === 'before') tag(x, state, s.from.role, 9, T);
    } else {
      const u = t - laid; cover(x, s.p, 0, 1 + .06 * io(u / (s.d - laid)) + .05 * Math.exp(-u * 7) - .0);
      const g = 5 * (1 - out3(u / .35)); if (g > .2) { x.fillStyle = '#d9d6cf'; for (let c = 1; c < cols; c++) x.fillRect(c * tw - g, 0, 2 * g, H); for (let r = 1; r < rows; r++) x.fillRect(0, r * th - g, W, 2 * g); }
      const sw = u / .7; if (sw < 1) { const sx = -700 + sw * (W + 1400), gr = x.createLinearGradient(sx - 260, 0, sx + 260, 180); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(.5, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, W, H); }
      x.fillStyle = `rgba(255,255,255,${.5 * Math.exp(-u * 9)})`; x.fillRect(0, 0, W, H); shade(x, .38, 0, 0, 560); shade(x, 0, .55, 900, H);
      tag(x, state, 'after', u, T); if (!tl.scenes.some(z => z.spec)) spec(x, state, u - .35, T);
    }
  } else if (s.k === 'slide') {
    const B = tl.beat, key = [[0, 1], [B * .6, .5], [B * 1.8, .14], [B * 3.1, .84], [s.d - .1, .5]]; let e = .5; for (let i = 1; i < key.length; i++) if (t <= key[i][0] || i === key.length - 1) { const [a, b] = [key[i - 1], key[i]]; e = a[1] + (b[1] - a[1]) * io((t - a[0]) / (b[0] - a[0])); break; }
    const cx = e * W, half = (p, l, r, k, right) => { x.save(); x.beginPath(); x.rect(l, 0, r - l, H); x.clip(); cover(x, p, .5, 1.03); shade(x, .42, 0, 0, 560); font(x, 84); tag(x, state, k, 9, T); x.restore(); };
    half(s.a, 0, cx, 'before');
    x.save(); x.beginPath(); x.rect(cx, 0, W - cx, H); x.clip(); cover(x, s.p, .5, 1.03); shade(x, .42, 0, 0, 560); font(x, 84); x.translate(W - X0 * 2 - x.measureText(w.after).width - 84 * .6, 0); tag(x, state, 'after', 9, T); x.restore();
    x.fillStyle = '#fff'; x.fillRect(cx - 5, 0, 10, H); x.beginPath(); x.arc(cx, 1040, 52, 0, 7); x.fill(); x.fillStyle = T.main; for (const d of [-1, 1]) { x.beginPath(); x.moveTo(cx + d * 36, 1040); x.lineTo(cx + d * 12, 1020); x.lineTo(cx + d * 12, 1060); x.fill(); }
  } else {
    const yb = 850, up = out3(t / .45); x.save(); x.beginPath(); x.rect(0, 0, W, yb + 4); x.clip(); x.translate(0, -(H - yb) * .46); cover(x, s.p, .5, 1.02 + .04 * q); x.restore();
    const y0 = H - (H - yb) * up; motif(x, T, t, y0); x.fillStyle = T.hot; x.fillRect(0, y0, W, 14);
    const a = i => (t - .3 - i * .13) / .32, inner = W - X0 * 2; let y = 940;
    const nm = me.name || me.firm; if (nm) { const n = lines(x, nm, 170, inner - 60, 2), bh = n.size * 1.18; n.l.forEach((l, i) => { plate(x, l, X0, y, n.size, '#ffffff', '#14161c', a(i), DISP, 700, .16); y += bh + 8; }); }
    const role = [me.firm && me.name ? me.firm : w.karigar, cityIn(me.city || job.city, lang)].filter(Boolean).join(' · '), rl = lines(x, role, 58, inner - 40, 1, BODY).size; plate(x, role, X0, y, rl, T.deep, T.ink, a(2), BODY, 600); y += rl * 1.5 + 54;
    font(x, 54, BODY, 600); x.globalAlpha = clamp(a(3)); x.fillStyle = T.ink; x.textAlign = 'left'; if (me.phone) x.fillText(w.call, X0, y + 40); x.globalAlpha = 1; y += 66;
    if (me.phone) { const ph = me.phone.replace(/^(\+91)?\s*(\d{5})\s*(\d{5})$/, (_, c, a, b) => a + ' ' + b), z = lines(x, ph, 200, inner - 70, 1).size, b = 1 + .025 * Math.exp(-((t % tl.beat) / tl.beat) * 5) * (t > 1 ? 1 : 0); x.save(); x.translate(X0, y); x.scale(b, b); plate(x, ph, 0, 0, z, T.hot, T.hotInk, a(4), DISP, 700, .17); x.restore(); }
  }
}
let sheet = {}; // the "after" frame at rest, cut into tiles
function tileSheet(p, k) { if (sheet.p === p.out && sheet.k === k) return sheet.c; const c = mk(Math.round(W * k), Math.round(H * k)), x = c.getContext('2d'); x.scale(k, k); x.imageSmoothingQuality = 'high'; cover(x, p, 0, 1.0); sheet = { p: p.out, k, c }; return c; }

export async function fonts(state) {
  const s = 'कखगटाइल रीAz09' + (state ? JSON.stringify([state.me, state.job, state.opts.hook]) : '');
  await Promise.race([Promise.all([`700 90px "Khand"`, `600 40px "Mukta"`, `700 40px "Mukta"`].map(f => document.fonts.load(f, s))).catch(() => 0), new Promise(r => setTimeout(r, 6000))]);
}
export const soundtrack = (state, tl) => mix(state.opts.music, tl, state.voice);

/* ---------- export ---------- */
export async function exportMp4(state, { onProgress = () => {}, signal, canvas } = {}) {
  if (typeof VideoEncoder === 'undefined') throw new Error('no-encoder');
  const M = await import('./vendor/mediabunny.js'); await fonts(state);
  const tl = plan(state), sizes = (navigator.deviceMemory || 8) <= 3 ? [[720, 5e6]] : [[1080, 9e6], [720, 5e6]]; let pick;
  for (const [w, br] of sizes) if (await M.canEncodeVideo('avc', { width: w, height: w * 16 / 9, bitrate: br })) { pick = [w, br]; break; }
  if (!pick) throw new Error('no-encoder');
  if (!(await M.canEncodeAudio('aac', { numberOfChannels: 2, sampleRate: SR, bitrate: 128e3 }))) (await import('./vendor/aac.js')).registerAacEncoder();
  const cv = canvas || mk(1, 1); cv.width = pick[0]; cv.height = pick[0] * 16 / 9; const x = cv.getContext('2d', { alpha: false });
  const target = new M.BufferTarget(), out = new M.Output({ format: new M.Mp4OutputFormat({ fastStart: 'in-memory' }), target });
  const v = new M.CanvasSource(cv, { codec: 'avc', bitrate: Math.min(pick[1], Math.round(14.2e6 * 8 / tl.dur - 128e3)), keyFrameInterval: 2 }) /* keeps the file under 15 MB */, a = new M.AudioBufferSource({ codec: 'aac', bitrate: 128e3 });
  out.addVideoTrack(v, { frameRate: FPS }); out.addAudioTrack(a); await out.start();
  const [L, R] = soundtrack(state, tl), ab = new AudioBuffer({ length: L.length, numberOfChannels: 2, sampleRate: SR }); ab.copyToChannel(L, 0); ab.copyToChannel(R, 1);
  await a.add(ab); a.close();
  const n = Math.round(tl.dur * FPS); let tick = performance.now(), sc = null, run = null; state.photos.forEach(p => p.out = p.still);
  for (let i = 0; i < n; i++) {
    if (signal?.aborted) { run?.end(); await out.cancel(); throw new Error('stopped'); }
    const s = tl.scenes.findLast(s => s.t <= i / FPS + 1e-6);
    if (s !== sc) { run?.end(); if (sc) sc.p.out = sc.p.still; sc = s; run = s.p.clip && ['hook', 'shot', 'lay'].includes(s.k) ? s.p.clip.player(s.p.start, pick[0] > 720 ? 1080 : 720) : null; }
    if (run) { const t = i / FPS - (s.k === 'lay' ? tl.lay.end : s.t); if (t >= 0) { let f = await run.at(Math.min(t, s.p.len - .05)).catch(() => null); if (f) { const h = state.hideFaces === false ? [] : headsAt(s.p, t); if (h.length) { const o = mk(f.width, f.height); o.getContext('2d').drawImage(f, 0, 0); hide(o, h); f = o; } s.p.out = f; } } }
    draw(x, state, tl, i / FPS); await v.add(i / FPS, 1 / FPS);
    if (performance.now() - tick > 60) { onProgress(i / n); await new Promise(r => setTimeout(r)); tick = performance.now(); }
  }
  run?.end(); if (sc) sc.p.out = sc.p.still;
  v.close(); await out.finalize(); onProgress(1);
  return { blob: new Blob([target.buffer], { type: 'video/mp4' }), dur: tl.dur, width: pick[0] };
}

/* ---------- caption: only facts that were given ---------- */
export function caption(state, lang) {
  const { job, me } = state, w = WORDS[lang], room = label(ROOMS, job.room, lang), city = cityIn(job.city || me.city, lang), hard = hardText(job, lang), tile = [job.size, label(TILES, job.tile, lang)].filter(Boolean).join(' '), area = job.area && job.area + ' ' + w.u[job.unit], o = [];
  const head = { hi: [room || 'टाइल का काम', 'पहले और अब।'], hl: [room ? room[0].toUpperCase() + room.slice(1) : 'Tile ka kaam', 'pehle aur ab.'], en: [room ? room[0].toUpperCase() + room.slice(1) : 'Tile work', 'before and after.'] }[lang];
  o.push(head.join(lang === 'en' ? ', ' : ': ') + (city ? ' 📍 ' + city : ''), '');
  if (area) o.push(`▪️ ${w.area}: ${area}`); if (tile) o.push(`▪️ ${w.tile}: ${tile}`); if (job.days) o.push(`▪️ ${w.days}: ${w.d(job.days)}`); hard.forEach(h => o.push('▪️ ' + h));
  if (o.at(-1) !== '') o.push('');
  const who = [me.name, me.firm].filter(Boolean).join(', '); if (me.phone) o.push(`📞 ${w.call}: ${[who, me.phone].filter(Boolean).join(' ')}`, ''); else if (who) o.push(who, '');
  const h = ['#tilework', '#tilekarigar', lang === 'hi' ? '#टाइलकारीगर' : '#beforeandafter', ROOMS[job.room] && `#${ROOMS[job.room].en.replace(/\s/g, '')}tiles`, city && '#' + cityIn(city, 'en').replace(/[^\p{L}\p{M}\p{N}]/gu, '')]; o.push(h.filter(Boolean).join(' '));
  return o.join('\n');
}
