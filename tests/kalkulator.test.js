/* Uruchomienie: node tests/kalkulator.test.js (bez zależności) */
'use strict';
const assert = require('node:assert/strict');
const K = require('../kalkulator.js');
let n = 0;
const test = (name, fn) => { fn(); n++; console.log('ok  ' + name); };
const near = (a, b, eps, msg) => assert.ok(Math.abs(a - b) <= (eps || 0.01), `${msg || ''} oczekiwano ${b}, jest ${a}`);
const finite = (o, path) => Object.entries(o).forEach(([k, v]) => {
  if (typeof v === 'number') assert.ok(Number.isFinite(v), `${path}.${k} = ${v}`);
  else if (v && typeof v === 'object') finite(v, `${path}.${k}`);
});
/* Niezależne sprawdzenie: symulacja harmonogramu miesiąc po miesiącu. */
const endBalance = (pv, pay, rate, months) => { let b = pv; for (let i = 0; i < months; i++) b = b * (1 + rate / 1200) - pay; return b; };

test('annuity: znany wynik 100 000 zł, 12%, 12 mies. = 8884,88', () => near(K.annuity(100000, 0, 12, 12), 8884.88));
test('annuity: 0% to zwykłe dzielenie, okres 0 nie dzieli przez zero', () => {
  near(K.annuity(12000, 0, 0, 12), 1000); near(K.annuity(12000, 2000, 0, 10), 1000);
  assert.ok(Number.isFinite(K.annuity(12000, 0, 8, 0)));
});

const L = { price: 123000, rate: 8, months: 36, buyoutPct: 20 };
for (const downPct of [0, 45]) test(`leasing: wpłata ${downPct}%, saldo po ostatniej racie równa się wykupowi`, () => {
  const r = K.calcLeasing({ ...L, downPct });
  near(r.base, 100000); near(r.down, 123000 * downPct / 100);
  near(endBalance(100000 * (1 - downPct / 100), r.net, 8, 36), 20000);
  near(r.gross, r.net * 1.23); near(r.total, r.down + r.gross * 36 + r.end);
});
test('leasing: wartości kontrolne rat netto dla 0% i 45%', () => {
  near(K.calcLeasing({ ...L, downPct: 0 }).net, 2640.24, 0.05); near(K.calcLeasing({ ...L, downPct: 45 }).net, 1230.10, 0.05);
});
test('leasing: wpłata 45% i wykup 45% nadal daje dodatnią ratę', () => { const r = K.calcLeasing({ ...L, downPct: 45, buyoutPct: 45 }); assert.ok(r.net > 0); assert.equal(r.buyoutPct, 45); });
test('leasing: wartości poza zakresem są przycinane', () => {
  const r = K.calcLeasing({ price: 100000, rate: 7, months: 200, downPct: 90, buyoutPct: 90 });
  assert.equal(r.months, 60); assert.equal(r.downPct, 45); assert.equal(r.buyoutPct, 45);
});
test('leasing: VAT-marża liczy od pełnej ceny', () => near(K.calcLeasing({ ...L, downPct: 0, vatMargin: true }).base, 123000));

for (const downPct of [0, 40]) test(`kredyt: wpłata ${downPct}%, saldo końcowe 0`, () => {
  const r = K.calcLoan({ price: 200000, rate: 9, months: 84, downPct, feePct: 2 });
  near(endBalance(200000 * (1 - downPct / 100) * 1.02, r.gross, 9, 84), 0); assert.ok(r.rrso > 9);
});
test('kredyt: wpłata 45% jest przycinana do limitu 40%', () => assert.equal(K.calcLoan({ price: 200000, rate: 9, months: 60, downPct: 45 }).downPct, 40));
test('RRSO: bez prowizji równa się stopie efektywnej', () => near(K.calcLoan({ price: 100000, rate: 12, months: 24, downPct: 0, feePct: 0 }).rrso, 12.6825));
test('RRSO: 0% bez prowizji daje 0', () => assert.equal(K.calcLoan({ price: 100000, rate: 0, months: 24, downPct: 0 }).rrso, 0));

const R = { price: 200000, rate: 8, months: 36, segment: 'mid', age: 0, kmYear: 20000 };
test('najem: wpłata 0% i 20%, 45% jest przycinane do 20%', () => {
  const a = K.calcRental({ ...R, downPct: 0 }), b = K.calcRental({ ...R, downPct: 20 }), c = K.calcRental({ ...R, downPct: 45 });
  assert.ok(a.net > b.net && b.net > 0); near(b.net, c.net); assert.equal(a.end, 0);
});
test('najem: większy przebieg i pakiet serwisowy podnoszą ratę', () => {
  assert.ok(K.calcRental({ ...R, downPct: 0, kmYear: 40000 }).net > K.calcRental({ ...R, downPct: 0 }).net);
  near(K.calcRental({ ...R, downPct: 0, servicePack: true, packPrice: 246 }).net - K.calcRental({ ...R, downPct: 0 }).net, 200);
});

test('akcyza: progi pojemności dla silnika spalinowego', () => {
  assert.equal(K.exciseRate(1999, 'ice'), 0.031); assert.equal(K.exciseRate(2000, 'ice'), 0.031); assert.equal(K.exciseRate(2001, 'ice'), 0.186);
});
test('akcyza: hybrydy, miękkie hybrydy i plug-in', () => {
  for (const k of ['hev', 'mhev']) { assert.equal(K.exciseRate(2000, k), 0.0155); assert.equal(K.exciseRate(2001, k), 0.093); assert.equal(K.exciseRate(3500, k), 0.093); assert.equal(K.exciseRate(3501, k), 0.186); }
  assert.equal(K.exciseRate(2000, 'phev'), 0); assert.equal(K.exciseRate(2360, 'phev'), 0.093); assert.equal(K.exciseRate(3501, 'phev'), 0.186); assert.equal(K.exciseRate(0, 'ev'), 0);
});
test('import: cena + akcyza + transport + formalności', () => {
  const r = K.calcImport({ price: 100000, cc: 2967, kind: 'ice', transport: 3500, formalities: 1500 }); near(r.excise, 18600); near(r.total, 123600);
});

test('wartość końcowa: maleje z czasem i przebiegiem, zawsze w granicach 5–95% ceny', () => {
  const v = (m, km) => K.residualValue(100000, 'mid', 0, m, km);
  assert.ok(v(12, 20000) > v(36, 20000) && v(36, 20000) > v(36, 40000));
  for (const m of [0, 12, 84, 999]) for (const km of [0, 20000, 1e6]) assert.ok(v(m, km) >= 5000 && v(m, km) <= 95000);
});
test('energia: udziały miasta i autostrady ponad 100% są skalowane, PHEV liczy prąd', () => {
  const e = { drive: 'benzyna', fuel: 8, kmYear: 20000, fuelPrice: 6, energyPrice: 1 };
  near(K.calcEnergy({ ...e, cityPct: 80, highwayPct: 80 }).year, K.calcEnergy({ ...e, cityPct: 50, highwayPct: 50 }).year);
  const p = K.calcEnergy({ ...e, drive: 'phev', cityPct: 50, highwayPct: 20, electricPct: 100 }); near(p.litres, 0); near(p.year, 4400);
});
test('serwis: używane mają wyższą rezerwę na naprawy', () => {
  const u = { segment: 'mid', kmYear: 20000, months: 36 }; assert.ok(K.calcUpkeep({ ...u, age: 36 }).repair > 5 * K.calcUpkeep({ ...u, age: 0 }).repair);
});

const T = { price: 200000, rate: 7.5, months: 48, downPct: 20, buyoutPct: 30, segment: 'mid', age: 0, kmYear: 20000, cityPct: 40, highwayPct: 30,
  drive: 'benzyna', fuel: 8, fuelPrice: 6, energyPrice: 1, insurancePct: 3, feePct: 2 };
test('TCO: suma składników zgadza się z wynikiem w każdym trybie', () => {
  for (const mode of ['leasing', 'najem', 'kredyt']) for (const b2b of [false, true]) {
    const r = K.calcTCO({ ...T, mode, b2b, taxForm: 'cit19' }), p = r.parts;
    near(p.finance + p.energy + p.upkeep + p.insurance - r.tax.total, r.total); near(r.monthly * r.fin.months, r.total);
    near(p.finance, r.fin.total - r.resale); assert.equal(r.tax.total > 0, b2b); assert.ok(r.total > 0);
  }
});
test('TCO: ryczałt odlicza tylko VAT, a wyższy limit CO2 nie zmniejsza tarczy', () => {
  assert.equal(K.calcTCO({ ...T, mode: 'leasing', b2b: true, taxForm: 'ryczalt' }).tax.income, 0);
  const t = costLimit => K.calcTCO({ ...T, mode: 'leasing', b2b: true, taxForm: 'cit19', costLimit }).tax.income;
  assert.ok(t('low') > t('standard'));
});
test('TCO: przebieg 0, cena 0, wartości ujemne i śmieci nie dają NaN ani nieskończoności', () => {
  for (const mode of ['leasing', 'najem', 'kredyt', '???']) for (const bad of [0, -5, NaN, undefined, null, '', 'abc', Infinity])
    finite(K.calcTCO({ mode, price: bad, rate: bad, months: bad, downPct: bad, buyoutPct: bad, kmYear: bad, cityPct: bad, highwayPct: bad, fuel: bad, fuelPrice: bad, energyPrice: bad, insurancePct: bad, age: bad, feePct: bad, packPrice: bad, b2b: true, taxForm: 'cit9' }), `${mode}/${bad}`);
});
console.log(`\n${n} testów przeszło`);
