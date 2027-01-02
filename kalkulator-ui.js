/* Interfejs kalkulatora. Korzysta z kalkulator.js (obliczenia) oraz z VEHICLES i funkcji pomocniczych z index.html. */
'use strict';

/* ---------- Dokąd trafia prośba o wycenę ----------
   url: adres formularza, np. 'https://twojadomena.pl/wycena' (dane trafią do parametrów adresu).
   email: skrzynka, na którą otworzy się gotowa wiadomość. Gdy oba są puste, użytkownik sam wybiera adresata. */
const LEAD = { url: '', email: '' };

/* ---------- Warianty finansowe modeli ----------
   a = auto rozważane, b = benchmark używany: { price, label, age (miesiące), drive, fuel (l/100 km), cc, kind (do akcyzy), low (CO2 < 50 g/km) }.
   est: true oznacza cenę szacunkową, bez pokrycia w sprawdzonych ofertach. b dziedziczy brakujące pola po a. */
const FIN = {
  terramar: { tag: 'Demo / nowe', a: { price: 202900, label: 'VZ 2.0 TSI 265 KM, 2026', age: 0, drive: 'benzyna', fuel: 8.4, cc: 1984, kind: 'ice' }, b: { price: 132000, label: 'Cupra Formentor 2.0 TSI, 2023', age: 42, fuel: 8.4 } },
  tiguan: { tag: 'Nowe', a: { price: 189000, label: '1.5 eTSI R-Line Plus, 2026', age: 0, drive: 'benzyna', fuel: 6.2, cc: 1498, kind: 'mhev' }, b: { price: 129000, label: 'Tiguan Allspace 2.0 TDI 4Motion, 2022', age: 53, drive: 'diesel', fuel: 6.3, cc: 1968, kind: 'ice' } },
  kuga: { tag: 'Nowe', a: { price: 171000, label: '2.5 FHEV ST-Line X, 2026', age: 0, drive: 'hev', fuel: 5.4, cc: 2488, kind: 'hev' }, b: { price: 125000, label: '2.5 FHEV, 2023', age: 42, fuel: 5.7 } },
  compass: { tag: 'Nowe', a: { price: 153290, label: '1.2 e-Hybrid Summit, 2026', age: 0, drive: 'benzyna', fuel: 6.3, cc: 1199, kind: 'mhev' }, b: { price: 92000, label: '1.5 e-Hybrid poprzedniej generacji, 2023', age: 42, cc: 1469 } },
  zrv: { tag: 'Nowe', a: { price: 163900, label: 'e:HEV Sport, 2026', age: 0, drive: 'hev', fuel: 5.8, cc: 1993, kind: 'hev' }, b: { price: 134000, label: 'e:HEV Sport, 2023', age: 42 } },
  glb: { tag: 'Prawie nowe', a: { price: 185000, label: '220d 4MATIC, 2025', age: 14, drive: 'diesel', fuel: 6, cc: 1950, kind: 'mhev' }, b: { price: 120000, label: '220d 4MATIC, 2020', age: 76, kind: 'ice' } },
  xc60: { tag: 'Nowe', a: { price: 253900, label: 'B5 AWD Ultra Black Edition, 2026', age: 0, drive: 'benzyna', fuel: 7.8, cc: 1969, kind: 'mhev' }, b: { price: 158000, label: 'B5 AWD, 2023', age: 42 } },
  x3: { tag: 'Młodsze używane', a: { price: 199000, label: 'xDrive30i, 2024', age: 30, drive: 'benzyna', fuel: 7.9, cc: 1998, kind: 'mhev' }, b: { price: 179900, label: 'xDrive30i, 2022', age: 54 } },
  q5: { tag: 'Młodsze używane', a: { price: 178000, label: '40 TDI quattro, 2023', age: 42, drive: 'diesel', fuel: 6.3, cc: 1968, kind: 'mhev' }, b: { price: 130000, label: '40 TDI quattro, 2022', age: 56 } },
  cx60: { tag: 'Prawie nowe', a: { price: 197900, label: '3.3 D 254 KM AWD, 2025', age: 18, drive: 'diesel', fuel: 5.9, cc: 3283, kind: 'mhev' }, b: { price: 170000, label: '3.3 D 254 KM AWD, 2023', age: 42 } },
  nx: { tag: 'Prawie nowe', a: { price: 219900, label: '350h Prestige AWD, 2025', age: 14, drive: 'hev', fuel: 6.2, cc: 2487, kind: 'hev' }, b: { price: 185000, label: '350h, 2023', age: 42 } },
  crv: { tag: 'Nowe', a: { price: 204900, label: 'e:HEV Elegance AWD, 2026', age: 0, drive: 'hev', fuel: 6.7, cc: 1993, kind: 'hev' }, b: { price: 115000, label: 'e:HEV poprzedniej generacji, 2022', age: 54, fuel: 7, est: true } },
  outlander: { tag: 'Demo', a: { price: 209900, label: 'PHEV Instyle, 2026', age: 3, drive: 'phev', fuel: 7.2, cc: 2360, kind: 'phev', low: true }, b: { price: 85000, label: 'PHEV poprzedniej generacji, 2020', age: 78, fuel: 8 } },
  tayron: { tag: 'Nowe', a: { price: 212500, label: '2.0 TSI 4Motion R-Line Plus, 2026', age: 0, drive: 'benzyna', fuel: 8, cc: 1984, kind: 'ice' }, b: { price: 129000, label: 'Tiguan Allspace 2.0 TDI 4Motion, 2022', age: 53, drive: 'diesel', fuel: 6.3, cc: 1968 } },
  kodiaq: { tag: 'Nowe', a: { price: 199100, label: '2.0 TDI 193 KM 4x4 Selection, 2026', age: 0, drive: 'diesel', fuel: 6.7, cc: 1968, kind: 'ice' }, b: { price: 149900, label: '2.0 TDI Style poprzedniej generacji, 2023', age: 42, fuel: 7.2 } },
  p5008: { tag: 'Nowe', a: { price: 162300, label: '1.2 Hybrid 145 GT, 2025, z placu', age: 0, drive: 'benzyna', fuel: 7.1, cc: 1199, kind: 'mhev' }, b: { price: 113000, label: '1.5 BlueHDi poprzedniej generacji, 2023', age: 42, drive: 'diesel', fuel: 5.8, cc: 1499, kind: 'ice' } },
  santafe: { tag: 'Nowe', a: { price: 248665, label: '1.6 HEV Calligraphy 4WD, 2026', age: 0, drive: 'hev', fuel: 7.2, cc: 1598, kind: 'hev' }, b: { price: 165000, label: '1.6 HEV Platinum 4WD, 2023', age: 42 } },
  gle: { tag: 'Nowe', a: { price: 419000, label: 'po liftingu, wersja bazowa', age: 0, drive: 'diesel', fuel: 7.3, cc: 1993, kind: 'mhev' }, b: { price: 270000, label: '400d 4MATIC, 2021', age: 66, fuel: 7.9, cc: 2925, kind: 'ice', est: true } },
  touareg: { tag: 'Młodsze używane', a: { price: 300000, label: '3.0 V6 TDI R-Line, 2023', age: 42, drive: 'diesel', fuel: 7.8, cc: 2967, kind: 'ice' }, b: { price: 150000, label: '3.0 V6 TDI, 2021', age: 66 } },
  gx: { tag: 'Nowe', a: { price: 687000, label: 'GX 550, 2026, z importu', age: 0, drive: 'benzyna', fuel: 12.3, cc: 3445, kind: 'ice', est: true }, b: { price: 430000, label: 'GX 550, 2024', age: 30, est: true } },
  grandcherokee: { tag: 'Młodsze używane', a: { price: 299900, label: 'WL 2.0 4xe PHEV, 2023', age: 40, drive: 'phev', fuel: 10.5, cc: 1995, kind: 'phev', est: true }, b: { price: 110000, label: 'WK2 3.6 V6, 2019', age: 90, drive: 'benzyna', fuel: 11.5, cc: 3604, kind: 'ice' } },
  v90cc: { tag: 'Młodsze używane', a: { price: 239900, label: 'B5 AWD diesel, Selekt, 2024', age: 28, drive: 'diesel', fuel: 6.5, cc: 1969, kind: 'mhev' }, b: { price: 175000, label: 'B5 AWD diesel, 2022', age: 54 } },
  v60cc: { tag: 'Młodsze używane', a: { price: 189900, label: 'B5 AWD, 2024', age: 30, drive: 'benzyna', fuel: 7.4, cc: 1969, kind: 'mhev' }, b: { price: 155000, label: 'B5 AWD, 2022', age: 54, est: true } },
  allroad: { tag: 'Młodsze używane', a: { price: 299900, label: '50 TDI quattro, 2023', age: 42, drive: 'diesel', fuel: 7, cc: 2967, kind: 'mhev' }, b: { price: 170000, label: '50 TDI quattro, 2021', age: 66 } },
  allterrain: { tag: 'Nowe', a: { price: 325500, label: '220d 4MATIC, S214', age: 0, drive: 'diesel', fuel: 6.2, cc: 1993, kind: 'mhev' }, b: { price: 140000, label: '220d 4MATIC, S213, 2020', age: 78, cc: 1950, kind: 'ice' } },
  outback: { tag: 'Młodsze używane', a: { price: 212900, label: '2.5i Platinum, 2024', age: 30, drive: 'benzyna', fuel: 8.6, cc: 2498, kind: 'ice' }, b: { price: 149000, label: '2.5i, 2022', age: 54 } },
  superb: { tag: 'Młodsze używane', a: { price: 155000, label: 'Superb Scout 2.0 TDI, 2022', age: 54, drive: 'diesel', fuel: 6.2, cc: 1968, kind: 'ice' }, b: { price: 119000, label: 'Superb Scout 2.0 TDI, 2020', age: 78 } }
};
Object.values(FIN).forEach(f => { f.b = Object.assign({}, f.a, { est: false }, f.b); });

/* ---------- Ustawienia domyślne (założenia, wszystkie do zmiany w formularzu) ---------- */
const MODES = { leasing: 'Leasing', najem: 'Najem', kredyt: 'Kredyt' };
const KINDS = { ice: 'Spalinowy', mhev: 'Miękka hybryda (MHEV)', hev: 'Hybryda (HEV)', phev: 'Plug-in (PHEV)' };
const TAXES = { cit9: 'CIT 9%', cit19: 'CIT 19%', pit12: 'PIT 12%', pit32: 'PIT 32%', pit19: 'PIT liniowy 19%', ryczalt: 'Ryczałt' };
const CHOICES = { mode: MODES, tax: TAXES, kind: KINDS, ref: { pl: 'Salon PL, bezwypadkowe', de: 'Import DE pod dom' } };
const FLAGS = ['b2b', 'firm', 'margin', 'pack'];
const BASE = {
  mode: 'leasing', b2b: false, tax: 'cit9', firm: false, margin: false, ref: 'pl', months: 48, down: 20, buyout: 30,
  rLeasingA: 7.5, rLeasingB: 8.5, rNajemA: 8, rNajemB: 9, rKredytA: 9, rKredytB: 10, fee: 2, pack: true, packPrice: 250,
  km: 20000, city: 40, highway: 30, electric: 50, petrol: 6.2, diesel: 7.1, energy: 1.1, insA: 3, insB: 3.5, transport: 3500, formal: 1500
};
const RANGE = {
  priceA: [0, 2000000], priceB: [0, 2000000], priceDe: [0, 2000000], cc: [0, 8000], months: [12, 84], down: [0, 45], buyout: [1, 45], fee: [0, 20], packPrice: [0, 5000],
  km: [5000, 60000], city: [0, 100], highway: [0, 100], electric: [0, 100], petrol: [0, 20], diesel: [0, 20], energy: [0, 10], insA: [0, 20], insB: [0, 20], transport: [0, 50000], formal: [0, 50000]
};
['rLeasingA', 'rLeasingB', 'rNajemA', 'rNajemB', 'rKredytA', 'rKredytB'].forEach(k => { RANGE[k] = [0, 40]; });
/* Nazwy parametrów w adresie. Pola bez polskiej nazwy zapisują się pod własnym kluczem. */
const PARAM = { id: 'auto', mode: 'tryb', down: 'wplata', months: 'okres', buyout: 'wykup', priceA: 'cena', priceB: 'cena_uzywane', priceDe: 'cena_de', ref: 'benchmark_typ', km: 'przebieg' };
const paramOf = k => PARAM[k] || k;

const defaultsFor = id => {
  const f = FIN[id];
  return Object.assign({ id }, BASE, { priceA: f.a.price, priceB: f.b.price, priceDe: Math.round(f.b.price * 0.88 / 1000) * 1000, cc: f.b.cc, kind: f.b.kind });
};
/* Czyści dane z adresu i z pamięci przeglądarki: tylko znane pola, wartości w zakresach. */
function cleanCalc(raw) {
  if (!raw || !Object.hasOwn(FIN, raw.id)) return null;
  const s = defaultsFor(raw.id);
  Object.keys(RANGE).forEach(k => { const x = raw[k]; if (x !== undefined && x !== null && x !== '' && Number.isFinite(Number(x))) s[k] = Kalkulator.clamp(x, ...RANGE[k]); });
  Object.keys(CHOICES).forEach(k => { if (typeof raw[k] === 'string' && Object.hasOwn(CHOICES[k], raw[k])) s[k] = raw[k]; });
  FLAGS.forEach(k => { if (raw[k] !== undefined) s[k] = raw[k] === true || raw[k] === '1'; });
  return fitMode(s);
}
function fitMode(s) {
  const L = Kalkulator.LIMITS[s.mode];
  s.down = Kalkulator.clamp(s.down, ...L.down); s.months = Kalkulator.clamp(s.months, ...L.months);
  if (L.km) s.km = Kalkulator.clamp(s.km, ...L.km);
  if (s.city + s.highway > 100) s.highway = 100 - s.city;
  return s;
}

/* ---------- Obliczenia dla pary aut ---------- */
function compute(s) {
  const f = FIN[s.id], v = byId(s.id), M = s.mode[0].toUpperCase() + s.mode.slice(1);
  const imp = Kalkulator.calcImport({ price: s.priceDe, cc: s.cc, kind: s.kind, transport: s.transport, formalities: s.formal });
  const one = (c, side, price) => Kalkulator.calcTCO({
    mode: s.mode, price, rate: s['r' + M + side], months: s.months, downPct: s.down, buyoutPct: s.buyout, feePct: s.fee, segment: v.category, age: c.age,
    kmYear: s.km, cityPct: s.city, highwayPct: s.highway, electricPct: s.electric, drive: c.drive, fuel: c.fuel, fuelPrice: c.drive === 'diesel' ? s.diesel : s.petrol, energyPrice: s.energy,
    insurancePct: s['ins' + side], servicePack: s.pack, packPrice: s.packPrice, b2b: s.b2b, taxForm: s.tax, businessOnly: s.firm, costLimit: c.low ? 'low' : 'standard',
    vatMargin: side === 'B' && s.margin
  });
  const priceB = s.ref === 'de' ? imp.total : s.priceB;
  const a = one(f.a, 'A', s.priceA), b = one(f.b, 'B', priceB), net = s.b2b && s.mode !== 'kredyt';
  const pay = r => net ? r.fin.net : r.fin.gross;
  return { f, v, a, b, imp, priceB, net, payA: pay(a), payB: pay(b), diffPay: pay(a) - pay(b), diffTco: a.monthly - b.monthly };
}
/* Rata pokazywana na kartach i w tabelach: leasing brutto z ustawieniami domyślnymi. */
const quickPay = v => compute(defaultsFor(v.id)).payA;
const money = n => (Math.round(n) < 0 ? '−' : '') + zl(Math.abs(Math.round(n)));
const pct = n => String(Math.round(n * 100) / 100).replace('.', ',') + '%';
const QUICK_NOTE = `Leasing na ${BASE.months} mies., wpłata ${BASE.down}%, wykup ${BASE.buyout}%, oprocentowanie ${pct(BASE.rLeasingA)}. Kalkulacja poglądowa.`;

/* ---------- Pamięć przeglądarki ---------- */
const STORE = 'zcars-kalkulacje', MAX_SAVED = 30;
function readSaved() {
  try {
    const list = JSON.parse(localStorage.getItem(STORE) || '[]');
    return (Array.isArray(list) ? list : []).map(x => ({ key: String(x && x.key), at: Number(x && x.at) || 0, s: cleanCalc(x && x.s) })).filter(x => x.s);
  } catch (e) { return []; }
}
function writeSaved(list) {
  try { localStorage.setItem(STORE, JSON.stringify(list)); return true; } catch (e) { return false; }
}
function syncSavedCount() {
  const n = readSaved().length;
  $('savedBtn').hidden = !n;
  $('savedBtn').textContent = `Zapisane kalkulacje (${n})`;
}

/* ---------- Adres i lead ---------- */
function calcParams(s) {
  const base = defaultsFor(s.id), p = new URLSearchParams(), always = ['id', 'mode', 'down', 'months', 'priceA', 'priceB'];
  Object.keys(base).forEach(k => { if (always.includes(k) || s[k] !== base[k]) p.set(paramOf(k), typeof s[k] === 'boolean' ? (s[k] ? '1' : '0') : s[k]); });
  return p;
}
const calcLink = s => location.href.split(/[?#]/)[0] + '?' + calcParams(s);
function calcFromUrl() {
  const q = new URLSearchParams(location.search), raw = {};
  if (!q.has(PARAM.id)) return null;
  Object.keys(BASE).concat('id', 'priceA', 'priceB', 'priceDe', 'cc', 'kind').forEach(k => { if (q.has(paramOf(k))) raw[k] = q.get(paramOf(k)); });
  return cleanCalc(raw);
}
function leadText(s, r) {
  const u = r.net ? 'netto' : 'brutto', B = s.ref === 'de' ? 'import DE' : 'salon PL';
  return [`Proszę o wycenę: ${r.v.name}, ${r.f.a.label}`, `Cena auta: ${money(s.priceA)} brutto`,
    `Finansowanie: ${MODES[s.mode].toLowerCase()} ${s.b2b ? 'dla firmy' : 'dla osoby prywatnej'}, ${s.months} mies., wpłata ${s.down}% (${money(r.a.fin.down)} brutto)${s.mode === 'leasing' ? `, wykup ${s.buyout}%` : ''}`,
    `Szacowana rata: ${money(r.payA)} ${u}`, `Benchmark używany (${B}): ${r.f.b.label}, ${money(r.priceB)}, rata ${money(r.payB)} ${u}`,
    `Różnica w racie: ${money(r.diffPay)} miesięcznie`, `Przebieg: ${nf(s.km)} km rocznie`, `Kalkulacja: ${calcLink(s)}`].join('\n');
}
function leadUrl(s, r) {
  const p = calcParams(s);
  p.set('model', `${r.v.name} ${r.f.a.label}`); p.set('rata', Math.round(r.payA)); p.set('rata_typ', r.net ? 'netto' : 'brutto');
  p.set('benchmark', r.f.b.label); p.set('benchmark_cena', Math.round(r.priceB)); p.set('benchmark_rata', Math.round(r.payB));
  return LEAD.url + (LEAD.url.includes('?') ? '&' : '?') + p;
}
async function copyText(text, ok) {
  try { await navigator.clipboard.writeText(text); toast(ok); }
  catch (e) { toast('Przeglądarka zablokowała kopiowanie. Zaznacz tekst i skopiuj go ręcznie.'); return false; }
  return true;
}

/* ---------- Widok ---------- */
let S = null;
const FMT = {
  down: v => `${v}%`, buyout: v => `${v}%`, months: v => `${v} mies.`, km: v => `${nf(v)} km`, city: v => `${v}%`, highway: v => `${v}%`, electric: v => `${v}%`
};
const slider = (k, label, min, max, step) => `<div><label for="c-${k}" class="flex justify-between gap-3 text-sm"><span>${label}</span><output id="o-${k}" for="c-${k}" class="num font-semibold text-right">${FMT[k](S[k])}</output></label>
  <input id="c-${k}" data-c="${k}" type="range" min="${min}" max="${max}" step="${step}" value="${S[k]}" class="mt-1 w-full h-8 accent-(--accent)"></div>`;
const amount = (k, label, unit, step) => `<label class="block text-sm"><span class="block mb-1">${label}</span><span class="relative block"><input data-c="${k}" type="number" inputmode="decimal" min="${RANGE[k][0]}" max="${RANGE[k][1]}" step="${step || 'any'}" value="${S[k]}" class="field num pr-16"><span class="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted pointer-events-none">${unit}</span></span></label>`;
const flag = (k, label) => `<label class="flex items-center gap-2 min-h-11 text-sm"><input type="checkbox" data-c="${k}" class="size-5 shrink-0 accent-(--accent)" ${S[k] ? 'checked' : ''}><span>${label}</span></label>`;
const choose = (k, label, opts) => `<label class="block text-sm"><span class="block mb-1">${label}</span><select data-c="${k}" class="field">${Object.entries(opts).map(([x, l]) => `<option value="${x}" ${x === S[k] ? 'selected' : ''}>${l}</option>`).join('')}</select></label>`;
const seg = (k, label, opts) => `<fieldset><legend class="text-sm font-semibold mb-2">${label}</legend><div class="flex flex-wrap gap-2">${opts.map(([x, l]) => `<label class="chip"><input type="radio" class="sr-only" name="c-${k}" data-c="${k}" value="${x}" ${String(S[k]) === String(x) ? 'checked' : ''}>${l}</label>`).join('')}</div></fieldset>`;
const group = (title, html, note) => `<section class="border-t border-line pt-5"><h3 class="font-bold mb-3">${title}</h3><div class="grid gap-4 sm:grid-cols-2">${html}</div>${note ? `<p class="mt-3 text-xs text-muted">${note}</p>` : ''}</section>`;

function formHtml() {
  const f = FIN[S.id], L = Kalkulator.LIMITS[S.mode], M = S.mode[0].toUpperCase() + S.mode.slice(1), phev = [f.a, f.b].some(c => c.drive === 'phev');
  return `
    <label class="block text-sm font-semibold"><span class="block mb-1">Model</span><select data-c="id" class="field font-normal">${Object.keys(CATS).filter(c => c !== 'all').map(c => `<optgroup label="${CATS[c]}">${VEHICLES.filter(v => v.category === c).map(v => `<option value="${v.id}" ${v.id === S.id ? 'selected' : ''}>${v.name}</option>`).join('')}</optgroup>`).join('')}</select></label>
    ${seg('mode', 'Finansowanie', Object.entries(MODES))}
    ${seg('b2b', 'Kto finansuje', [[false, 'Osoba prywatna (B2C)'], [true, 'Firma (B2B)']])}
    ${S.b2b ? group('Tarcza podatkowa', choose('tax', 'Forma opodatkowania', TAXES) + `<div class="sm:self-end">${flag('firm', 'Auto tylko do celów firmowych (100% VAT)')}</div>`, 'Bez tego zaznaczenia odliczamy 50% VAT i 75% kosztów eksploatacji. Limit wartości auta w kosztach od 2026 r.: 100 tys. zł, a przy emisji CO₂ poniżej 50 g/km 150 tys. zł.') : ''}
    ${group('Auto i umowa', amount('priceA', `Cena: ${f.tag.toLowerCase()}, brutto`, 'zł', 100) + slider('down', 'Wpłata własna', ...L.down, 1) + slider('months', 'Okres', ...L.months, 1) +
      (S.mode === 'leasing' ? slider('buyout', 'Wykup', ...L.buyout, 1) : '') + (S.mode === 'kredyt' ? amount('fee', 'Prowizja (doliczona do kredytu)', '%') : '') +
      (S.mode === 'najem' ? `<div>${flag('pack', 'Pakiet serwis i opony')}</div>${S.pack ? amount('packPrice', 'Cena pakietu, brutto', 'zł/mies.') : ''}` : '') +
      amount('r' + M + 'A', `Oprocentowanie: ${f.tag.toLowerCase()}`, '% rocznie') + amount('r' + M + 'B', 'Oprocentowanie: używane', '% rocznie'),
      S.mode === 'najem' ? 'Ratę najmu liczymy z szacowanej wartości auta na koniec umowy.' : 'Oprocentowanie to założenie wyjściowe. Wpisz stawkę ze swojej oferty.')}
    <section class="border-t border-line pt-5"><h3 class="font-bold mb-3">Benchmark używany</h3><div class="grid gap-4">
      ${seg('ref', 'Skąd auto', Object.entries(CHOICES.ref))}
      <p class="text-sm text-muted">Do porównania: ${f.b.label}.${f.b.est ? ' Cena jest szacunkowa.' : ''}</p>
      <div class="grid gap-4 sm:grid-cols-2">${S.ref === 'de' ? amount('priceDe', 'Cena w Niemczech po przeliczeniu', 'zł', 100) + amount('transport', 'Transport', 'zł') + amount('formal', 'Rejestracja, tłumaczenia, przegląd', 'zł') + amount('cc', 'Pojemność silnika', 'cm³', 1) + choose('kind', 'Rodzaj napędu do akcyzy', KINDS) : amount('priceB', 'Cena używanego, brutto', 'zł', 100)}</div>
      ${S.ref === 'de' ? '<div id="impOut" class="num rounded-lg bg-asoft p-4 text-sm"></div>' : ''}
      ${S.mode === 'kredyt' && !S.b2b ? '' : flag('margin', 'Używane na fakturze VAT-marża (bez VAT do odliczenia)')}
    </div></section>
    ${group('Jak jeździsz', slider('km', S.mode === 'najem' ? 'Limit km rocznie' : 'Przebieg roczny', ...(L.km || RANGE.km), 1000) + (phev ? slider('electric', 'Jazda na prądzie (PHEV)', 0, 100, 5) : '') + slider('city', 'Udział miasta', 0, 100, 5) + slider('highway', 'Udział autostrady', 0, 100, 5))}
    <details class="border-t border-line pt-3"><summary class="flex items-center justify-between min-h-11 list-none font-bold">Ceny paliwa i ubezpieczenie<svg class="chev size-5 shrink-0" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m5 8 5 5 5-5"/></svg></summary>
      <div class="mt-3 grid gap-4 sm:grid-cols-2">${amount('petrol', 'Benzyna 95', 'zł/l') + amount('diesel', 'Diesel', 'zł/l') + (phev ? amount('energy', 'Prąd', 'zł/kWh') : '') + amount('insA', `OC/AC: ${f.tag.toLowerCase()}`, '% ceny/rok') + amount('insB', 'OC/AC: używane', '% ceny/rok')}</div></details>`;
}

const PARTS = [['finance', 'Utrata wartości i finansowanie'], ['energy', 'Paliwo i energia'], ['upkeep', 'Serwis i naprawy'], ['insurance', 'Ubezpieczenie']];
function resultHtml(s, r) {
  const u = r.net ? 'netto' : 'brutto', m = s.months, per = x => x / m, rent = s.mode === 'najem';
  const payCard = (tag, label, x, pay, main) => `<div class="rounded-xl p-4 ${main ? 'bg-asoft' : 'bg-sunk'}"><p class="text-sm font-semibold">${tag}</p><p class="text-xs text-muted">${label}</p>
    <p class="num mt-2 text-2xl font-bold whitespace-nowrap">${money(pay)}</p><p class="num text-xs text-muted">rata ${u}${r.net ? `, brutto ${money(x.fin.gross)}` : ''}</p>
    <p class="num mt-2 text-sm">TCO: <b class="whitespace-nowrap">${money(x.monthly)}</b> na miesiąc</p></div>`;
  const dir = n => Math.round(n) === 0 ? 'taki sam jak' : `o <b class="whitespace-nowrap">${money(Math.abs(n))}</b> ${n > 0 ? 'wyższy' : 'niższy'} niż`;
  const max = Math.max(1, ...[r.a, r.b].map(x => PARTS.reduce((t, [k]) => t + Math.max(0, x.parts[k]), 0)));
  const bar = (tag, x) => `<div class="mt-3"><p class="flex justify-between gap-3 text-sm"><span>${tag}</span><span class="num font-semibold">${money(per(x.before))}${s.b2b ? ' przed tarczą' : ''}</span></p>
    <div class="mt-1 flex gap-0.5 h-6" role="img" aria-label="${tag}: ${PARTS.map(([k, l]) => `${l} ${money(per(x.parts[k]))}`).join(', ')}">${PARTS.map(([k, l], i) => { const w = Math.max(0, x.parts[k]) / max * 100; return w > 0 ? `<div class="seg s${i + 1} h-full last:rounded-r" style="width:${w}%" title="${l}: ${money(per(x.parts[k]))} na miesiąc"></div>` : ''; }).join('')}</div></div>`;
  const row = (l, a, b, strong) => `<tr class="border-t border-line ${strong ? 'font-bold' : ''}"><th scope="row" class="py-2 pr-1 text-left [overflow-wrap:anywhere] ${strong ? '' : 'font-normal'}">${l}</th><td class="num py-2 pl-1 sm:pl-2 text-right whitespace-nowrap">${a}</td><td class="num py-2 pl-2 sm:pl-3 text-right whitespace-nowrap">${b}</td></tr>`;
  const mm = (l, g, strong) => row(l, money(g(r.a)), money(g(r.b)), strong);
  const dot = i => `<span class="seg s${i} inline-block size-2.5 rounded-sm mr-2" aria-hidden="true"></span>`;
  return `<div class="grid grid-cols-2 gap-3">${payCard(r.f.tag, r.f.a.label, r.a, r.payA, true)}${payCard(s.ref === 'de' ? 'Używane, import DE' : 'Używane, salon PL', r.f.b.label, r.b, r.payB)}</div>
    <p class="mt-4 text-base">Koszt samej raty jest ${dir(r.diffPay)} w używanym. Pełny koszt miesięczny (TCO) jest ${dir(r.diffTco)} w używanym.</p>
    <h3 class="font-bold mt-6">Z czego składa się koszt miesięczny</h3>
    ${bar(r.f.tag, r.a)}${bar('Używane', r.b)}
    <table class="mt-4 w-full text-sm border-collapse"><thead><tr class="text-xs text-muted"><th scope="col" class="pb-2 text-left font-medium">Na miesiąc, brutto</th><th scope="col" class="pb-2 pl-2 text-right font-medium">${r.f.tag}</th><th scope="col" class="pb-2 pl-3 text-right font-medium">Używane</th></tr></thead><tbody>
      ${PARTS.map(([k, l], i) => mm(dot(i + 1) + (rent && k === 'finance' ? 'Wpłata i raty najmu' : l), x => per(x.parts[k]))).join('')}
      ${s.b2b ? mm('Tarcza podatkowa i VAT', x => -per(x.tax.total)) : ''}
      ${mm('Razem na miesiąc', x => x.monthly, true)}${mm(`TCO za ${m} mies.`, x => x.total, true)}${row('Koszt 1 km', dec2(r.a.perKm), dec2(r.b.perKm))}
    </tbody></table>
    <details class="mt-4 border-t border-line pt-2"><summary class="flex items-center justify-between min-h-11 list-none font-bold">Szczegóły umowy<svg class="chev size-5 shrink-0" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m5 8 5 5 5-5"/></svg></summary>
      <table class="w-full text-sm border-collapse"><tbody>${row('Cena auta', money(s.priceA), money(r.priceB))}${mm('Wpłata własna, brutto', x => x.fin.down)}${s.mode === 'leasing' ? mm('Wykup, brutto', x => x.fin.end) : ''}${mm('Koszt finansowania', x => x.fin.interest)}${mm('Suma wpłat', x => x.fin.total)}
      ${s.mode === 'kredyt' ? row('RRSO', pct(r.a.fin.rrso), pct(r.b.fin.rrso)) : ''}${rent ? '' : mm(`Wartość auta po ${m} mies.`, x => x.resale)}${mm('Rezerwa na naprawy, rocznie', x => x.upkeep.repair)}${row('Spalanie w Twoim profilu', dec(r.a.energy.l100) + ' l', dec(r.b.energy.l100) + ' l')}</tbody></table></details>`;
}
const dec2 = n => n.toFixed(2).replace('.', ',') + '\u00a0zł';

function paintCalc() {
  const r = compute(S);
  const open = $('calcOut').querySelector('details[open]');
  $('calcOut').innerHTML = resultHtml(S, r);
  if (open) $('calcOut').querySelector('details').open = true;
  $('calcBar').innerHTML = `<span><span class="block text-xs text-muted">${r.f.tag}</span><b class="num">${money(r.payA)}</b></span><span><span class="block text-xs text-muted">Używane</span><b class="num">${money(r.payB)}</b></span><span class="text-right"><span class="block text-xs text-muted">Różnica raty</span><b class="num">${money(r.diffPay)}</b></span>`;
  if ($('impOut')) $('impOut').innerHTML = `Akcyza ${pct(r.imp.rate * 100)}: <b>${money(r.imp.excise)}</b><br>Koszt „pod dom”: <b>${money(r.imp.total)}</b>${S.kind === 'phev' && S.cc <= 2000 ? '<br>Zwolnienie dla plug-in do 2000 cm³ obowiązuje do 31.12.2029 i wymaga zaświadczenia z urzędu skarbowego.' : ''}`;
  $('leadBox').hidden = true;
}
function paintForm(focus) {
  const wasOpen = $('calcForm').querySelector('details[open]');
  $('calcForm').innerHTML = formHtml();
  if (wasOpen) $('calcForm').querySelector('details').open = true;
  if (focus) { const el = $('calcForm').querySelector(focus); if (el) el.focus(); }
}
function savedHtml() {
  const list = readSaved();
  return `<h3 class="font-bold">Zapisane kalkulacje</h3>${list.length ? `<p class="text-sm text-muted">Zapis pozostaje tylko w tej przeglądarce.</p><ul class="mt-3 grid gap-3 md:grid-cols-2">${list.map(x => {
    const r = compute(x.s);
    return `<li class="rounded-xl border border-line p-4"><p class="font-semibold">${r.v.name}</p><p class="num text-sm text-muted">${MODES[x.s.mode]} ${x.s.b2b ? 'B2B' : 'B2C'}, ${x.s.months} mies., wpłata ${x.s.down}%. Zapis z ${new Date(x.at).toLocaleDateString('pl-PL')}</p>
      <p class="num mt-1 text-sm"><b>${money(r.payA)}</b> ${r.net ? 'netto' : 'brutto'}, używane ${money(r.payB)}</p>
      <div class="mt-3 flex gap-2"><button type="button" class="btn-line flex-1" data-saved="${x.key}" aria-label="Otwórz kalkulację: ${r.v.name}">Otwórz</button><button type="button" class="btn-line" data-unsave="${x.key}" aria-label="Usuń kalkulację: ${r.v.name}">Usuń</button></div></li>`;
  }).join('')}</ul>` : '<p class="mt-1 text-sm text-muted">Nie masz jeszcze zapisanych kalkulacji. Użyj przycisku „Zapisz kalkulację”.</p>'}`;
}
function openCalc(idOrState) {
  S = typeof idOrState === 'string' ? cleanCalc(Object.assign({}, S || {}, defaultsForModel(idOrState))) : idOrState;
  $('calc').innerHTML = `
    <div class="sticky top-0 z-10 bg-panel border-b border-line px-5 sm:px-8 py-4 flex items-start justify-between gap-4"><div><h2 id="kTitle" class="wide text-xl sm:text-2xl font-bold leading-tight">Kalkulator raty i TCO</h2><p id="kSub" class="text-sm text-muted">${byId(S.id).name}</p></div>${closeBtn}</div>
    <div class="px-5 sm:px-8 py-6 grid gap-8 lg:grid-cols-[1fr_1.05fr] items-start">
      <form id="calcForm" class="grid gap-5 min-w-0" autocomplete="off"></form>
      <section class="min-w-0 lg:sticky lg:top-24" aria-label="Wynik"><div id="calcOut"></div>
        <p class="mt-4 rounded-lg bg-dsoft p-4 text-sm">Kalkulacja poglądowa – nie stanowi oferty w rozumieniu KC; wymaga potwierdzenia w banku/u partnera.</p>
        <div class="mt-4 grid gap-3 sm:grid-cols-2"><button type="button" class="btn-main sm:col-span-2" data-act="lead">Wyślij konfigurację do wyceny</button><button type="button" class="btn-line" data-act="saveCalc">Zapisz kalkulację</button><button type="button" class="btn-line" data-act="copyCalc">Kopiuj link</button></div>
        <div id="leadBox" hidden class="mt-4 rounded-xl border border-accent p-4"></div>
      </section>
    </div>
    <div id="saved" class="px-5 sm:px-8 pb-6"></div>
    <details class="mx-5 sm:mx-8 mb-6 border-t border-line pt-2 text-sm"><summary class="flex items-center min-h-11 list-none font-bold">Założenia kalkulatora</summary><div class="grid gap-2 text-muted max-w-3xl">
      <p>TCO to suma wpłat, paliwa, serwisu, rezerwy na naprawy i ubezpieczenia, pomniejszona o wartość auta na koniec umowy. W najmie auto wraca do firmy, więc tej wartości nie odejmujemy.</p>
      <p>Wartość końcowa zależy od segmentu, wieku i przebiegu. Rezerwa na naprawy auta używanego jest około 10 razy wyższa niż nowego na gwarancji. To szacunki redakcyjne, a nie dane z ubezpieczalni ani z banku.</p>
      <p>Akcyza: 3,1% do 2000 cm³ i 18,6% powyżej. Hybrydy, także miękkie: 1,55% do 2000 cm³ i 9,3% do 3500 cm³. Plug-in do 2000 cm³ jest zwolniony do końca 2029 r. Stawkę potwierdź w urzędzie skarbowym.</p>
      <p>Ceny paliw to prognoza na styczeń 2027 po powrocie akcyzy paliwowej. Tarcza podatkowa jest uproszczona: pomija podatek i VAT od późniejszej sprzedaży auta oraz składkę zdrowotną.</p></div></details>
    <div id="calcBar" class="lg:hidden sticky bottom-0 z-10 bg-panel border-t border-line px-5 py-3 grid grid-cols-3 gap-3 text-sm"></div>`;
  paintForm(); paintCalc(); $('saved').innerHTML = savedHtml();
  openDialog($('calc'));
}
/* Przy zmianie auta zostają ustawienia umowy, a ceny i napęd wracają do wartości nowego modelu. */
const defaultsForModel = id => { const d = defaultsFor(id); return { id, priceA: d.priceA, priceB: d.priceB, priceDe: d.priceDe, cc: d.cc, kind: d.kind }; };

function onCalcInput(e) {
  const el = e.target, k = el.dataset.c;
  if (!k) return;
  if (k === 'id') { S = cleanCalc(Object.assign({}, S, defaultsForModel(el.value))); $('kSub').textContent = byId(S.id).name; paintForm('[data-c=id]'); return paintCalc(); }
  if (el.type === 'checkbox') S[k] = el.checked;
  else if (k === 'b2b') S.b2b = el.value === 'true';
  else if (CHOICES[k]) S[k] = el.value;
  else S[k] = Kalkulator.clamp(el.value, ...RANGE[k]);
  if (k === 'city' && S.city + S.highway > 100) S.highway = 100 - S.city;
  if (k === 'highway' && S.city + S.highway > 100) S.city = 100 - S.highway;
  if (['mode', 'b2b', 'ref', 'pack'].includes(k)) { fitMode(S); paintForm(el.type === 'radio' ? `[data-c=${k}]:checked` : `[data-c=${k}]`); }
  else Object.keys(FMT).forEach(x => { const o = $('o-' + x); if (o) { o.textContent = FMT[x](S[x]); if (x !== k) $('c-' + x).value = S[x]; } });
  paintCalc();
}
$('calc').addEventListener('input', e => { if (!e.target.matches('select,[type=checkbox],[type=radio]')) onCalcInput(e); });
$('calc').addEventListener('change', e => {
  if (e.target.matches('select,[type=checkbox],[type=radio]')) onCalcInput(e);
  else if (e.target.type === 'number') e.target.value = S[e.target.dataset.c]; // pokaż wartość po przycięciu do zakresu
});
$('calc').addEventListener('submit', e => e.preventDefault());
$('calc').addEventListener('click', e => {
  const b = e.target.closest('[data-saved],[data-unsave]');
  if (!b) return;
  const list = readSaved(), key = b.dataset.saved || b.dataset.unsave;
  if (b.dataset.saved) { const x = list.find(i => i.key === key); if (x) openCalc(x.s); return; }
  if (!writeSaved(list.filter(i => i.key !== key))) return toast('Nie udało się usunąć zapisu.');
  $('saved').innerHTML = savedHtml(); syncSavedCount(); toast('Kalkulacja usunięta');
});

Object.assign(ACTIONS, {
  calc: el => openCalc(el.dataset.id || (S ? S.id : 'xc60')),
  showSaved: () => { openCalc(S || cleanCalc({ id: 'xc60' })); $('saved').scrollIntoView(); },
  saveCalc: () => {
    const list = readSaved();
    if (list.length >= MAX_SAVED) return toast(`Masz już ${MAX_SAVED} zapisów. Usuń któryś, aby dodać nowy.`);
    if (!writeSaved([{ key: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), at: Date.now(), s: Object.assign({}, S) }, ...list])) return toast('Przeglądarka blokuje zapis. Skopiuj link do kalkulacji.');
    $('saved').innerHTML = savedHtml(); syncSavedCount(); toast('Kalkulacja zapisana w tej przeglądarce');
  },
  copyCalc: () => copyText(calcLink(S), 'Link do kalkulacji skopiowany'),
  copyLead: async () => { if (!await copyText($('leadText').value, 'Treść zapytania skopiowana')) $('leadText').select(); },
  lead: () => {
    const r = compute(S), text = leadText(S, r), mail = `mailto:${LEAD.email}?subject=${encodeURIComponent('Wycena finansowania: ' + r.v.name)}&body=${encodeURIComponent(text)}`;
    if (LEAD.url) { window.open(leadUrl(S, r), '_blank', 'noopener'); return; }
    $('leadBox').innerHTML = `<h3 class="font-bold">Zapytanie o wycenę</h3><label class="block mt-2 text-sm"><span class="text-muted">Sprawdź treść i wyślij ją wybraną drogą.</span><textarea id="leadText" readonly rows="9" class="field mt-2 py-2"></textarea></label><div class="mt-3 grid gap-3 sm:grid-cols-2"><a class="btn-main" id="leadMail">Otwórz w poczcie</a><button type="button" class="btn-line" data-act="copyLead">Kopiuj treść</button></div>`;
    $('leadText').value = text; $('leadMail').href = mail; $('leadBox').hidden = false;
    $('leadBox').scrollIntoView({ block: 'nearest' }); $('leadMail').focus({ preventScroll: true });
  }
});

syncSavedCount();
const fromUrl = calcFromUrl();
if (fromUrl) openCalc(fromUrl);
