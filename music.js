// Original soundtrack, synthesised on the phone: no licence, no download.
export const SR = 48000;
const TAU = Math.PI * 2;
const buf = s => new Float32Array(Math.ceil(s * SR));
let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647 * 2 - 1;

const make = {
  ge() { const b = buf(.55); let p = 0; for (let i = 0; i < b.length; i++) { const t = i / SR; p += TAU * (58 + 70 * Math.exp(-t * 26) + 9 * Math.sin(Math.min(t * 9, 1.6))) / SR; b[i] = Math.sin(p) * Math.exp(-t * 7.5) * .95 + rnd() * .12 * Math.exp(-t * 260); } return b; },
  na() { const b = buf(.3); [[392, 1, 15], [787, .7, 19], [1181, .42, 25], [1590, .2, 32]].forEach(([f, g, d]) => { for (let i = 0; i < b.length; i++) { const t = i / SR; b[i] += Math.sin(TAU * f * t) * g * .4 * Math.exp(-t * d); } }); for (let i = 0; i < 700; i++) b[i] += rnd() * .5 * Math.exp(-i / 90); return b; },
  ti() { const b = buf(.09); let l = 0; for (let i = 0; i < b.length; i++) { const t = i / SR, n = rnd(); l += (n - l) * .35; b[i] = (n - l) * .55 * Math.exp(-t * 85) + Math.sin(TAU * 610 * t) * .3 * Math.exp(-t * 70); } return b; },
  sh() { const b = buf(.07); let l = 0; for (let i = 0; i < b.length; i++) { const t = i / SR, n = rnd(); l += (n - l) * .6; b[i] = (n - l) * Math.min(1, t * 260) * Math.exp(-t * 60); } return b; },
  clap() { const b = buf(.24); let l = 0, h = 0; for (let i = 0; i < b.length; i++) { const t = i / SR, n = rnd(); l += (n - l) * .28; h += (l - h) * .06; const e = [0, .011, .023].reduce((a, o) => a + (t >= o ? Math.exp(-(t - o) * 130) : 0), 0) * .5 + (t > .023 ? Math.exp(-(t - .023) * 22) * .6 : 0); b[i] = (l - h) * e * 1.5; } return b; },
  tile() { const b = buf(.16); [[1870, .5, 48], [2790, .38, 60], [4310, .24, 85], [260, .7, 42]].forEach(([f, g, d]) => { for (let i = 0; i < b.length; i++) { const t = i / SR; b[i] += Math.sin(TAU * f * t + g) * g * Math.exp(-t * d); } }); return b; },
  boom() { const b = buf(1.9); let p = 0, l = 0; for (let i = 0; i < b.length; i++) { const t = i / SR, n = rnd(); p += TAU * (40 + 95 * Math.exp(-t * 15)) / SR; l += (n - l) * .7; b[i] = Math.sin(p) * Math.exp(-t * 3.3) + (n - l) * .34 * Math.exp(-t * 2.7); } return b; }
};
function pluck(f, len, bright) {
  const b = buf(len), N = Math.round(SR / f), r = new Float32Array(N); let l = 0;
  for (let i = 0; i < N; i++) { l += (rnd() - l) * bright; r[i] = l; }
  let m = 0; for (const v of r) m = Math.max(m, Math.abs(v)); for (let i = 0; i < N; i++) r[i] /= m;
  const damp = .4985 - .0009 * (f / 440);
  for (let i = 0; i < b.length; i++) { const k = i % N, v = r[k]; b[i] = v * Math.min(1, (b.length - i) / 2400); r[k] = (v + r[(k + 1) % N]) * damp; }
  return b;
}
const hits = {}; const hit = k => hits[k] ||= make[k]();
const plucks = {}; const note = (semi, len = 1.3, br = .5) => plucks[semi + '/' + len + '/' + br] ||= pluck(293.66 * 2 ** (semi / 12), len, br);

export const STYLES = {
  dhol: { bpm: 100, hi: 'ढोलक', en: 'Dholak' },
  santoor: { bpm: 92, hi: 'संतूर', en: 'Santoor' },
  bazaar: { bpm: 116, hi: 'बाज़ार', en: 'Bazaar' }
};
// Bhupali-family phrases in semitones from Sa; null = rest. One entry per half beat, 8 beats a phrase.
const TUNES = {
  dhol: [0, null, 4, 7, 9, null, 7, 4, 2, null, 4, 2, 0, null, -3, null, 0, 2, 4, null, 7, 9, 12, null, 9, 7, 4, 2, 0, null, null, null],
  santoor: [7, 9, 12, null, 9, 7, 4, null, 2, 4, 7, null, 4, 2, 0, null, 12, null, 9, 12, 14, null, 12, 9, 7, null, 9, 7, 4, 2, 0, null],
  bazaar: [0, 0, 4, null, 7, 7, 4, null, 9, null, 7, 4, 2, 4, 0, null, 12, 12, 9, null, 7, 9, 4, null, 2, 4, 2, null, 0, null, 0, null]
};
const KIT = { // half-beat grid of an 8-beat bar
  dhol: { ge: '1001010010010100', na: '0010001000100010', ti: '0101010101010101', clap: '0000000000000010', sh: '0' },
  santoor: { ge: '1000000010000000', na: '0000100000001000', ti: '0', clap: '0', sh: '0010001000100010' },
  bazaar: { ge: '1000100010001000', na: '0110011001100110', ti: '1010101010101010', clap: '0010001000100010', sh: '1111111111111111' }
};

/** Mix the whole track. tl: {dur, beat, lay:{start,rows,step,end}|null, card}. voice: Float32Array at SR or null. */
export function mix(style, tl, voice, voiceAt = .25) {
  seed = 11;
  const n = Math.ceil(tl.dur * SR), L = new Float32Array(n), R = new Float32Array(n), B = tl.beat;
  const put = (b, t, g = 1, pan = 0) => { const o = Math.round(t * SR), gl = g * Math.min(1, 1 - pan), gr = g * Math.min(1, 1 + pan); for (let i = Math.max(0, -o), e = Math.min(b.length, n - o); i < e; i++) { L[o + i] += b[i] * gl; R[o + i] += b[i] * gr; } };
  if (style !== 'none') {
    const kit = KIT[style], tune = TUNES[style], lay = tl.lay, end = tl.dur - B * 2;
    const quiet = t => lay && t > lay.start - .01 && t < lay.end - .01;
    for (let i = 0; i * B / 2 < end; i++) {
      const t = i * B / 2, k = i % 16;
      if (!quiet(t)) {
        const full = !lay || t >= lay.end - .01 ? 1 : .8;
        for (const [h, g, p] of [['ge', .85, 0], ['na', .42, .12], ['ti', .16, -.25], ['clap', .4, .1], ['sh', .14, .3]]) if (kit[h][k % kit[h].length] === '1') put(hit(h), t, g * full, p);
      }
      const s = tune[i % 32];
      if (s !== null && !(quiet(t) && t > lay.start + B)) { const br = style === 'santoor' ? .75 : .45; put(note(s, 1.3, br), t, .3, .22); put(note(s, 1.3, br), t + B * .75, .09, -.6); if (style === 'santoor') put(note(s + 12, 1.3, br), t + B / 4, .1, -.3); }
      if (i % 8 === 0) put(note(-12, 3, .2), t, .34, -.2), put(note(-5, 3, .2), t + B, .2, .2);
    }
    if (lay) { // swell under the tiles, then the hit
      let l = 0; const a = Math.round(lay.start * SR), e = Math.min(n, Math.round(lay.end * SR));
      for (let i = a; i < e; i++) { const q = (i - a) / (e - a), x = rnd(); l += (x - l) * (.06 + .5 * q); const v = l * .22 * q * q; L[i] += v; R[i] += v * .8; }
    }
    put(hit('ge'), end, .9); put(hit('boom'), end, .5); [0, 7, 12].forEach((s, i) => put(note(s, 3, .5), end + i * .03, .3, (i - 1) * .3));
  }
  if (tl.lay) { for (let r = 0; r < tl.lay.rows; r++) for (let c = 0; c < 4; c++) put(hit('tile'), tl.lay.start + r * tl.lay.step + c * tl.lay.step / 4 + .1, c ? .2 : .42, (c - 1.5) * .3); if (style !== 'none') put(hit('boom'), tl.lay.end, .75); }
  if (voice) { // duck music under the voice
    let pk = 0; for (const v of voice) pk = Math.max(pk, Math.abs(v)); const g = pk > .001 ? Math.min(12, .85 / pk) : 0, o = Math.round(voiceAt * SR), f = SR * .25, e = Math.min(n, o + voice.length);
    for (let i = 0; i < n; i++) { const w = Math.max(0, Math.min(1, (i - o + f) / f, (e + f - i) / f)), d = 1 - .74 * w; L[i] *= d; R[i] *= d; if (i >= o && i < e) { const v = voice[i - o] * g; L[i] += v; R[i] += v; } }
  }
  const fade = SR * .5;
  for (let i = 0; i < n; i++) { const f = Math.min(1, (n - i) / fade); L[i] = Math.tanh(L[i] * 1.05) * .92 * f; R[i] = Math.tanh(R[i] * 1.05) * .92 * f; }
  return [L, R];
}
