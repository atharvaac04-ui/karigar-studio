import { parseJob, ROOMS, TILES, HARD, cityIn } from './parse.js';
import { STYLES } from './music.js';
import * as E from './engine.js';
import * as V from './media.js';
import { log } from './field.js';

const $ = id => document.getElementById(id), hosted = !window.claude?.use, calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const el = (t, o = {}, ...k) => { const e = Object.assign(document.createElement(t), o); e.append(...k); return e; };
const svg = (d, box = 28) => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('class', 'i'); s.setAttribute('viewBox', `0 0 ${box} ${box}`); const p = document.createElementNS(s.namespaceURI, 'path'); p.setAttribute('d', d); s.append(p); return s; };
const store = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private window */ } } };

/* ---------- words ---------- */
const HI = {}; document.querySelectorAll('[data-i]').forEach(e => HI[e.dataset.i] = e.textContent);
Object.assign(HI, { addOld: 'यहाँ दबाइए', addNew: 'यहाँ दबाइए', busy: 'देख रहे हैं…', badFile: 'यह फ़ाइल नहीं खुली। दूसरी चुनिए।', max: 'एक बार में 10 तक ही।', needNew: 'कम से कम एक नई फ़ोटो डालिए।', room: 'कौन सी जगह', e_name: 'अपना नाम लिखिए।', e_city: 'शहर या गाँव का नाम लिखिए।', e_phone0: 'अपना फ़ोन नंबर लिखिए।', e_phone: n => `नंबर पूरे 10 अंकों का लिखिए। अभी ${n} हैं।`, e_phoneX: 'यह नंबर सही नहीं लगता। दोबारा देखिए।', e_room: 'जगह चुनिए।', e_roomX: 'जगह का नाम लिखिए।', e_area: 'एरिया लिखिए।', e_days: 'दिन लिखिए।', e_daysX: '1 से 365 के बीच लिखिए।', e_size: 'साइज़ चुनिए।', e_sizeX: 'साइज़ लिखिए, जैसे 2×3 ft', wait: 'फ़ोटो खुल रही हैं, ज़रा रुकिए…',
  speak: 'दबाकर बोलिए', stop: 'हो गया', hear: 'बोलिए, सुन रहे हैं…', more: 'और बोलिए', noMic: 'यहाँ माइक नहीं चल रहा। नीचे लिख दीजिए।', skip: 'आगे', unit: { sqft: 'फुट', gaj: 'गज', sqm: 'मीटर' }, other: 'और कुछ', otherS: 'दूसरा',
  look: 'आपकी फ़ोटो देख रहे हैं…', making: 'रील बन रही है', keep: 'फ़ोन बंद मत कीजिए।', used: (n, m) => n < m ? `${m} में से सबसे अच्छी ${n} चुनीं।` : '', ready: 'रील तैयार है', share: 'WhatsApp पर भेजो', save: 'फ़ोन में सेव करो', saved: 'सेव हो गई। अब WhatsApp स्टेटस पर लगाइए।', noSave: 'यहाँ सेव नहीं हो रही। यह पेज Chrome में खोलिए।', notSaved: 'सेव नहीं हुई। दोबारा दबाइए।', copied: 'कॉपी हो गया। अब जहाँ चाहें चिपका दीजिए।', copyNo: 'कॉपी नहीं हुआ।', noEnc: 'यह फ़ोन का ब्राउज़र रील नहीं बना सकता। यही लिंक नए Chrome में खोलिए।', fail: 'रील नहीं बनी। दोबारा कोशिश कीजिए।', showF: 'चेहरे छुपा दिए हैं। दिखाने हैं?', hideF: 'चेहरे दिख रहे हैं। छुपाने हैं?', ask: 'पहले हाँ वाला निशान लगाइए।', logged: 'लॉग में जुड़ गया।', logNo: 'सेव नहीं हुआ।', step: n => `4 में से कदम ${n}` });
const EN = { meT: 'Photos in, reel out', meP: 'Write your name and number once. They go on every reel.', name: 'Your name', phone: 'Phone number', city: 'City or village', next: 'Next', oldT: 'Add old photos or videos', oldP: 'How the place looked before the work.', oldNo: 'I have no old photos', newT: 'Add new photos or videos', newP: 'After the work was finished.', sayT: 'Talk about the job', sayP: 'Which place, how many feet, which tile, how many days.', moreT: 'Just this much more', area: 'How much area', days: 'Days it took', dayU: 'days', size: 'Tile size', make: 'Make the reel', again: 'Another style', copy: 'Copy the caption', fresh: 'Make a new reel', retry: 'Try again', lOk: 'The contractor agreed to be in the log. The phone number is not saved.', lSave: 'Add to the log', fT: 'Field test', goalN: 'Goal: 3 of 5 contractors post without being chased. If fewer do, write down why. That is a result too.', fAdd: 'Add an entry by hand', fCsv: 'Download CSV', fCopy: 'Copy results',
  addOld: 'Tap here', addNew: 'Tap here', busy: 'Looking…', badFile: 'That file would not open. Choose another.', max: 'Up to 10 at a time.', needNew: 'Add at least one new photo.', room: 'Which place', e_name: 'Write your name.', e_city: 'Write your city or village.', e_phone0: 'Write your phone number.', e_phone: n => `The number needs all 10 digits. It has ${n}.`, e_phoneX: 'That number doesn’t look right. Check it.', e_room: 'Choose the place.', e_roomX: 'Write the place.', e_area: 'Write the area.', e_days: 'Write the days.', e_daysX: 'Write 1 to 365.', e_size: 'Choose the size.', e_sizeX: 'Write the size, like 2×3 ft', wait: 'Opening photos, one moment…', speak: 'Tap and speak', stop: 'Done', hear: 'Go ahead, listening…', more: 'Say more', noMic: 'The mic does not work here. Type below.', unit: { sqft: 'sq ft', gaj: 'gaj', sqm: 'sq m' }, other: 'Other', otherS: 'Other', look: 'Looking at your photos…', making: 'Making your reel', keep: 'Keep the phone on.', used: (n, m) => n < m ? `Picked the best ${n} of ${m}.` : '', ready: 'Your reel is ready', share: 'Send on WhatsApp', save: 'Save to phone', saved: 'Saved. Now put it on your WhatsApp status.', noSave: 'It cannot be saved here. Open this page in Chrome.', notSaved: 'Not saved. Tap again.', copied: 'Copied. Paste it anywhere.', copyNo: 'Could not copy.', noEnc: 'This browser cannot make a reel. Open the same link in a current Chrome.', fail: 'The reel was not made. Try again.', showF: 'Faces are hidden. Show them?', hideF: 'Faces are showing. Hide them?', ask: 'Tick the box first.', logged: 'Added to the log.', logNo: 'Not saved.', step: n => `Step ${n} of 4` };
const T = k => (S.ui === 'hi' ? HI : EN)[k] ?? HI[k];

/* ---------- state ---------- */
const blank = () => ({ room: '', tile: '', size: '', area: '', unit: 'sqft', city: '', days: '', hard: [] });
const S = { ui: 'hi', me: { name: '', phone: '', city: '' }, items: [], job: blank(), touched: new Set(), say: '', noOld: false, take: 0, hideFaces: true, t0: 0 };
let reel = null, ctl = null, fieldOn = !hosted || !!store.get('ks.field'), mePass = false;
const known = () => !check(S.me), of = r => S.items.filter(p => p.role === r);
const keep = () => { store.set('ks.me', { ui: S.ui, me: S.me }); window.claude?.hot?.snapshot?.(() => ({ ui: S.ui, me: S.me, say: S.say, job: S.job })); };

/* ---------- moving between screens: the phone's own back button works ---------- */
const STEPS = ['old', 'new', 'say', 'more']; let at = '';
const go = s => { if (location.hash === '#' + s) route(); else location.hash = s; };
function route() {
  let s = location.hash.slice(1); if (s === 'field' && !fieldOn) { fieldOn = true; store.set('ks.field', 1); }
  if (!['me', 'old', 'new', 'say', 'more', 'reel', 'field'].includes(s)) s = known() ? 'old' : 'me'; if (!known() && s !== 'field') s = 'me';
  if (s === 'new' && !of('before').length && !S.noOld) s = 'old'; if (['say', 'more', 'reel'].includes(s) && !of('after').length) s = of('before').length || S.noOld ? 'new' : 'old'; if (s === 'reel' && !reel && !ctl) s = 'more';
  if (at === 'reel' && s !== 'reel') { ctl?.abort(); $('vid').pause(); } if (at === 'say' && s !== 'say') hush(); at = s;
  document.querySelectorAll('[data-s]').forEach(e => e.hidden = e.dataset.s !== s); const n = STEPS.indexOf(s); $('bar').hidden = n < 0; $('brand').hidden = n >= 0; [...$('bar').children].forEach((e, i) => e.className = i <= n ? 'y' : ''); if (n >= 0) $('bar').setAttribute('aria-label', T('step')(n + 1));
  $('back').style.visibility = (s === 'old' || (s === 'me' && !known())) ? 'hidden' : ''; $('who').style.visibility = s === 'me' ? 'hidden' : '';
  if (s === 'say') know(); if (s === 'more') more(); if (s === 'field') book.show(); if (s !== 'me') demoOn = false; else if (!demoOn) { demoOn = true; demo(); } window.speechSynthesis?.cancel(); scrollTo(0, 0);
}
addEventListener('hashchange', route);
addEventListener('beforeunload', e => { if (hosted && S.items.length && !S.sent) e.preventDefault(); }); // an accidental refresh would lose his photos
$('back').onclick = () => { const n = STEPS.indexOf(at); go(n > 0 ? STEPS[n - 1] : at === 'reel' ? 'more' : at === 'me' ? from : 'old'); }; $('who').onclick = () => { from = at === 'reel' && !reel ? 'more' : at; showCard(); go('me'); };

/* ---------- 0. name card, once: all three are needed ---------- */
const latin = v => v.replace(/[०-९]/g, d => '०१२३४५६७८९'.indexOf(d)), digits = v => { v = latin(v).replace(/\D/g, ''); return v.length > 10 ? v.replace(/^(?:0091|91|0)(?=\d{10})/, '') : v; };
const words2 = v => (v || '').trim().replace(/\s+/g, ' '), letters = v => (v.match(/\p{L}/gu) || []).length;
/** First thing wrong with a card, as [field, message], or null. */
function check(m) {
  if (letters(words2(m.name)) < 2) return ['name', 'e_name']; const p = digits(m.phone || '');
  if (!p) return ['phone', 'e_phone0']; if (p.length !== 10) return ['phone', 'e_phone', p.length]; if (!/^[6-9]/.test(p) || /^(\d)\1{9}$/.test(p)) return ['phone', 'e_phoneX'];
  if (letters(words2(m.city)) < 2) return ['city', 'e_city']; return null;
}
const say = (k, n) => typeof T(k) === 'function' ? T(k)(n) : T(k);
/** Put the message under its field, mark it red and bring it into view. */
function wrong(f, key, n) { $('e_' + f).textContent = key ? say(key, n) : ''; const i = $('m_' + f) || $('j_' + f); i?.classList.toggle('no', !!key); i?.setAttribute('aria-invalid', !!key); if (key) { const t = i && !i.hidden ? i : $('w_' + f); t.scrollIntoView({ block: 'center', behavior: calm ? 'auto' : 'smooth' }); if (i && !i.hidden) i.focus({ preventScroll: true }); } }
const card = () => ({ name: words2($('m_name').value), phone: digits($('m_phone').value), city: words2($('m_city').value) });
let from = 'old';
$('meGo').onclick = () => { for (const f of ['name', 'phone', 'city']) wrong(f); const m = card(), bad = check(m); if (bad) return wrong(...bad); S.me = m; keep(); go(from); };
$('m_phone').oninput = e => { const p = digits(e.target.value).slice(0, 10); e.target.value = p.length > 5 ? p.slice(0, 5) + ' ' + p.slice(5) : p; wrong('phone'); };
$('m_name').oninput = () => wrong('name'); $('m_city').oninput = () => wrong('city');
['name', 'phone', 'city'].forEach((f, i, a) => $('m_' + f).onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); a[i + 1] ? $('m_' + a[i + 1]).focus() : $('meGo').click(); } });
const showCard = () => { for (const k in S.me) { $('m_' + k).value = S.me[k]; wrong(k); } if (S.me.phone) $('m_phone').oninput({ target: $('m_phone') }); };
$('lang').onclick = () => { S.ui = S.ui === 'hi' ? 'en' : 'hi'; keep(); for (const f of ['name', 'phone', 'city']) wrong(f); words(); };
let demoOn = true;
async function demo() {
  if (known()) return; try {
    const ph = []; for (const [n, role] of [[1, 'before'], [4, 'after'], [5, 'after']]) ph.push({ ...E.bake({ base: await E.loadPhoto(await (await fetch(`samples/${n}.jpg`)).blob()), blurs: [], role }, false), focus: .5 });
    const v = { photos: ph, me: { name: 'आपका नाम', phone: '98XXX XXXXX' }, job: { ...blank(), room: 'bathroom', area: '120', days: '4' }, opts: { lang: 'hi', theme: 'chalk', music: 'dhol', hook: '' } }; await E.fonts(v);
    const tl = E.plan(v), x = $('demo').getContext('2d', { alpha: false }), t0 = performance.now(), f = () => { if (!demoOn) return; E.draw(x, v, tl, calm ? tl.lay.end + 1.5 : (performance.now() - t0) / 1000 % tl.dur); if (!calm) requestAnimationFrame(f); }; f();
  } catch (e) { console.warn('sample', e); }
}

/* ---------- 1 and 2. old and new photos or clips ---------- */
const PLUS = 'M14 4v20M4 14h20', WHERE = { before: ['oldBox', 'oldE', 'oldGo', 'addOld', 1], after: ['newBox', 'newE', 'newGo', 'addNew', 4] }, busy = { before: 0, after: 0 };
function picker(role) { const i = el('input', { type: 'file', accept: 'image/*,video/*', multiple: true, onchange: e => { take(role, [...e.target.files]); } }); i.setAttribute('aria-label', T(role === 'before' ? 'oldT' : 'newT')); return i; }
function box(role) {
  const [id, , btn, txt, pic] = WHERE[role], list = of(role); let out;
  if (!list.length && !busy[role]) { out = el('label', { className: 'pick' }, picker(role), el('span', {}, el('b', {}, svg(PLUS)), T(txt))); out.style.backgroundImage = `url(samples/${pic}.jpg)`; }
  else out = el('div', { className: 'got' }, ...list.map(p => { const c = el('canvas', { width: 240, height: 320 }), b = p.base, k = Math.max(240 / b.width, 320 / b.height); c.getContext('2d').drawImage(b, (240 - b.width * k) / 2, (320 - b.height * k) / 2, b.width * k, b.height * k); const x = el('button', { type: 'button', onclick: () => { S.items = S.items.filter(q => q !== p); reel = null; box(role); } }, svg('M7 7l14 14M21 7L7 21')); x.setAttribute('aria-label', '✕'); return el('div', {}, c, x, ...(p.clip ? [el('span', { className: 'clip' }, svg('M8 5l15 9-15 9z'))] : [])); }), ...Array.from({ length: busy[role] }, () => el('div', { className: 'busy', textContent: T('busy') })), el('label', { className: 'more' }, picker(role), svg(PLUS)));
  $(id).replaceChildren(out); $(btn).disabled = !!busy[role]; $(btn).textContent = busy[role] ? T('wait') : T('next'); $(btn).hidden = !list.length && !busy[role]; if (role === 'before') $('oldNo').hidden = !!(list.length || busy[role]);
}
async function take(role, files) {
  const err = $(WHERE[role][1]); err.textContent = ''; if (!files.length) return; S.t0 ||= Date.now(); V.warm(); const room = 10 - of(role).length; if (files.length > room) err.textContent = T('max'); files = files.slice(0, room); busy[role] += files.length; box(role);
  for (const f of files) { try { S.items.push(await V.open(f, role)); } catch (e) { console.warn(e); err.textContent = T('badFile'); } busy[role]--; box(role); }
  reel = null; S.sent = false;
}
$('oldGo').onclick = () => go('new'); $('oldNo').onclick = () => { S.noOld = true; go('new'); };
$('newGo').onclick = () => { go('say'); guess(); };
/** Reads the room off the new pictures while he talks. His own words always win. */
async function guess() { const r = await V.room(of('after')).catch(() => ''); if (r && !S.job.room && !S.touched.has('room')) { S.job.room = r; S.seen = r; if (at === 'more') more(); } }

/* ---------- 3. something to say ---------- */
let mic = null, sr = null, dict = null, base = '';
function know() {
  const j = S.job, u = S.ui, w = [ROOMS[j.room]?.[u] || j.room, j.area && `${j.area} ${T('unit')[j.unit]}`, j.size, TILES[j.tile]?.[u], j.days && `${j.days} ${T('dayU')}`, cityIn(j.city, u), ...j.hard.map(h => HARD[h][u])].filter(Boolean);
  $('know').replaceChildren(...(S.say ? w : []).map(t => el('span', { textContent: t }))); $('say').hidden = !S.say && !S.type; if (!mic) $('micT').textContent = S.say ? T('more') : T('speak');
}
function hear() { S.say = $('say').value.trim(); const g = parseJob(S.say); for (const k in g) if (!S.touched.has(k)) { if (k === 'room' && !g.room) { S.job.room = S.seen || ''; continue; } S.job[k] = g[k]; } know(); keep(); }
$('say').oninput = hear;
const micUi = on => { mic = on; $('mic').classList.toggle('rec', !!on); $('micT').textContent = on ? T('stop') : S.say ? T('more') : T('speak'); $('micN').textContent = on ? T('hear') : ''; if (on) $('say').hidden = false; };
const noMic = () => { micUi(null); S.type = true; $('mic').hidden = true; $('micN').textContent = T('noMic'); $('say').hidden = false; $('say').focus(); };
function hush() { if (mic === 'd') dict.stop(); else if (mic) sr.stop(); }
const Rec = window.SpeechRecognition || window.webkitSpeechRecognition;
$('mic').onclick = () => {
  if (mic) return hush(); base = $('say').value.trim(); if (base) base += ' '; const lang = S.ui === 'hi' ? 'hi-IN' : 'en-IN';
  if (dict) { dict.start({ language: lang }).catch(e => { if (e.code !== 'stopped' && e.code !== 'dismissed') noMic(); }); return; } if (!Rec) return noMic();
  sr = new Rec(); sr.lang = lang; sr.interimResults = true; sr.continuous = true; let err = '', got = '';
  sr.onresult = e => { const a = []; for (const r of e.results) { const t = r[0].transcript.trim(); if (!t) continue; if (a.length && t.startsWith(a.at(-1))) a[a.length - 1] = t; else a.push(t); } got = a.join(' '); $('say').value = base + got; hear(); }; // Android repeats earlier words
  sr.onerror = e => err = e.error; sr.onend = () => { micUi(null); know(); if (!got && err && err !== 'aborted' && err !== 'no-speech') noMic(); }; try { sr.start(); micUi('s'); } catch { noMic(); }
};
if (!hosted) claude.use('dictation').then(d => { if (!d) return; dict = d; let fin = ''; d.onState(({ state, reason }) => { if (state === 'starting') { fin = ''; micUi('d'); } if (state === 'idle') { micUi(null); know(); if (reason === 'unavailable') { dict = null; noMic(); } } }); d.onPartial(({ text }) => { $('say').value = base + (fin + ' ' + text).trim(); }); d.onFinal(({ text }) => { fin += text; $('say').value = base + fin.trim(); hear(); }); });
$('sayGo').onclick = () => { hush(); go('more'); };

/* ---------- 4. other details: filled in already wherever possible ---------- */
const ICON = { bathroom: 'M4 15h20v2a6 6 0 0 1-6 6h-8a6 6 0 0 1-6-6zM7 15V6a3 3 0 0 1 6 0M9 23l-1 3M19 23l1 3', kitchen: 'M4 12h20v13H4zM4 18h20M9 4v4M9 12V8h6M8 15h3M17 15h3', hall: 'M4 13a2 2 0 0 1 4 0v4h12v-4a2 2 0 0 1 4 0v9H4zM8 13V8h12v5M7 22v3M21 22v3', stairs: 'M3 24h5v-5h5v-5h5V9h7', balcony: 'M3 14h22M3 24h22M5 14v10M10 14v10M14 14v10M18 14v10M23 14v10M7 10V4h14v6', floor: 'M4 8l10-4 10 4-10 4zM4 8v8l10 4 10-4V8M14 12v8' }, SIZES = ['1×1 ft', '2×2 ft', '2×4 ft', '12×18 in'];
const own = { room: false, size: false }; // he chose "other" and is writing it himself
function more() {
  const j = S.job, u = S.ui, ids = Object.keys(ICON).slice(0, 5); if (j.room && ROOMS[j.room] && !ids.includes(j.room)) ids[4] = j.room;
  const opt = (k, v, ...inside) => { const b = el('button', { type: 'button', onclick: () => { S.touched.add(k); own[k] = v === null; j[k] = v ?? ''; wrong(k); more(); if (v === null) $('j_' + k).focus(); } }, ...inside); b.setAttribute('aria-pressed', v === null ? own[k] : !own[k] && j[k] === v); return b; };
  if (j.room && !ROOMS[j.room]) own.room = true;
  $('rooms').replaceChildren(...ids.map(k => opt('room', k, svg(ICON[k] || ICON.floor), ROOMS[k][u])), opt('room', null, svg('M5 12h3v4H5zM12.500 12h3v4h-3zM20 12h3v4h-3z'), T('other')));
  const sz = [...SIZES]; if (j.size && !own.size && !sz.includes(j.size)) sz[3] = j.size; $('sizes').replaceChildren(...sz.map(k => opt('size', k, k)), opt('size', null, T('otherS')));
  for (const k of ['room', 'size']) { $('j_' + k).hidden = !own[k]; $('j_' + k).placeholder = k === 'size' ? '2×3 ft' : T('e_roomX'); if (own[k] && document.activeElement !== $('j_' + k)) $('j_' + k).value = j[k]; }
  for (const k of ['area', 'days']) if (document.activeElement !== $('j_' + k)) $('j_' + k).value = j[k]; $('unitT').textContent = T('unit')[j.unit];
}
for (const k of ['area', 'days']) $('j_' + k).oninput = e => { S.touched.add(k); let v = latin(e.target.value).replace(k === 'area' ? /[^\d.]/g : /\D/g, '').replace(/^0+(?=\d)/, '').replace(/(\..*)\./g, '$1').slice(0, k === 'area' ? 7 : 3); if (e.target.value !== v) e.target.value = v; S.job[k] = v; wrong(k); };
for (const k of ['room', 'size']) $('j_' + k).oninput = e => { S.touched.add(k); S.job[k] = words2(e.target.value); wrong(k); };
/** Every detail is needed before the reel is made. Returns true when all are fine. */
function details() {
  const j = S.job; for (const f of ['room', 'area', 'days', 'size']) wrong(f);
  const bad = [!j.room && ['room', own.room ? 'e_roomX' : 'e_room'], !(+j.area > 0) && ['area', 'e_area'], !(+j.days > 0) && ['days', j.days ? 'e_daysX' : 'e_days'], +j.days > 365 && ['days', 'e_daysX'], !/\d/.test(j.size) && ['size', own.size ? 'e_sizeX' : 'e_size']].filter(Boolean);
  for (const b of bad.slice(1).reverse()) { $('e_' + b[0]).textContent = say(b[1]); $('j_' + b[0]).classList.add('no'); } if (bad[0]) wrong(...bad[0]); return !bad.length;
}

/* ---------- the reel ---------- */
const TH = Object.keys(E.THEMES), MU = Object.keys(STYLES), bar = v => { $('prog').firstChild.style.width = Math.round(v * 100) + '%'; };
function phase(p) { const d = p === 'done'; $('vid').hidden = !d; $('cv').hidden = d; $('prog').hidden = p !== 'make'; $('done').hidden = !d; $('done').style.display = d ? 'grid' : 'none'; $('retry').hidden = p !== 'fail'; }
async function build() {
  ctl?.abort(); const me = ctl = new AbortController(), stop = () => { if (me.signal.aborted) throw new Error('stopped'); }; reel = reel || null; go('reel'); phase('make'); bar(0); $('reelT').textContent = T('making'); $('reelN').textContent = T('look'); $('l_n').textContent = ''; $('l_save').disabled = false;
  let lock = null; try { lock = await navigator.wakeLock?.request('screen'); } catch { /* fine */ }
  try {
    const use = V.choose(S.items); let i = 0; for (const p of use) { await V.findHeads(p); stop(); p.blurs = S.hideFaces ? p.heads : []; E.bake(p, !p.clip); bar(++i / use.length * .12); await new Promise(r => setTimeout(r)); }
    const seen = use.some(p => p.heads.length), new0 = use.filter(p => p.role === 'after'), n = S.take, made = store.get('ks.made') || 0, lang = S.ui, th = TH.indexOf(V.colour(new0)), hk = E.hooks(S.job, lang), days = S.job.days ? 1 : 0;
    const v = { photos: use, me: { ...S.me, firm: '' }, job: { ...S.job, city: S.job.city || S.me.city }, hideFaces: S.hideFaces, opts: { lang, theme: TH[(th + n) % TH.length], music: use.some(p => p.clip) && !n ? 'bazaar' : MU[(made + n) % MU.length], hook: hk[(days + n) % hk.length] } };
    $('reelN').textContent = [T('used')(use.length, S.items.length), T('keep')].filter(Boolean).join(' ');
    const r = await E.exportMp4(v, { canvas: $('cv'), signal: me.signal, onProgress: q => bar(.12 + q * .88) }); stop(); if (reel?.url) URL.revokeObjectURL(reel.url);
    const f = new File([r.blob], `karigar-reel-${new Date().toLocaleDateString('en-CA')}.mp4`, { type: 'video/mp4' }); reel = { ...r, file: f, url: URL.createObjectURL(r.blob), text: E.caption(v, lang), v, secs: Math.round((Date.now() - S.t0) / 1000), can: hosted && !!navigator.canShare?.({ files: [f] }) }; store.set('ks.made', made + 1);
    $('vid').src = reel.url; $('vid').play().catch(() => 0); $('faces').hidden = !seen; done(); phase('done');
  } catch (e) { if (e.message !== 'stopped') { console.warn(e); $('reelT').textContent = e.message === 'no-encoder' ? T('noEnc') : T('fail'); $('reelN').textContent = ''; phase('fail'); } }
  if (ctl === me) ctl = null; lock?.release?.();
}
function done() { if (!reel) return; $('reelT').textContent = T('ready'); $('reelN').textContent = ''; $('share').textContent = reel.can ? T('share') : T('save'); $('faces').textContent = T(S.hideFaces ? 'showF' : 'hideF'); $('toLog').hidden = !fieldOn; $('toLog').style.display = fieldOn ? 'grid' : 'none'; }
$('make').onclick = () => { if (!details()) return; S.take = 0; build(); }; $('retry').onclick = build; $('again').onclick = () => { S.take++; $('vid').pause(); build(); }; $('faces').onclick = () => { S.hideFaces = !S.hideFaces; $('vid').pause(); build(); };
$('fresh').onclick = () => { $('vid').pause(); Object.assign(S, { items: [], job: blank(), touched: new Set(), say: '', noOld: false, take: 0, hideFaces: true, t0: 0, seen: '' }); own.room = own.size = false; for (const f of ['room', 'area', 'days', 'size']) wrong(f); $('say').value = ''; reel = null; $('l_ok').checked = false; box('before'); box('after'); keep(); go('old'); };
let dl = null; if (!hosted) claude.use('downloads').then(d => { dl = d; });
async function saveFile(name, blob, note) { if (!hosted) { if (!dl) { note.textContent = T('noSave'); return; } try { await dl.save({ filename: name, data: blob }); note.textContent = T('saved'); } catch (e) { note.textContent = T(e.code === 'declined' ? 'notSaved' : 'noSave'); } return; } const a = el('a', { href: URL.createObjectURL(blob), download: name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 6e4); note.textContent = T('saved'); }
$('share').onclick = async () => { S.sent = true; if (reel.can) try { await navigator.share({ files: [reel.file], text: reel.text }); return; } catch (e) { if (e.name === 'AbortError') return; } saveFile(reel.file.name, reel.blob, $('reelN')); };
$('copy').onclick = async () => { try { await navigator.clipboard.writeText(reel.text); $('reelN').textContent = T('copied'); } catch { $('reelN').textContent = T('copyNo'); } };

/* ---------- field log ---------- */
const book = log({ store, hosted, lang: () => S.ui, saveFile });
$('l_save').onclick = async () => { if (!$('l_ok').checked) { $('l_n').textContent = T('ask'); return; } const j = reel.v.job; try { await book.add({ name: S.me.name, city: j.city, room: j.room, tile: j.tile, size: j.size, area: j.area ? j.area + ' ' + j.unit : '', days: j.days, hard: j.hard.join(' '), photos: S.items.filter(p => !p.clip).length, clips: S.items.filter(p => p.clip).length, voice: !!S.say, secs: reel.secs, reel: true }); $('l_n').textContent = T('logged'); $('l_save').disabled = true; } catch { $('l_n').textContent = T('logNo'); } };

/* ---------- start ---------- */
let voice = null; const findVoice = () => { voice = window.speechSynthesis?.getVoices?.().find(v => /^hi/i.test(v.lang)); document.querySelectorAll('.ask').forEach(a => { a.querySelector('button')?.remove(); if (!voice || S.ui !== 'hi') return; const s = a.closest('section'), b = el('button', { type: 'button', onclick: () => { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(a.querySelector('h1').textContent + '। ' + (s.querySelector(':scope>p[data-i]')?.textContent || '')); u.voice = voice; u.lang = 'hi-IN'; u.rate = .92; speechSynthesis.speak(u); } }, svg('M5 11v6h4l6 5V6L9 11zM19 10a6 6 0 0 1 0 8M22 7a10 10 0 0 1 0 14')); b.setAttribute('aria-label', 'सुनिए'); a.append(b); }); };
if (window.speechSynthesis) speechSynthesis.addEventListener?.('voiceschanged', findVoice);
function words() { document.documentElement.lang = S.ui; document.querySelectorAll('[data-i]').forEach(e => e.textContent = T(e.dataset.i)); $('lang').textContent = S.ui === 'hi' ? 'English' : 'हिंदी'; box('before'); box('after'); know(); more(); done(); findVoice(); route(); }
function boot(hot) { const d = hot && hot.me ? hot : store.get('ks.me'); if (d) { S.ui = d.ui === 'en' ? 'en' : 'hi'; for (const k in S.me) S.me[k] = d.me?.[k] || ''; if (d.say) { S.say = $('say').value = d.say; Object.assign(S.job, d.job); } } showCard(); words(); demo(); }
window.__ks = { S, E, V, get reel() { return reel; } };
if (window.claude?.hot?.ready) claude.hot.ready(boot); else boot(window.claude?.hot?.data);
