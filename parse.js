// Turns a contractor's spoken Hindi / Hinglish / English into job facts.
// Rule-based on purpose: it only reports what was said, and leaves the rest blank.

export const norm = s => (s || '').normalize('NFD').replace(/\u093c/g, '').normalize('NFC').toLowerCase()
  .replace(/[०-९]/g, d => '०१२३४५६७८९'.indexOf(d)).replace(/(\d),(?=\d{3})/g, '$1')
  .replace(/(\d)([^\d.\s])/g, '$1 $2').replace(/([^\d.\s])(\d)/g, '$1 $2');

const tokens = s => norm(s).split(/[^\p{L}\p{M}\p{N}.*×]+/u).map(w => w.replace(/^\.+|\.+$/g, '')).filter(Boolean);

const UNITS = `शून्य|एक|दो|तीन|चार|पांच|छह|सात|आठ|नौ|दस|ग्यारह|बारह|तेरह|चौदह|पंद्रह|सोलह|सत्रह|अठारह|उन्नीस|बीस|इक्कीस|बाईस|तेईस|चौबीस|पच्चीस|छब्बीस|सत्ताईस|अट्ठाईस|उनतीस|तीस|इकतीस|बत्तीस|तैंतीस|चौंतीस|पैंतीस|छत्तीस|सैंतीस|अड़तीस|उनतालीस|चालीस|इकतालीस|बयालीस|तैंतालीस|चौवालीस|पैंतालीस|छियालीस|सैंतालीस|अड़तालीस|उनचास|पचास|इक्यावन|बावन|तिरपन|चौवन|पचपन|छप्पन|सत्तावन|अट्ठावन|उनसठ|साठ|इकसठ|बासठ|तिरसठ|चौंसठ|पैंसठ|छियासठ|सड़सठ|अड़सठ|उनहत्तर|सत्तर|इकहत्तर|बहत्तर|तिहत्तर|चौहत्तर|पचहत्तर|छिहत्तर|सतहत्तर|अठहत्तर|उनासी|अस्सी|इक्यासी|बयासी|तिरासी|चौरासी|पचासी|छियासी|सत्तासी|अट्ठासी|नवासी|नब्बे|इक्यानवे|बानवे|तिरानवे|चौरानवे|पचानवे|छियानवे|सत्तानवे|अट्ठानवे|निन्यानवे`;
const NUM = {};
UNITS.split('|').forEach((w, i) => NUM[norm(w)] = i);
Object.entries({ 'पाँच': 5, 'पाच': 5, 'छः': 6, 'छे': 6, 'छ': 6, 'पन्द्रह': 15, 'पंद्रा': 15, 'पचीस': 25,
  ek: 1, do: 2, teen: 3, tin: 3, char: 4, chaar: 4, paanch: 5, panch: 5, chhe: 6, che: 6, chah: 6, saat: 7, sat: 7, aath: 8, aat: 8, nau: 9, das: 10,
  gyarah: 11, barah: 12, terah: 13, chaudah: 14, pandrah: 15, solah: 16, bees: 20, bis: 20, pachees: 25, pachis: 25, tees: 30, chalis: 40, chaalis: 40, pachas: 50, pachaas: 50, saath: 60, sattar: 70, assi: 80, nabbe: 90,
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, twelve: 12, fifteen: 15, twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90
}).forEach(([k, v]) => NUM[norm(k)] = v);
const MULT = { 'सौ': 100, 'सो': 100, sau: 100, hundred: 100, 'हजार': 1000, hazar: 1000, hazaar: 1000, hajar: 1000, thousand: 1000 };
const HALF = { 'डेढ': 1.5, dedh: 1.5, 'ढाई': 2.5, dhai: 2.5, adhai: 2.5, 'अढाई': 2.5 };
const PRE = { 'साढे': .5, saadhe: .5, sadhe: .5, 'सवा': .25, sava: .25, 'पौने': -.25, paune: -.25 };

/** Replace spoken numbers with digits: "एक सौ बीस" -> 120, "साढ़े तीन सौ" -> 350. */
export function digits(list) {
  const out = []; let total = 0, cur = null, pre = 0, last = '';
  const flush = () => { if (cur !== null || total) out.push(String(total + (cur ?? 0))); else if (pre) out.push(String(1 + pre)); total = 0; cur = null; pre = 0; last = ''; };
  list.forEach((w, i) => {
    const lit = /^\d+(\.\d+)?$/.test(w) ? +w : null, u = lit ?? NUM[w] ?? HALF[w];
    if (w in PRE) { flush(); pre = PRE[w]; last = 'p'; }
    else if (u !== undefined && u !== null) {
      if (last === 'u') flush();
      cur = (cur ?? 0) + u + pre; pre = 0; last = 'u';
    } else if (w in MULT) {
      if (last === 'm' && MULT[w] < 1000) flush();
      const base = (cur ?? 1) + (cur === null ? pre : 0); pre = 0;
      if (MULT[w] === 1000) { total = (total + base) * 1000; cur = null; } else { total += base * 100; cur = null; }
      last = 'm';
    } else { flush(); out.push(w); }
  });
  flush();
  return out;
}

const T = (hi, hl, en, words, g = 'm') => ({ hi, hl, en, g, re: words.split('|').map(norm) });
export const ROOMS = {
  bathroom: T('बाथरूम', 'bathroom', 'bathroom', 'बाथरूम|बाथ रूम|बाथरुम|bathroom|bath room|washroom|वॉशरूम|वाशरूम|toilet|टॉयलेट|टायलेट|लैट्रिन|गुसलखाना'),
  kitchen: T('किचन', 'kitchen', 'kitchen', 'किचन|किचेन|रसोई|kitchen|rasoi|platform|प्लेटफॉर्म'),
  pooja: T('पूजा घर', 'pooja room', 'pooja room', 'पूजा|मंदिर|pooja|puja|mandir'),
  stairs: T('सीढ़ी', 'seedhi', 'staircase', 'सीढ़ी|सीढ़ियां|सीढ़ियों|सीढ़ियाँ|जीना|stairs|staircase|seedhi|sidhi', 'f'),
  balcony: T('बालकनी', 'balcony', 'balcony', 'बालकनी|बाल्कनी|balcony|balcany', 'f'),
  terrace: T('छत', 'chhat', 'terrace', 'छत|टेरेस|terrace|chhat|chat ki', 'f'),
  parking: T('पार्किंग', 'parking', 'parking', 'पार्किंग|parking|आंगन|aangan', 'f'),
  elevation: T('एलिवेशन', 'elevation', 'elevation', 'एलिवेशन|elevation|फ्रंट|front wall|बाहर की दीवार'),
  bedroom: T('बेडरूम', 'bedroom', 'bedroom', 'बेडरूम|बेड रूम|bedroom|bed room'),
  hall: T('हॉल', 'hall', 'living room', 'हॉल|हाल|ड्रॉइंग रूम|ड्राइंग रूम|लिविंग रूम|hall|living room|drawing room'),
  shop: T('दुकान', 'dukaan', 'shop', 'दुकान|शोरूम|dukan|dukaan|shop|showroom', 'f'),
  floor: T('फ़र्श', 'floor', 'floor', 'फर्श|फ्लोर|floor|flooring|farsh')
};
export const TILES = {
  vitrified: T('विट्रिफाइड', 'vitrified', 'vitrified', 'विट्रिफाइड|विट्रीफाइड|विट्रिफाईड|वेट्रिफाइड|vitrified|vetrified|gvt|pgvt|जीवीटी|डबल चार्ज|double charge'),
  granite: T('ग्रेनाइट', 'granite', 'granite', 'ग्रेनाइट|granite'),
  marble: T('मार्बल', 'marble', 'marble', 'मार्बल|संगमरमर|marble|marbal|italian|इटालियन'),
  ceramic: T('सिरेमिक', 'ceramic', 'ceramic', 'सिरेमिक|सेरेमिक|सिरामिक|ceramic'),
  mosaic: T('मोज़ेक', 'mosaic', 'mosaic', 'मोज़ेक|मोजैक|mosaic|हाईलाइटर|highlighter'),
  wooden: T('वुडन', 'wooden', 'wood-look', 'वुडन|वुडेन|लकड़ी जैसी|wooden|wood look'),
  subway: T('सबवे', 'subway', 'subway', 'सबवे|subway'),
  kota: T('कोटा स्टोन', 'Kota stone', 'Kota stone', 'कोटा स्टोन|कोटा पत्थर|kota stone'),
  matt: T('मैट', 'matt', 'matt', 'मैट|मेट फिनिश|matt|matte|एंटी स्किड|anti skid|antiskid')
};
export const HARD = {
  old: T('पुरानी टाइल हटाकर नई लगाई', 'purani tile hatakar nayi lagayi', 'Old tiles removed first', 'पुरानी टाइल|पुराना टाइल|पुरानी टाइलें|purani tile|purana tile|old tile'),
  uneven: T('दीवार टेढ़ी थी, सीधी की', 'deewar tedhi thi, seedhi ki', 'Crooked wall made straight', 'टेढ़ी|टेढ़ा|दीवार सीधी नहीं|tedhi|tedha|uneven|out of plumb|ऊबड़ खाबड़'),
  slope: T('पानी का ढलान सही बनाया', 'paani ka dhalaan sahi banaya', 'Drain slope set right', 'ढलान|ढाल|स्लोप|slope|dhalan|dhaal'),
  mitre: T('45° कोने की कटिंग', '45° kone ki cutting', '45° mitred corners', '45 डिग्री|45 degree|पैंतालीस डिग्री|माइटर|mitre|miter|कोने की कटिंग|कोना काट|corner cutting|कॉर्नर कटिंग|कार्नर कटिंग'),
  big: T('बड़ी टाइल, बिना लेवल फ़र्क', 'badi tile, level ekdum barabar', 'Large tiles, laid dead level', 'बड़ी टाइल|बड़े साइज|बड़ा साइज|badi tile|bade size|large tile|big tile|लेवल मिला|level mila'),
  seepage: T('सीलन का इलाज किया', 'seelan ka ilaaj kiya', 'Damp wall treated', 'सीलन|लीकेज|रिसाव|seelan|leakage|seepage|dampness'),
  pattern: T('डिज़ाइन मिलाकर लगाई', 'design mila kar lagayi', 'Pattern matched across tiles', 'डिजाइन मिला|पैटर्न|बुकमैच|बुक मैच|pattern|bookmatch|book match|design mila|हेरिंगबोन|herringbone'),
  niche: T('दीवार में नीश बनाई', 'deewar mein niche banayi', 'Built a wall niche', 'नीश|निश|niche|आला बनाया'),
  tight: T('तंग जगह में काम', 'tang jagah mein kaam', 'Worked in a tight space', 'तंग जगह|छोटी जगह|जगह कम|tight space|chhoti jagah|jagah kam')
};
const CITY = 'रायपुर:Raipur|नागपुर:Nagpur|भिलाई:Bhilai|दुर्ग:Durg|बिलासपुर:Bilaspur|कोरबा:Korba|राजनांदगांव:Rajnandgaon|जगदलपुर:Jagdalpur|अंबिकापुर:Ambikapur|धमतरी:Dhamtari|महासमुंद:Mahasamund|पिलानी:Pilani|झुंझुनू:Jhunjhunu|चिड़ावा:Chirawa|सीकर:Sikar|चूरू:Churu|लोहारू:Loharu|राजगढ़:Rajgarh|हिसार:Hisar|जयपुर:Jaipur|जोधपुर:Jodhpur|उदयपुर:Udaipur|अजमेर:Ajmer|बीकानेर:Bikaner|अलवर:Alwar|दिल्ली:Delhi|नोएडा:Noida|गुड़गांव:Gurgaon|गुरुग्राम:Gurugram|गाजियाबाद:Ghaziabad|फरीदाबाद:Faridabad|मुंबई:Mumbai|पुणे:Pune|ठाणे:Thane|नासिक:Nashik|औरंगाबाद:Aurangabad|अमरावती:Amravati|वर्धा:Wardha|गोंदिया:Gondia|चंद्रपुर:Chandrapur|भोपाल:Bhopal|इंदौर:Indore|जबलपुर:Jabalpur|ग्वालियर:Gwalior|उज्जैन:Ujjain|लखनऊ:Lucknow|कानपुर:Kanpur|वाराणसी:Varanasi|बनारस:Banaras|आगरा:Agra|मेरठ:Meerut|गोरखपुर:Gorakhpur|प्रयागराज:Prayagraj|पटना:Patna|गया:Gaya|मुजफ्फरपुर:Muzaffarpur|रांची:Ranchi|जमशेदपुर:Jamshedpur|धनबाद:Dhanbad|कोलकाता:Kolkata|भुवनेश्वर:Bhubaneswar|कटक:Cuttack|संबलपुर:Sambalpur|अहमदाबाद:Ahmedabad|सूरत:Surat|वडोदरा:Vadodara|राजकोट:Rajkot|मोरबी:Morbi|चंडीगढ़:Chandigarh|लुधियाना:Ludhiana|अमृतसर:Amritsar|देहरादून:Dehradun|हैदराबाद:Hyderabad|बेंगलुरु:Bengaluru|बैंगलोर:Bangalore|चेन्नई:Chennai|गोवा:Goa|कोटा:Kota';
export const CITIES = CITY.split('|').map(p => { const [hi, en] = p.split(':'); return { hi, en, k: [norm(hi), en.toLowerCase()] }; });

const find = (dict, text) => Object.keys(dict).map(id => [id, Math.min(...dict[id].re.map(w => { const i = text.indexOf(' ' + w); return i < 0 ? 1e9 : i; }))]).filter(x => x[1] < 1e9);

/** -> {room, tile, size, area, unit, city, days, hard[]} ; anything not said stays ''. */
export function parseJob(raw) {
  const tk = digits(tokens(raw)), text = ' ' + tk.join(' ') + ' ', job = { room: '', tile: '', size: '', area: '', unit: 'sqft', city: '', days: '', hard: [] };
  // "floor" is said about every room, so a named room always wins over it.
  const rooms = find(ROOMS, text).sort((a, b) => (a[0] === 'floor') - (b[0] === 'floor') || a[1] - b[1]);
  if (rooms.length) job.room = rooms[0][0];
  const t = find(TILES, text).sort((a, b) => a[1] - b[1]);
  if (t.length) job.tile = t[0][0];
  const n = '(\\d+(?:\\.\\d+)?)', by = '(?:x|×|\\*|by|bai|बाय|बाई|बाइ|बाए|गुणा|into|इनटू)';
  let m = text.match(new RegExp(` ${n} ${by} ${n} `));
  if (m) {
    let [a, b] = [+m[1], +m[2]];
    const mm = a >= 100, inch = !mm && (a > 8 || b > 8);
    job.size = `${a}×${b}` + (mm ? ' mm' : inch ? ' in' : ' ft');
  }
  m = text.match(new RegExp(` ${n} (?:(?:स्क्वायर|स्क्वेयर|स्क्वैर|वर्ग|square|sq\\.?|sqare) ?(?:फीट|फुट|फिट|फ़ीट|feet|foot|fit|ft\\.?)|sqft|sft|एसएफटी)(?= )`));
  if (m) job.area = m[1];
  else if ((m = text.match(new RegExp(` ${n} (?:गज|gaj|वर्ग गज)(?= )`)))) { job.area = m[1]; job.unit = 'gaj'; }
  else if ((m = text.match(new RegExp(` ${n} (?:(?:स्क्वायर|स्क्वेयर|वर्ग|square|sq) ?)(?:मीटर|meter|metre|m)(?= )`)))) { job.area = m[1]; job.unit = 'sqm'; }
  if ((m = text.match(new RegExp(` ${n} (?:दिन|दिनों|din|dino|days?)(?= )`)))) job.days = String(Math.ceil(+m[1]));
  else if ((m = text.match(new RegExp(` ${n} (?:हफ्ते|हफ्ता|हफ्तों|hafte|hafta|weeks?)(?= )`)))) job.days = String(Math.round(+m[1] * 7));
  // "कोटा स्टोन" is a stone, not the city.
  const cityText = text.replace(/ कोटा (स्टोन|पत्थर)| kota stone/g, ' ');
  const c = CITIES.map(c => [c, Math.min(...c.k.map(w => { const i = cityText.indexOf(' ' + w + ' '); return i < 0 ? 1e9 : i; }))]).filter(x => x[1] < 1e9 && !(x[0].en === 'Gaya')).sort((a, b) => a[1] - b[1]);
  if (c.length) job.city = c[0][0].en;
  job.hard = find(HARD, text).sort((a, b) => a[1] - b[1]).slice(0, 2).map(x => x[0]);
  return job;
}

export const cityIn = (city, lang) => { const c = CITIES.find(c => c.k.includes(norm(city).trim())); return c ? (lang === 'hi' ? c.hi : c.en) : city; };
