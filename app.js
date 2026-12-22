import { parseJob, ROOMS, TILES, HARD } from './parse.js';
import { SR, STYLES } from './music.js';
import * as E from './engine.js';

const $ = id => document.getElementById(id), hosted = !window.claude?.use;
const el = (tag, o = {}, ...kids) => { const e = Object.assign(document.createElement(tag), o); e.append(...kids); return e; };
const svg = d => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('class', 'i'); const p = document.createElementNS(s.namespaceURI, 'path'); p.setAttribute('d', d); s.append(p); return s; };

/* ---------- words on the page ---------- */
const EN = {
  fieldLink: 'Field log', h1: 'Site photos in, reel out', sub: 'Add 3 to 6 photos and talk about the job. A before-and-after reel with music gets made right here on your phone.', pick: 'Choose photos', private: 'Your photos and video never leave your phone.', micPriv: 'The Speak button uses an online service to turn speech into text.', sampleNote: 'Sample: these photos are computer-made, not from a real site.',
  t1: 'Sort the photos', p1: 'Mark each photo as before, in progress or finished. If a face or house number shows, tap the photo to blur it.', enhance: 'Fix the light on every photo',
  t2: 'Talk about the job', p2: 'Room, tile, size, area, city, how many days, and what was hard. Anything you don’t say stays out of the reel.', sayP: 'Example: A bathroom in Raipur, 120 square feet, 2 by 4 vitrified tiles, old tiles removed, took 4 days.',
  room: 'Room', tile: 'Tile', size: 'Tile size', area: 'Area', city: 'City', days: 'How many days', hard: 'What was hard (up to two)', vt: 'Put your own voice in the reel (optional)', vfile: 'Choose a voice note', vdel: 'Remove', vn: 'A WhatsApp voice note works too. The music drops under your voice.',
  t3: 'Your card', p3: 'This closes the reel. Fill it once and it is remembered on this phone.', name: 'Name', phone: 'Phone number', firm: 'Business name (if any)', mcity: 'City',
  t4: 'Reel style', olang: 'Reel language', ohook: 'First line', hookP: 'Or write your own', otheme: 'Colour', omusic: 'Music',
  t5: 'Make the reel', p5: 'You get a 15 to 20 second video. Keep this page open while it is made.', make: 'Make reel', stop: 'Stop', capT: 'Caption', copy: 'Copy caption',
  t6: 'Add to the field test', p6: 'Five questions, all optional. Nothing is saved without the contractor’s yes, and the phone number is never saved.', lProduct: 'Adhesive used', lSurface: 'Laid on', lWater: 'Water per bag (litres)', lTime: 'Time of day', lProblem: 'Any problem', lOk: 'I told the contractor what is saved, and he said yes', lSave: 'Save to the log',
  fT: 'Field test', goalN: 'Goal: 3 of 5 contractors post without being chased. If fewer do, write down why. That is a result too.', fAdd: 'Add an entry by hand', fCsv: 'Download CSV', fCopy: 'Copy results', bT: 'Tap whatever should be hidden', bS: 'Circle size', undo: 'Undo', ok: 'Done'
};
const HI = {}; document.querySelectorAll('[data-i]').forEach(e => HI[e.dataset.i] = e.textContent);
Object.assign(HI, { sayP: 'जैसे: रायपुर में बाथरूम का काम, एक सौ बीस स्क्वायर फीट, दो बाय चार विट्रिफाइड टाइल, पुरानी टाइल हटाई, चार दिन लगे।', hookP: 'या अपनी लाइन लिखिए' });
const MSG = {
  hi: { before: 'पहले', work: 'काम चालू', after: 'पूरा काम', left: 'आगे लाएं', right: 'पीछे करें', del: 'हटाएं', blur: 'धुंधला', add: 'और फ़ोटो जोड़ें', first: 'यहाँ दबाकर 3 से 6 फ़ोटो चुनें', max: 'एक रील में 8 फ़ोटो तक ही आती हैं।', badPhoto: 'यह फ़ोटो नहीं खुली, दूसरी चुनिए: ', noAfter: 'किसी एक फ़ोटो को "पूरा काम" चुनिए, नहीं तो आख़िरी फ़ोटो वही मानी जाएगी।',
    talk: 'बोलिए', stopTalk: 'बस, हो गया', hear: 'सुन रहा हूँ…', noMic: 'यहाँ माइक नहीं चल रहा। नीचे दबाइए और कीबोर्ड का माइक इस्तेमाल कीजिए।', micNo: 'माइक की इजाज़त नहीं मिली। नीचे लिख दीजिए या कीबोर्ड का माइक दबाइए।', nothing: 'नहीं बताया', none: 'नहीं बताया',
    rec: 'रिकॉर्ड करें', recStop: 'रोकें', recOk: s => `${s} सेकंड की आवाज़ रील में जाएगी।`, recBad: 'यह आवाज़ नहीं खुली। दूसरी फ़ाइल चुनिए या यहीं रिकॉर्ड कीजिए।', recCut: 'आवाज़ 35 सेकंड तक ही जाएगी।',
    need: 'पहले कम से कम 2 फ़ोटो चुनिए।', making: p => `रील बन रही है: ${p}%`, ready: (s, mb) => `रील तैयार है: ${s} सेकंड, ${mb} MB.`, noEnc: 'यह ब्राउज़र वीडियो नहीं बना सकता। यही लिंक नए Chrome या Safari में खोलिए।', fail: 'रील नहीं बन पाई। दोबारा कोशिश कीजिए; फिर भी न बने तो कम फ़ोटो रखिए।', stopped: 'रोक दिया।', share: 'WhatsApp या Instagram पर भेजें', save: 'वीडियो सेव करें', saved: 'सेव हो गई। अब WhatsApp स्टेटस या Instagram में लगाइए।', noSave: 'यहाँ फ़ाइल सेव नहीं हो सकती। यह पेज Chrome में खोलिए।', declined: 'सेव नहीं हुई। चाहें तो दोबारा दबाइए।', copied: 'कॉपी हो गया', copyNo: 'कॉपी नहीं हुआ। लिखा हुआ दबाकर रखिए और कॉपी कीजिए।', stale: 'आपने कुछ बदला है। नई रील के लिए दोबारा बनाइए।', none1: 'बिना गाने के',
    ask: 'पहले कारीगर की हाँ वाला निशान लगाइए।', logged: 'लॉग में जुड़ गया।', logNo: 'सेव नहीं हुआ। दोबारा कोशिश कीजिए।', where: { db: 'यह लॉग आपके इस पेज के साथ सेव रहता है।', local: 'यह लॉग सिर्फ़ इसी फ़ोन में सेव है। बीच-बीच में CSV निकालते रहिए।', wait: 'लॉग खुल रहा है…' },
    n: ['कारीगर', 'रील बनीं', 'पोस्ट हुईं', 'पूछताछ आई', 'औसत समय'], goal: (a, b) => `${b} में से ${a} ने बिना याद दिलाए पोस्ट किया`, empty: 'अभी कोई एंट्री नहीं। रील बनाकर "फ़ील्ड टेस्ट में जोड़ें" दबाइए।',
    f: { name: 'कारीगर', posted: 'पोस्ट किया?', again: 'दोबारा बनाएगा?', enq: 'कितनी पूछताछ', product: 'एडहेसिव', why: 'यही क्यों लगाता है', note: 'उसने क्या कहा / वजह' }, posted: { '': 'पता नहीं', self: 'हाँ, ख़ुद से', chased: 'हाँ, याद दिलाने पर', no: 'नहीं' }, yn: { '': 'पता नहीं', yes: 'हाँ', no: 'नहीं' }, delRec: 'एंट्री हटाएं', sure: 'पक्का हटाएं?', min: 'मिनट', surf: ['', 'सीमेंट प्लास्टर', 'पुरानी टाइल', 'कंक्रीट', 'जिप्सम / बोर्ड', 'और कुछ'], tm: ['', 'सुबह', 'दोपहर', 'शाम', 'रात'] },
  en: { before: 'Before', work: 'In progress', after: 'Finished', left: 'Move earlier', right: 'Move later', del: 'Remove', blur: 'Blur', add: 'Add more photos', first: 'Tap here to choose 3 to 6 photos', max: 'A reel holds up to 8 photos.', badPhoto: 'This photo would not open, choose another: ', noAfter: 'Mark one photo as finished, or the last photo is treated as it.',
    talk: 'Speak', stopTalk: 'Done talking', hear: 'Listening…', noMic: 'The mic does not work here. Tap the box below and use your keyboard’s mic.', micNo: 'Mic permission was refused. Type below or use your keyboard’s mic.', nothing: 'not said', none: 'Not said',
    rec: 'Record', recStop: 'Stop', recOk: s => `${s} seconds of voice will be in the reel.`, recBad: 'This audio would not open. Choose another file or record it here.', recCut: 'Voice is cut at 35 seconds.',
    need: 'Choose at least 2 photos first.', making: p => `Making the reel: ${p}%`, ready: (s, mb) => `Reel ready: ${s} seconds, ${mb} MB.`, noEnc: 'This browser cannot make video. Open the same link in a current Chrome or Safari.', fail: 'The reel could not be made. Try again; if it still fails, use fewer photos.', stopped: 'Stopped.', share: 'Send to WhatsApp or Instagram', save: 'Save video', saved: 'Saved. Now post it to WhatsApp status or Instagram.', noSave: 'Files cannot be saved here. Open this page in Chrome.', declined: 'Not saved. Tap again if you want it.', copied: 'Copied', copyNo: 'Could not copy. Press and hold the text to copy it.', stale: 'You changed something. Make it again for a new reel.', none1: 'No music',
    ask: 'Tick the box that says he agreed first.', logged: 'Added to the log.', logNo: 'Not saved. Try again.', where: { db: 'This log is saved with this page, on your account.', local: 'This log is saved on this phone only. Download the CSV now and then.', wait: 'Opening the log…' },
    n: ['Contractors', 'Reels made', 'Posted', 'Enquiries', 'Typical time'], goal: (a, b) => `${a} of ${b} posted without a reminder`, empty: 'No entries yet. Make a reel, then use “Add to the field test”.',
    f: { name: 'Contractor', posted: 'Posted it?', again: 'Would do it again?', enq: 'Enquiries', product: 'Adhesive', why: 'Why he uses it', note: 'What he said / reason' }, posted: { '': 'Not known', self: 'Yes, on his own', chased: 'Yes, after a reminder', no: 'No' }, yn: { '': 'Not known', yes: 'Yes', no: 'No' }, delRec: 'Delete entry', sure: 'Really delete?', min: 'min', surf: ['', 'Cement plaster', 'Old tile', 'Concrete', 'Gypsum / board', 'Something else'], tm: ['', 'Morning', 'Afternoon', 'Evening', 'Night'] }
};

/* ---------- state ---------- */
const store = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private window: carry on */ } } };
const blank = () => ({ room: '', tile: '', size: '', area: '', unit: 'sqft', city: '', days: '', hard: [] });
const S = { ui: 'hi', photos: [], job: blank(), me: { name: '', phone: '', firm: '', city: '' }, opts: { lang: 'hi', theme: 'chalk', music: 'dhol', hook: '' }, enhance: true, voice: null, say: '', capLang: 'hi', t0: 0 };
let sample = null, tl = null, reel = null, seq = 0;
const M = () => MSG[S.ui], T = k => (S.ui === 'hi' ? HI : EN)[k] ?? HI[k];
const saveDraft = () => { const d = { ui: S.ui, me: S.me, opts: S.opts, enhance: S.enhance }; store.set('ks.me', d); window.claude?.hot?.snapshot?.(() => ({ ...d, say: S.say, job: S.job })); };
const hasJob = () => S.job.room || S.job.tile || S.job.size || S.job.area || S.job.city || S.job.days || S.job.hard.length;
/** What the preview shows: the person's own work, or the labelled sample until there are photos. */
const view = () => S.photos.length ? S : { ...S, photos: sample?.photos || [], job: hasJob() ? S.job : sample?.job || blank(), me: S.me.name || S.me.phone ? S.me : sample?.me || S.me };

/* ---------- preview ---------- */
const cv = $('cv'), cx = cv.getContext('2d', { alpha: false }), calm = matchMedia('(prefers-reduced-motion:reduce)');
let pos = 0, playing = false, ac = null, node = null, t0 = 0, silent = false, mixDirty = true, abuf = null, raf = 0, timer = 0;
function paint() { if (!tl) return; E.draw(cx, view(), tl, pos); $('seek').value = pos / tl.dur * 1000; const s = Math.floor(pos); $('clock').textContent = `0:${String(s).padStart(2, '0')} / 0:${String(Math.round(tl.dur)).padStart(2, '0')}`; }
function loop() { if (!playing) return; pos = (silent ? performance.now() / 1000 : ac.currentTime) - t0; if (pos >= tl.dur) { if (silent) { t0 += tl.dur; pos = 0; } else { stopPlay(); pos = 0; } } paint(); if (playing) raf = requestAnimationFrame(loop); }
function stopPlay() { playing = false; cancelAnimationFrame(raf); try { node?.stop(); } catch { /* already ended */ } node = null; $('phone').classList.remove('on'); }
function startSilent() { if (calm.matches || !tl) return; silent = true; playing = true; t0 = performance.now() / 1000 - pos; loop(); }
async function playLoud() {
  if (!tl) return; if (playing && !silent) return stopPlay();
  const from = silent ? 0 : pos; stopPlay(); ac ||= new AudioContext({ sampleRate: SR }); await ac.resume();
  if (mixDirty || !abuf) { const [L, R] = E.soundtrack(view(), tl); abuf = ac.createBuffer(2, L.length, SR); abuf.copyToChannel(L, 0); abuf.copyToChannel(R, 1); mixDirty = false; }
  node = ac.createBufferSource(); node.buffer = abuf; node.connect(ac.destination); node.start(0, from); t0 = ac.currentTime - from; silent = false; playing = true; $('phone').classList.add('on'); loop();
}
$('play').onclick = playLoud;
$('seek').oninput = e => { const loud = playing && !silent; stopPlay(); silent = false; pos = e.target.value / 1000 * (tl?.dur || 0); paint(); if (loud) return; };
/** Something changed: re-plan and redraw. */
function refresh(rebake) {
  clearTimeout(timer); timer = setTimeout(async () => {
    const v = view(); if (rebake) v.photos.forEach(p => E.bake(p, S.enhance)); if (!v.photos.length) return;
    const quiet = playing && silent; stopPlay(); tl = E.plan(v); mixDirty = true; pos = Math.min(pos, tl.dur - .05); paint(); $('sampleNote').hidden = !!S.photos.length;
    await E.fonts(v); paint(); if (quiet) startSilent();
  }, 120);
  if (reel) { $('shareN').textContent = M().stale; }
  saveDraft();
}

/* ---------- photos ---------- */
function drawShots() {
  const box = $('shots'); box.replaceChildren(...S.photos.map((p, i) => {
    const c = el('canvas', { width: 270, height: 360 }), o = p.out || p.base, k = Math.max(270 / o.width, 360 / o.height); c.getContext('2d').drawImage(o, (270 - o.width * k) / 2, (360 - o.height * k) / 2, o.width * k, o.height * k);
    const im = el('button', { type: 'button', className: 'im', onclick: () => openBlur(p) }, c, el('span', { textContent: M().blur })); im.setAttribute('aria-label', M().blur);
    const sel = el('select', { onchange: e => { p.role = e.target.value; refresh(); } }, ...['before', 'work', 'after'].map(r => el('option', { value: r, textContent: M()[r], selected: p.role === r }))); sel.setAttribute('aria-label', T('p1'));
    const b = (l, d, f, off) => { const x = el('button', { type: 'button', title: l, onclick: f, disabled: off }, svg(d)); x.setAttribute('aria-label', l); if (off) x.style.opacity = .3; return x; };
    const mv = d => () => { S.photos.splice(i + d, 0, S.photos.splice(i, 1)[0]); drawShots(); refresh(); };
    return el('div', { className: 'shot' }, im, sel, el('div', {}, b(M().left, 'M14 6l-6 6 6 6', mv(-1), !i), b(M().del, 'M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13', () => { S.photos.splice(i, 1); drawShots(); refresh(); }), b(M().right, 'M10 6l6 6-6 6', mv(1), i === S.photos.length - 1)));
  }), el('label', { className: 'addshot', htmlFor: 'pick', textContent: S.photos.length ? M().add : M().first }));
}
$('pick').onchange = async e => {
  const files = [...e.target.files]; e.target.value = ''; if (!files.length) return; $('shotErr').textContent = ''; if (!S.photos.length) S.t0 = Date.now(); const fresh = !S.photos.length;
  for (const f of files) { if (S.photos.length >= 8) { $('shotErr').textContent = M().max; break; } try { S.photos.push(E.bake({ id: ++seq, base: await E.loadPhoto(f), role: 'work', blurs: [] }, S.enhance)); } catch { $('shotErr').textContent = M().badPhoto + f.name; } }
  if (fresh) S.photos.forEach((p, i, a) => p.role = i === 0 && a.length > 1 ? 'before' : i >= a.length - (a.length > 4 ? 2 : 1) ? 'after' : 'work');
  pos = calm.matches ? 1.4 : 0; drawShots(); refresh(); $('s1').scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth' });
};
$('enhance').onchange = e => { S.enhance = e.target.checked; refresh(true); setTimeout(drawShots, 200); };
let bp = null; const bcv = $('bcv');
function drawBlur() { E.bake(bp, S.enhance); const o = bp.out, k = Math.min(1, 1000 / Math.max(o.width, o.height)); bcv.width = o.width * k; bcv.height = o.height * k; bcv.getContext('2d').drawImage(o, 0, 0, bcv.width, bcv.height); }
function openBlur(p) { bp = p; drawBlur(); $('blur').showModal(); }
bcv.onclick = e => { const r = bcv.getBoundingClientRect(); bp.blurs.push({ x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height, r: $('bsize').value / 100 }); drawBlur(); };
$('bundo').onclick = () => { bp.blurs.pop(); drawBlur(); }; $('blur').onclose = () => { drawShots(); refresh(); };

/* ---------- job details ---------- */
const touched = new Set();
function fillJob() {
  const lg = S.ui; for (const [id, d] of [['room', ROOMS], ['tile', TILES]]) $('j_' + id).replaceChildren(el('option', { value: '', textContent: M().none }), ...Object.keys(d).map(k => el('option', { value: k, textContent: d[k][lg] })));
  for (const k of ['room', 'tile', 'size', 'area', 'unit', 'city', 'days']) { const f = $('j_' + k); f.value = S.job[k]; if (['area', 'city', 'days'].includes(k)) f.placeholder = M().nothing; (f.closest('label,.lab')).classList.toggle('miss', !S.job[k === 'unit' ? 'area' : k]); }
  $('hardC').replaceChildren(...Object.keys(HARD).map(k => { const b = el('button', { type: 'button', textContent: HARD[k][lg], onclick: () => { touched.add('hard'); const h = S.job.hard; S.job.hard = h.includes(k) ? h.filter(x => x !== k) : [...h, k].slice(-2); fillJob(); fillStyle(); refresh(); } }); b.setAttribute('aria-pressed', S.job.hard.includes(k)); return b; }));
}
for (const k of ['room', 'tile', 'size', 'area', 'unit', 'city', 'days']) $('j_' + k).oninput = e => { touched.add(k); S.job[k] = e.target.value.trim(); $('j_' + k).closest('label,.lab').classList.toggle('miss', !S.job[k]); fillStyle(); refresh(); };
/** Speech fills whatever he has not already corrected by hand. */
function hear() { S.say = $('say').value; const g = parseJob(S.say); for (const k in g) if (!touched.has(k)) S.job[k] = g[k]; fillJob(); fillStyle(); refresh(); }
$('say').oninput = hear;
let mic = null, sr = null, dict = null, base = '';
const micUi = on => { mic = on; $('mic').classList.toggle('rec', !!on); $('micT').textContent = on ? M().stopTalk : M().talk; if (on) $('micN').textContent = M().hear; };
const micFail = code => { micUi(null); $('micN').textContent = code === 'no' ? M().micNo : M().noMic; $('say').focus(); };
const SRx = window.SpeechRecognition || window.webkitSpeechRecognition;
$('mic').onclick = () => {
  if (mic) { if (mic === 'd') dict.stop(); else sr.stop(); return; }
  base = $('say').value.trim(); if (base) base += ' ';
  if (dict) { dict.start({ language: S.ui === 'hi' ? 'hi-IN' : 'en-IN' }).catch(e => { if (e.code !== 'stopped' && e.code !== 'dismissed') micFail(e.code === 'not_granted' ? 'no' : ''); }); return; }
  if (!SRx) return micFail('');
  sr = new SRx(); sr.lang = S.ui === 'hi' ? 'hi-IN' : 'en-IN'; sr.interimResults = true; sr.continuous = true; let err = '', got = '';
  sr.onresult = e => { // Android repeats earlier phrases as new results: keep the longest chain
    let parts = []; for (const r of e.results) { const t = r[0].transcript.trim(); if (!t) continue; if (parts.length && t.startsWith(parts.at(-1))) parts[parts.length - 1] = t; else parts.push(t); } got = parts.join(' '); $('say').value = base + got; hear(); };
  sr.onerror = e => err = e.error; sr.onend = () => { micUi(null); $('micN').textContent = ''; if (!got && err && err !== 'aborted' && err !== 'no-speech') micFail(err === 'not-allowed' ? 'no' : ''); };
  try { sr.start(); micUi('s'); } catch { micFail(''); }
};
if (!hosted) claude.use('dictation').then(d => { if (!d) return; dict = d; let fin = '';
  d.onState(({ state, reason }) => { if (state === 'starting') { fin = ''; micUi('d'); } if (state === 'idle') { micUi(null); $('micN').textContent = ''; if (reason === 'unavailable') { dict = null; micFail(''); } } });
  d.onPartial(({ text }) => { $('say').value = base + (fin + ' ' + text).trim(); }); d.onFinal(({ text }) => { fin += text; $('say').value = base + fin.trim(); hear(); }); });

/* ---------- own voice ---------- */
async function useVoice(blob) {
  try {
    const raw = await blob.arrayBuffer(), oc = new OfflineAudioContext(1, 1, SR), b = await oc.decodeAudioData(raw), m = new Float32Array(b.length); for (let c = 0; c < b.numberOfChannels; c++) { const d = b.getChannelData(c); for (let i = 0; i < m.length; i++) m[i] += d[i] / b.numberOfChannels; }
    let pk = 0; for (const v of m) pk = Math.max(pk, Math.abs(v)); if (pk < .003) throw 0; let a = 0, z = m.length - 1; while (Math.abs(m[a]) < pk * .06) a++; while (Math.abs(m[z]) < pk * .04) z--;
    const cut = z - a > 35 * SR; S.voice = m.slice(Math.max(0, a - SR * .1), Math.min(m.length, z + SR * .2, a + 35 * SR)); $('vN').textContent = M().recOk(Math.round(S.voice.length / SR)) + (cut ? ' ' + M().recCut : ''); $('vdel').hidden = false; refresh();
  } catch { $('vN').textContent = M().recBad; }
}
$('vfile').onchange = e => { const f = e.target.files[0]; e.target.value = ''; if (f) useVoice(f); };
$('vdel').onclick = () => { S.voice = null; $('vdel').hidden = true; $('vN').textContent = T('vn'); refresh(); };
let mr = null; $('rec').onclick = async () => {
  if (mr) return mr.stop();
  let st; try { st = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: true, autoGainControl: true } }); } catch { $('vN').textContent = M().micNo; return; }
  stopPlay(); const ch = []; mr = new MediaRecorder(st); mr.ondataavailable = e => ch.push(e.data); const s0 = Date.now(), iv = setInterval(() => { const s = Math.round((Date.now() - s0) / 1000); $('recT').textContent = `${M().recStop} (${s})`; if (s >= 35) mr?.stop(); }, 250);
  mr.onstop = () => { clearInterval(iv); st.getTracks().forEach(t => t.stop()); const type = mr.mimeType; mr = null; $('recT').textContent = M().rec; useVoice(new Blob(ch, { type })); }; mr.start(); $('recT').textContent = M().recStop + ' (0)';
};

/* ---------- card and style ---------- */
for (const k of ['name', 'phone', 'firm', 'city']) $('m_' + k).oninput = e => { S.me[k] = e.target.value.trim(); refresh(); };
const chips = (id, items, cur, pick) => $(id).replaceChildren(...items.map(([v, t, c]) => { const b = el('button', { type: 'button', onclick: () => pick(v) }); if (c) { const i = el('i'); i.style.background = c; b.append(i); } b.append(t); b.setAttribute('aria-pressed', v === cur); return b; }));
const LANGS = [['hi', 'हिंदी'], ['hl', 'Hinglish'], ['en', 'English']];
function fillStyle() {
  const o = S.opts, set = k => v => { o[k] = v; if (k === 'lang') { S.capLang = v; o.hook = ''; } if (k === 'hook') $('hook').value = ''; fillStyle(); refresh(); }, v = view();
  chips('o_lang', LANGS, o.lang, set('lang')); const hk = E.hooks(v.job, o.lang); if (o.auto && !hk.includes(o.hook)) o.hook = ''; chips('o_hook', hk.map(h => [h, h]), o.hook || hk[0], h => { o.auto = true; set('hook')(h); });
  chips('o_theme', Object.entries(E.THEMES).map(([k, t]) => [k, t[S.ui], t.main]), o.theme, set('theme')); chips('o_music', [...Object.entries(STYLES).map(([k, t]) => [k, t[S.ui]]), ['none', M().none1]], o.music, set('music'));
}
$('hook').oninput = e => { S.opts.auto = false; S.opts.hook = e.target.value.trim(); fillStyle(); refresh(); };

/* ---------- make, share, caption ---------- */
let ctl = null, dl = null; if (!hosted) claude.use('downloads').then(d => { dl = d; });
const fname = ext => ['karigar-reel', S.job.room, new Date().toLocaleDateString('en-CA')].filter(Boolean).join('-') + '.' + ext;
function capUi() { chips('capL', LANGS, S.capLang, v => { S.capLang = v; capUi(); $('cap').value = E.caption(S, v); }); }
$('make').onclick = async () => {
  if (S.photos.length < 2) { $('makeS').textContent = M().need; return; }
  clearTimeout(timer); stopPlay(); saveDraft(); ctl = new AbortController(); $('make').disabled = true; $('stop').hidden = $('prog').hidden = false; $('done').hidden = true; let lock = null; try { lock = await navigator.wakeLock?.request('screen'); } catch { /* not allowed: fine */ }
  const p = v => { const n = Math.round(v * 100); $('prog').firstChild.style.width = n + '%'; $('makeS').textContent = M().making(n); }; p(0);
  try {
    const r = await E.exportMp4(S, { onProgress: p, signal: ctl.signal }); if (reel) URL.revokeObjectURL(reel.url); reel = { ...r, url: URL.createObjectURL(r.blob), secs: Math.round((Date.now() - S.t0) / 1000), saved: false };
    $('vid').src = reel.url; $('done').hidden = false; $('shareN').textContent = ''; $('makeS').textContent = M().ready(Math.round(r.dur), (r.blob.size / 1e6).toFixed(1)); S.capLang = S.opts.lang; capUi(); $('cap').value = E.caption(S, S.capLang);
    const f = new File([r.blob], fname('mp4'), { type: 'video/mp4' }); reel.file = f; reel.can = hosted && !!navigator.canShare?.({ files: [f] }); $('share').textContent = reel.can ? M().share : M().save; if (fieldOn) { $('s6').hidden = false; $('l_n').textContent = ''; $('l_save').disabled = false; }
    $('done').scrollIntoView({ block: 'nearest' });
  } catch (e) { console.warn(e); $('makeS').textContent = e.message === 'stopped' ? M().stopped : e.message === 'no-encoder' ? M().noEnc : M().fail; }
  $('make').disabled = false; $('stop').hidden = $('prog').hidden = true; lock?.release?.();
};
$('stop').onclick = () => ctl?.abort();
async function saveFile(name, blob, note) {
  if (!hosted) { if (!dl) { note.textContent = M().noSave; return; } try { await dl.save({ filename: name, data: blob }); note.textContent = M().saved; } catch (e) { note.textContent = e.code === 'declined' ? M().declined : M().noSave; } return; }
  const a = el('a', { href: URL.createObjectURL(blob), download: name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 6e4); note.textContent = M().saved;
}
$('share').onclick = async () => { if (reel.can) { try { await navigator.share({ files: [reel.file], text: $('cap').value }); return; } catch (e) { if (e.name === 'AbortError') return; } } saveFile(fname('mp4'), reel.blob, $('shareN')); };
async function copy(text, note) { try { await navigator.clipboard.writeText(text); note.textContent = M().copied; } catch { note.textContent = M().copyNo; } }
$('copy').onclick = () => copy($('cap').value, $('shareN'));

/* ---------- field test log ---------- */
let fieldOn = !hosted || !!store.get('ks.field'), rows = [], db = null, ready = hosted;
const local = () => store.get('ks.log') || [];
async function put(r) { if (db) { const { id, ...d } = r; await db.doc('reels/' + id).set(d); } else { const a = local().filter(x => x.id !== r.id); store.set('ks.log', [...a, r]); if (!local().some(x => x.id === r.id)) throw new Error('store'); } const i = rows.findIndex(x => x.id === r.id); i < 0 ? rows.push(r) : rows[i] = r; }
async function drop(id) { if (db) await db.doc('reels/' + id).delete(); else store.set('ks.log', local().filter(x => x.id !== id)); rows = rows.filter(x => x.id !== id); }
if (hosted) rows = local(); else claude.use('db').then(d => { ready = true; db = d; if (!d) { rows = local(); return drawField(); } d.collection('reels').onSnapshot(s => { rows = s.docs.map(x => ({ id: x.id, ...x.data() })); if (!$('rows').contains(document.activeElement)) drawField(); else sums(); }, () => { $('fN').textContent = M().logNo; }); });
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
$('l_save').onclick = async () => {
  if (!$('l_ok').checked) { $('l_n').textContent = M().ask; return; } const g = k => $('l_' + k).value.trim();
  const r = { id: uid(), at: new Date().toISOString(), name: S.me.name || S.me.firm || '', city: S.job.city || S.me.city, room: S.job.room, tile: S.job.tile, size: S.job.size, area: S.job.area ? S.job.area + ' ' + S.job.unit : '', days: S.job.days, hard: S.job.hard.join(' '), photos: S.photos.length, voice: !!S.voice, secs: reel?.secs || 0, reel: true, product: g('product'), surface: g('surface'), water: g('water'), time: g('time'), problem: g('problem'), posted: '', again: '', enq: 0, why: '', note: '' };
  try { await put(r); $('l_n').textContent = M().logged; $('l_save').disabled = true; $('l_ok').checked = false; drawField(); } catch { $('l_n').textContent = M().logNo; }
};
const med = a => { a = a.filter(Boolean).sort((x, y) => x - y); return a.length ? a[a.length >> 1] : 0; };
const stats = () => { const who = new Map(); rows.forEach(r => { const k = (r.name || r.id).toLowerCase(); (who.get(k) || who.set(k, []).get(k)).push(r); }); const self = [...who.values()].filter(a => a.some(r => r.posted === 'self')).length; return { who: who.size, reels: rows.filter(r => r.reel).length, posted: rows.filter(r => r.posted === 'self' || r.posted === 'chased').length, enq: rows.reduce((a, r) => a + (+r.enq || 0), 0), min: med(rows.map(r => r.secs)), self }; };
function sums() {
  const s = stats(), v = [s.who, s.reels, s.posted, s.enq, s.min ? (s.min / 60).toFixed(1) + ' ' + M().min : '–']; $('nums').replaceChildren(...v.map((x, i) => el('div', {}, el('b', { textContent: x }), M().n[i])));
  $('goalT').textContent = M().goal(s.self, Math.max(5, s.who)); $('goalB').replaceChildren(...Array.from({ length: Math.max(5, s.who) }, (_, i) => el('i', { className: i < s.self ? 'y' : '' }))); $('fWhere').textContent = !ready ? M().where.wait : db ? M().where.db : M().where.local;
}
function drawField() {
  sums(); const f = M().f; $('rows').replaceChildren(...(rows.length ? [...rows].sort((a, b) => a.at < b.at ? 1 : -1).map(r => {
    const save = (k, v) => put({ ...rows.find(x => x.id === r.id), [k]: v }).then(sums, () => { $('fN').textContent = M().logNo; });
    const inp = (k, o = {}) => el('label', {}, el('span', { textContent: f[k] }), el('input', { className: 'in', value: r[k] ?? '', onchange: e => save(k, k === 'enq' ? +e.target.value || 0 : e.target.value.trim()), ...o }));
    const sel = (k, d) => el('label', {}, el('span', { textContent: f[k] }), el('select', { className: 'in', onchange: e => save(k, e.target.value) }, ...Object.entries(d).map(([v, t]) => el('option', { value: v, textContent: t, selected: (r[k] || '') === v }))));
    const x = el('button', { type: 'button', className: 'btn', textContent: M().delRec, style: 'background:none;justify-self:start;padding:0;text-decoration:underline', onclick: e => { if (e.target.dataset.y) drop(r.id).then(drawField, () => { $('fN').textContent = M().logNo; }); else { e.target.dataset.y = 1; e.target.textContent = M().sure; } } });
    const lg = S.ui, job = [ROOMS[r.room]?.[lg], [r.size, TILES[r.tile]?.[lg]].filter(Boolean).join(' '), r.area, r.city, new Date(r.at).toLocaleDateString(lg === 'hi' ? 'hi-IN' : 'en-IN', { day: 'numeric', month: 'short' }), r.secs && (r.secs / 60).toFixed(1) + ' ' + M().min].filter(Boolean).join(' · ');
    return el('div', { className: 'rec1' }, el('div', {}, el('h3', { textContent: r.name || '–' }), el('p', { className: 'note', textContent: job })), el('div', { className: 'grid' }, inp('name'), sel('posted', M().posted), sel('again', M().yn), inp('enq', { inputMode: 'numeric' }), inp('product'), inp('why'), inp('note')), x);
  }) : [el('p', { className: 'note', textContent: ready ? M().empty : M().where.wait })]));
}
$('fAdd').onclick = async () => { try { await put({ id: uid(), at: new Date().toISOString(), name: '', reel: false, posted: '', again: '', enq: 0, secs: 0 }); drawField(); $('rows').querySelector('input')?.focus(); } catch { $('fN').textContent = M().logNo; } };
const COLS = ['at', 'name', 'city', 'room', 'tile', 'size', 'area', 'days', 'hard', 'photos', 'voice', 'secs', 'posted', 'again', 'enq', 'product', 'why', 'note', 'surface', 'water', 'time', 'problem'];
$('fCsv').onclick = () => { const q = v => { v = String(v ?? ''); if (/^[=+\-@]/.test(v)) v = "'" + v; return `"${v.replace(/"/g, '""')}"`; }; saveFile('karigar-field-test.csv', new Blob(['\ufeff' + [COLS, ...rows.map(r => COLS.map(c => r[c]))].map(r => r.map(q).join(',')).join('\r\n')], { type: 'text/csv' }), $('fN')); };
$('fCopy').onclick = () => { const s = stats(); copy([`Karigar Studio field test, ${new Date().toLocaleDateString('en-IN')}`, `Contractors: ${s.who}. Reels made: ${s.reels}. Posted: ${s.posted}. Posted without a reminder: ${s.self}. Enquiries: ${s.enq}.` + (s.min ? ` Typical time per reel: ${(s.min / 60).toFixed(1)} min.` : ''), ...rows.map(r => `- ${r.name || 'Unnamed'}: ${[MSG.en.posted[r.posted || ''] && 'posted: ' + MSG.en.posted[r.posted || ''], r.again && 'again: ' + r.again, r.enq && 'enquiries: ' + r.enq, r.product && 'adhesive: ' + r.product + (r.why ? ` (${r.why})` : ''), r.note].filter(Boolean).join('; ')}`)].join('\n'), $('fN')); };
addEventListener('claude:export', e => e.detail.setRows('#rows', rows.map(r => Object.fromEntries(COLS.map(c => [c, String(r[c] ?? '')])))));

/* ---------- page ---------- */
function route() { const f = location.hash === '#field'; if (f && !fieldOn) { fieldOn = true; store.set('ks.field', 1); } $('fieldLink').hidden = !fieldOn; $('studio').hidden = f; $('fieldV').hidden = !f; $('fieldLink').href = f ? '#studio' : '#field'; $('fieldLink').textContent = f ? (S.ui === 'hi' ? 'रील बनाएं' : 'Make a reel') : T('fieldLink'); if (f) { stopPlay(); drawField(); scrollTo(0, 0); } }
addEventListener('hashchange', route);
function words() {
  document.documentElement.lang = S.ui; document.querySelectorAll('[data-i]').forEach(e => { if (e.id !== 'vN' || !S.voice) e.textContent = T(e.dataset.i); }); document.querySelectorAll('[data-p]').forEach(e => e.placeholder = T(e.dataset.p)); $('lang').textContent = S.ui === 'hi' ? 'English' : 'हिंदी';
  $('micT').textContent = M().talk; $('recT').textContent = M().rec; for (const [id, a] of [['l_surface', 'surf'], ['l_time', 'tm']]) { const v = $(id).selectedIndex; $(id).replaceChildren(...M()[a].map((t, i) => el('option', { value: MSG.en[a][i], textContent: t || M().none }))); $(id).selectedIndex = Math.max(0, v); }
  if (reel) $('share').textContent = reel.can ? M().share : M().save; drawShots(); fillJob(); fillStyle(); route();
}
$('lang').onclick = () => { S.ui = S.ui === 'hi' ? 'en' : 'hi'; words(); saveDraft(); };
document.addEventListener('visibilitychange', () => { if (document.hidden) stopPlay(); });

function boot(hot) {
  const d = hot && Object.keys(hot).length ? hot : store.get('ks.me'); if (d) { S.ui = d.ui === 'en' ? 'en' : 'hi'; Object.assign(S.me, d.me); Object.assign(S.opts, d.opts); if (!E.THEMES[S.opts.theme]) S.opts.theme = 'chalk'; if (d.say) { S.say = $('say').value = d.say; Object.assign(S.job, d.job); } S.enhance = d.enhance !== false; }
  S.capLang = S.opts.lang; $('enhance').checked = S.enhance; for (const k in S.me) if ($('m_' + k)) $('m_' + k).value = S.me[k]; if (!S.opts.auto) $('hook').value = S.opts.hook;
  words();
  Promise.all([1, 2, 3, 4, 5].map(async i => E.bake({ id: -i, base: await E.loadPhoto(await (await fetch(`samples/${i}.jpg`)).blob()), role: ['before', 'work', 'work', 'after', 'after'][i - 1], blurs: [] }, false))).then(photos => {
    sample = { photos, me: { name: 'आपका नाम', phone: '98XXX XXXXX', firm: '', city: '' }, job: { room: 'bathroom', tile: 'subway', size: '3×12 in', area: '120', unit: 'sqft', city: 'Raipur', days: '4', hard: ['old', 'slope'] } };
    if (!S.photos.length) { refresh(); fillStyle(); setTimeout(() => { if (!playing && !S.photos.length) { if (calm.matches) { pos = tl.lay.end + 1; paint(); } else startSilent(); } }, 500); }
  }).catch(e => console.warn('sample photos did not load', e));
}
window.__ks = { S, E, view, get reel() { return reel; }, get tl() { return tl; } };
if (window.claude?.hot?.ready) claude.hot.ready(boot); else boot(window.claude?.hot?.data);
