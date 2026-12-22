// Opens photos and clips, and decides on its own: which are sharp, which part of a clip to use,
// where to crop, which two match for the before/after, what room it is, where the faces are.
import { loadPhoto, bake } from './engine.js';

const mk = (w, h) => Object.assign(document.createElement('canvas'), { width: Math.max(1, Math.round(w)), height: Math.max(1, Math.round(h)) });
const copy = c => { const o = mk(c.width, c.height); o.getContext('2d').drawImage(c, 0, 0); return o; };
const wait = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('slow')), ms))]);

function gray(c, w, h) { const s = mk(w, h), x = s.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; x.drawImage(c, 0, 0, w, h); const d = x.getImageData(0, 0, w, h).data, g = new Float32Array(w * h); for (let i = 0; i < g.length; i++) g[i] = d[i * 4] * .3 + d[i * 4 + 1] * .59 + d[i * 4 + 2] * .11; return g; }
/** Sharp and well lit scores high; shaky, dark or washed out scores low. */
function quality(c) {
  const k = 256 / Math.max(c.width, c.height), w = Math.round(c.width * k), h = Math.round(c.height * k), g = gray(c, w, h); let s = 0, s2 = 0, m = 0, n = 0;
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x, l = 4 * g[i] - g[i - 1] - g[i + 1] - g[i - w] - g[i + w]; s += l; s2 += l * l; m += g[i]; n++; }
  m /= n; const sharp = Math.sqrt(s2 / n - (s / n) ** 2), light = Math.min(1, m / 70) * Math.min(1, (255 - m) / 40); return sharp * light;
}
const hash = c => { const g = gray(c, 9, 8), o = []; for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) o.push(g[y * 9 + x] > g[y * 9 + x + 1] ? 1 : 0); return o; };
const apart = (a, b) => a.reduce((n, v, i) => n + (v !== b[i]), 0);
/** Edge layout on a coarse grid, to find an old and a new shot taken from the same place. */
function layout(c) { const N = 24, g = gray(c, N, N), o = new Float32Array(N * N); let m = 0; for (let y = 1; y < N - 1; y++) for (let x = 1; x < N - 1; x++) { const i = y * N + x; m += o[i] = Math.hypot(g[i + 1] - g[i - 1], g[i + N] - g[i - N]); } m /= o.length; let e = 0; for (let i = 0; i < o.length; i++) { o[i] -= m; e += o[i] ** 2; } e = Math.sqrt(e) || 1; return o.map(v => v / e); }
const alike = (a, b) => a.reduce((n, v, i) => n + v * b[i], 0);
/** Where to centre the vertical crop of a wide picture: the 9:16 window holding the most detail. */
function focus(c) { const N = 64, g = gray(c, N, N), col = new Float32Array(N); for (let y = 1; y < N; y++) for (let x = 1; x < N; x++) col[x] += Math.abs(g[y * N + x] - g[y * N + x - 1]) + Math.abs(g[y * N + x] - g[(y - 1) * N + x]); const w = Math.min(N, Math.round(N * 9 / 16 / (c.width / c.height))); let best = -1, at = N / 2; for (let a = 0; a + w <= N; a++) { let s = 0; for (let i = a; i < a + w; i++) s += col[i]; s *= 1 - .25 * Math.abs((a + w / 2) / N - .5) * 2; if (s > best) { best = s; at = a + w / 2; } } return at / N; }

/* ---------- clips ---------- */
class Clip {
  static async open(file) {
    const c = new Clip(); c.file = file;
    try {
      const M = c.M = await import('./vendor/mediabunny.js'), inp = new M.Input({ formats: M.ALL_FORMATS, source: new M.BlobSource(file) }), tr = await inp.getPrimaryVideoTrack();
      if (!tr || !(await tr.canDecode())) throw new Error('codec');
      c.tr = tr; c.t0 = await tr.getFirstTimestamp(); c.dur = await tr.computeDuration() - c.t0; c.w = tr.displayWidth; c.h = tr.displayHeight;
    } catch { // let the phone's own player open it instead
      c.tr = null; const v = c.v = Object.assign(document.createElement('video'), { muted: true, playsInline: true, preload: 'auto', src: URL.createObjectURL(file) });
      await wait(new Promise((ok, no) => { v.onloadeddata = ok; v.onerror = () => no(new Error('video')); v.load(); }), 15000); if (!v.videoWidth) throw new Error('video');
      if (!isFinite(v.duration)) { v.currentTime = 1e7; await wait(new Promise(r => v.ondurationchange = r), 8000); } c.t0 = 0; c.dur = v.duration; c.w = v.videoWidth; c.h = v.videoHeight;
    }
    if (!(c.dur > .2)) throw new Error('empty'); return c;
  }
  size(short) { const k = Math.min(1, short / Math.min(this.w, this.h)); return { width: Math.round(this.w * k / 2) * 2, height: Math.round(this.h * k / 2) * 2 }; }
  async seek(t, s) { const v = this.v; if (Math.abs(v.currentTime - t) > .004) { const p = new Promise(r => v.onseeked = r); v.currentTime = Math.min(t, this.dur - .05); await wait(p, 6000); } const c = mk(s.width, s.height); c.getContext('2d').drawImage(v, 0, 0, s.width, s.height); return c; }
  async *grab(times, short) { const s = this.size(short); if (this.tr) { const sink = new this.M.CanvasSink(this.tr, { ...s, fit: 'fill' }); for await (const f of sink.canvasesAtTimestamps(times.map(t => t + this.t0))) yield f?.canvas || null; } else for (const t of times) yield this.seek(t, s); }
  /** Frames in order from `start`; call the result with seconds since then. */
  player(start, short) {
    const s = this.size(short); if (!this.tr) return { at: t => this.seek(start + t, s), end() {} };
    const it = new this.M.CanvasSink(this.tr, { ...s, fit: 'fill', poolSize: 4 }).canvases(this.t0 + start), next = async () => { const r = await it.next(); return r.done ? null : r.value; }; let cur = null, nxt = null, open = false;
    return { at: async t => { const T = this.t0 + start + t + .002; if (!open) { open = true; cur = await next(); nxt = await next(); } while (nxt && nxt.timestamp <= T) { cur = nxt; nxt = await next(); } return cur?.canvas; }, end: () => it.return?.() };
  }
}

let seq = 0;
/** File -> item. A clip is watched right away and its steadiest, clearest 4 seconds are kept. */
export async function open(file, role) {
  const p = { id: ++seq, role, blurs: [], heads: null, clip: null, start: 0 };
  const video = /^video\//.test(file.type) || /\.(mp4|mov|m4v|webm|3gp|mkv)$/i.test(file.name);
  if (video) {
    const c = p.clip = await Clip.open(file), n = Math.max(3, Math.min(26, Math.ceil(c.dur * 2))), ts = Array.from({ length: n }, (_, i) => c.dur * (i + .5) / n), q = []; let prev = null;
    for await (const f of c.grab(ts, 180)) { if (!f) { q.push(0); continue; } const g = gray(f, 32, 32); let mv = 0; if (prev) { for (let i = 0; i < g.length; i++) mv += Math.abs(g[i] - prev[i]); mv /= g.length; } prev = g; q.push(quality(f) / (1 + Math.max(0, mv - 14) / 14)); }
    const len = Math.min(4, c.dur), win = Math.max(1, Math.round(len / (c.dur / n))); let best = -1; for (let a = 0; a + win <= n; a++) { const s = q.slice(a, a + win).reduce((x, y) => x + y, 0) + Math.min(...q.slice(a, a + win)); if (s > best) { best = s; p.start = Math.max(0, Math.min(c.dur - len, ts[a] - c.dur / n / 2)); } }
    for await (const f of c.grab([p.start], 1080)) p.base = f && copy(f); if (!p.base) throw new Error('frame'); p.len = len;
  } else p.base = await loadPhoto(file);
  p.q = quality(p.base); p.hash = hash(p.base); p.lay = layout(p.base); p.focus = focus(p.base); return bake(p, !p.clip);
}

/* ---------- small vision model, on the phone ---------- */
let net = null; const slow = () => navigator.connection?.saveData || /2g/.test(navigator.connection?.effectiveType || '');
export const warm = () => net ||= slow() ? Promise.resolve(null) : (async () => {
  const ort = await import('./vendor/ort.js'), at = f => new URL('./vendor/' + f, import.meta.url).href; ort.env.logLevel = 'error'; ort.env.wasm.numThreads = 1; ort.env.wasm.wasmPaths = { mjs: at('ort-glue.js'), wasm: at('ort.wasm') };
  const load = async f => ort.InferenceSession.create(new Uint8Array(await (await fetch(at(f))).arrayBuffer()), { executionProviders: ['wasm'], logSeverityLevel: 3 }); return { ort, s: await load('yolox_nano.onnx'), face: await load('face.onnx') };
})().catch(e => (console.warn('vision off', e), null));
const NAMES = { 0: 'person', 56: 'chair', 57: 'couch', 59: 'bed', 60: 'table', 61: 'toilet', 62: 'tv', 68: 'microwave', 69: 'oven', 71: 'sink', 72: 'fridge' };
export async function see(c) {
  const n = await warm(); if (!n) return []; const S = 416, k = Math.min(S / c.width, S / c.height), s = mk(S, S), x = s.getContext('2d', { willReadFrequently: true }); x.fillStyle = 'rgb(114,114,114)'; x.fillRect(0, 0, S, S); x.imageSmoothingQuality = 'high'; x.drawImage(c, 0, 0, c.width * k, c.height * k);
  const d = x.getImageData(0, 0, S, S).data, N = S * S, t = new Float32Array(3 * N); for (let i = 0; i < N; i++) { t[i] = d[i * 4 + 2]; t[N + i] = d[i * 4 + 1]; t[2 * N + i] = d[i * 4]; }
  const o = Object.values(await n.s.run({ [n.s.inputNames[0]]: new n.ort.Tensor('float32', t, [1, 3, S, S]) }))[0].data, all = []; let i = 0;
  for (const st of [8, 16, 32]) for (let gy = 0; gy < S / st; gy++) for (let gx = 0; gx < S / st; gx++, i += 85) { if (o[i + 4] < .25) continue; for (const id in NAMES) { const p = o[i + 4] * o[i + 5 + +id]; if (p < .35) continue; const w = Math.exp(o[i + 2]) * st, h = Math.exp(o[i + 3]) * st; all.push({ k: NAMES[id], p, x: ((o[i] + gx) * st - w / 2) / k / c.width, y: ((o[i + 1] + gy) * st - h / 2) / k / c.height, w: w / k / c.width, h: h / k / c.height }); } }
  const iou = (a, b) => { const w = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x), h = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y); return w > 0 && h > 0 ? w * h / (a.w * a.h + b.w * b.h - w * h) : 0; };
  return all.sort((a, b) => b.p - a.p).filter((a, i, l) => !l.slice(0, i).some(b => b.k === a.k && !b.off && iou(a, b) > .45 && (a.off = 1)));
}
/** Faces inside one part of a picture (all numbers 0 to 1 of the whole picture). */
async function faceIn(n, c, r) {
  const w = 320, h = 240, s = mk(w, h), x = s.getContext('2d', { willReadFrequently: true }), sw = r.w * c.width, sh = r.h * c.height, k = Math.min(w / sw, h / sh); x.imageSmoothingQuality = 'high'; x.drawImage(c, r.x * c.width, r.y * c.height, sw, sh, 0, 0, sw * k, sh * k);
  const d = x.getImageData(0, 0, w, h).data, N = w * h, t = new Float32Array(3 * N); for (let i = 0; i < N; i++) for (let j = 0; j < 3; j++) t[j * N + i] = (d[i * 4 + j] - 127) / 128;
  const o = await n.face.run({ [n.face.inputNames[0]]: new n.ort.Tensor('float32', t, [1, 3, h, w]) }), v = Object.values(o), sc = v.find(a => a.dims[2] === 2).data, bx = v.find(a => a.dims[2] === 4).data, out = [];
  for (let i = 0; i < sc.length / 2; i++) if (sc[i * 2 + 1] > .7) { const [x0, y0, x1, y1] = bx.slice(i * 4, i * 4 + 4), fx = v => r.x + v * w / k / c.width, fy = v => r.y + v * h / k / c.height; out.push({ p: sc[i * 2 + 1], x: fx((x0 + x1) / 2), y: fy((y0 + y1) / 2), r: Math.max((x1 - x0) * w, (y1 - y0) * h) / k * .72 / Math.min(c.width, c.height) }); }
  return out;
}
/** Whole picture first, then a closer look at the top of each person, so small faces are not missed. */
async function heads(c) {
  const n = await warm(); if (!n) return []; const S = Math.min(c.width, c.height), all = await faceIn(n, c, { x: 0, y: 0, w: 1, h: 1 });
  for (const f of (await see(c)).filter(f => f.k === 'person').slice(0, 6)) { const x = Math.max(0, f.x - f.w * .15), y = Math.max(0, f.y - f.h * .08), w = Math.min(1 - x, f.w * 1.3), h = Math.min(1 - y, Math.max(f.h * .45, Math.min(f.h, f.w * c.width / c.height))); if (w * c.width > 24 && h * c.height > 24) all.push(...await faceIn(n, c, { x, y, w, h })); }
  return all.sort((a, b) => b.p - a.p).filter((a, i, l) => !l.slice(0, i).some(b => !b.off && Math.hypot((a.x - b.x) * c.width, (a.y - b.y) * c.height) < Math.max(a.r, b.r) * S * .9 && (a.off = 1)));
}
/** Only names a room when something in the picture settles it. */
export async function room(items) {
  const v = {}; for (const p of items.slice(0, 3)) for (const f of await see(p.base)) v[f.k] = Math.max(v[f.k] || 0, f.p);
  if (v.toilet > .45) return 'bathroom'; if (Math.max(v.oven || 0, v.fridge || 0, v.microwave || 0) > .5) return 'kitchen'; if (v.bed > .55) return 'bedroom'; if (v.couch > .6 || v.tv > .7) return 'hall'; return '';
}
export async function findHeads(p) {
  if (p.heads) return; p.heads = []; p.track = null; if (!(await warm())) return;
  if (!p.clip) { p.heads = await heads(p.base); return; }
  const n = Math.max(1, Math.round(p.len / .5)), ts = Array.from({ length: n }, (_, i) => p.start + p.len * i / n), tr = []; let i = 0; for await (const f of p.clip.grab(ts, 420)) { tr.push({ t: ts[i++] - p.start, h: f ? await heads(f) : [] }); }
  if (tr.some(a => a.h.length)) { p.track = tr; p.heads = tr[0].h.length ? tr[0].h : tr.find(a => a.h.length).h; }
}
/** Heads to hide at time t of a clip: every spot seen just before and after, a little larger. */
export const headsAt = (p, t) => (p.track || []).filter(a => Math.abs(a.t - t) <= .55).flatMap(a => a.h).map(h => ({ ...h, r: h.r * 1.2 }));

/* ---------- choosing ---------- */
function best(list, max) {
  const l = [...list].sort((a, b) => b.q * (b.clip ? 1.25 : 1) - a.q * (a.clip ? 1.25 : 1)), top = l[0]?.q || 1, keep = [];
  for (const p of l) { if (keep.length >= max) break; if (keep.length && p.q < top * .22) continue; if (keep.some(k => apart(k.hash, p.hash) <= 7)) continue; keep.push(p); }
  return list.filter(p => keep.includes(p)); // in the order he picked them
}
export function choose(items) {
  let B = best(items.filter(p => p.role === 'before'), 3), A = best(items.filter(p => p.role === 'after'), 4);
  if (B.length && A.length) { let m = -2, pair; for (const b of B) for (const a of A) { const s = alike(b.lay, a.lay) + (a === A[0] ? .04 : 0); if (s > m) { m = s; pair = [b, a]; } } B = [...B.filter(p => p !== pair[0]).sort((a, b) => b.q - a.q), pair[0]]; A = [pair[1], ...A.filter(p => p !== pair[1])]; }
  return [...B, ...A];
}
/** Reel colour that stands out against the tiles. */
export function colour(items) {
  const h = [0, 0, 0]; let grey = 0; for (const p of items) { const s = mk(40, 40), x = s.getContext('2d'); x.drawImage(p.base, 0, 0, 40, 40); const d = x.getImageData(0, 0, 40, 40).data; for (let i = 0; i < d.length; i += 4) { const [r, g, b] = [d[i], d[i + 1], d[i + 2]], M = Math.max(r, g, b), m = Math.min(r, g, b), c = M - m; if (c < 42) { grey++; continue; } h[M === r ? 0 : M === g ? 1 : 2] += c / 90; } }
  const t = h.indexOf(Math.max(...h)); return h[t] < grey * .22 ? 'chalk' : ['green', 'chalk', 'oxide'][t];
}
