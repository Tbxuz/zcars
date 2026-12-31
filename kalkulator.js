/* Silnik kalkulatora finansowania i TCO. Czyste funkcje, bez DOM i bez sieci.
   W przeglądarce: window.Kalkulator. W Node: require('./kalkulator.js').
   Kwoty w zł brutto, stawki w procentach (7.5 = 7,5%), okres w miesiącach. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Kalkulator = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const VAT = 0.23;

  /* ---------- Założenia, które można zmienić w jednym miejscu ---------- */
  const LIMITS = {
    leasing: { down: [0, 45], months: [24, 60], buyout: [1, 45] },
    najem: { down: [0, 20], months: [12, 48], km: [15000, 40000] },
    kredyt: { down: [0, 40], months: [24, 84] }
  };
  // Zachowana część ceny: pierwszy rok auta nowego/demo (po rabacie) i każdy kolejny rok.
  const RESIDUAL = {
    compact: { first: 0.84, next: 0.88 }, mid: { first: 0.83, next: 0.88 },
    large: { first: 0.81, next: 0.87 }, wagon: { first: 0.82, next: 0.87 }
  };
  // Serwis i opony (zł/rok przy 20 tys. km) oraz rezerwa na naprawy: nowe na gwarancji i używane po gwarancji.
  const UPKEEP = {
    compact: { service: 2200, repairNew: 300, repairUsed: 3000 }, mid: { service: 2800, repairNew: 400, repairUsed: 4200 },
    large: { service: 3800, repairNew: 600, repairUsed: 6500 }, wagon: { service: 3200, repairNew: 500, repairUsed: 5000 }
  };
  // Mnożniki spalania względem typowego zużycia mieszanego.
  const FUEL_FACTORS = {
    benzyna: { city: 1.25, highway: 1.15, other: 0.88 }, diesel: { city: 1.2, highway: 1.12, other: 0.88 },
    hev: { city: 0.92, highway: 1.22, other: 0.92 }, phev: { city: 1.05, highway: 1.18, other: 0.92 }
  };
  const TAX_FORMS = { cit9: 0.09, cit19: 0.19, pit12: 0.12, pit32: 0.32, pit19: 0.19, ryczalt: 0 };
  // Limity wartości auta w kosztach podatkowych od 1.01.2026, zależne od CO2.
  const COST_LIMITS = { ev: 225000, low: 150000, standard: 100000 };

  /* ---------- Zabezpieczenia ---------- */
  const num = (x, fallback) => { const n = typeof x === 'string' && x.trim() === '' ? NaN : Number(x); return Number.isFinite(n) ? n : (fallback || 0); };
  const pos = x => Math.max(0, num(x));
  const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, num(x, lo)));
  const safeDiv = (a, b) => (b ? a / b : 0);

  /* Rata annuitetowa z wartością końcową: spłaca pv do poziomu fv w n miesięcy. */
  function annuity(pv, fv, annualRate, months) {
    const n = Math.max(1, Math.round(num(months, 1))), r = pos(annualRate) / 1200;
    pv = pos(pv); fv = pos(fv);
    if (r < 1e-9) return Math.max(0, (pv - fv) / n);
    const q = Math.pow(1 + r, -n);
    return Math.max(0, (pv - fv * q) * r / (1 - q));
  }

  /* RRSO: roczna stopa, przy której wartość bieżąca rat równa się kwocie faktycznie otrzymanej. */
  function calcRRSO(received, payment, months) {
    received = pos(received); payment = pos(payment);
    if (!received || payment * months <= received) return 0;
    const pv = i => { let s = 0; for (let k = 1; k <= months; k++) s += payment / Math.pow(1 + i, k); return s; };
    let lo = 0, hi = 1;
    for (let k = 0; k < 80; k++) { const m = (lo + hi) / 2; if (pv(m) > received) lo = m; else hi = m; }
    return (Math.pow(1 + lo, 12) - 1) * 100;
  }

  /* ---------- Akcyza ----------
     kind: ice | mhev | hev | phev | ev. Od interpretacji ogólnej PAD6.8101.1.2026 (26.02.2026)
     miękkie hybrydy korzystają ze stawek hybrydowych. Plug-in do 2000 cm3: zwolnienie do 31.12.2029. */
  function exciseRate(cc, kind) {
    cc = pos(cc);
    if (kind === 'ev') return 0;
    if (kind === 'phev' && cc <= 2000) return 0;
    if (kind === 'phev' || kind === 'hev' || kind === 'mhev') {
      if (cc <= 2000) return 0.0155;
      if (cc <= 3500) return 0.093;
    }
    return cc > 2000 ? 0.186 : 0.031;
  }
  function calcImport(p) {
    const price = pos(p.price), rate = exciseRate(p.cc, p.kind), excise = price * rate;
    const transport = pos(p.transport), formalities = pos(p.formalities);
    return { price, rate, excise, transport, formalities, total: price + excise + transport + formalities };
  }

  /* ---------- Wartość końcowa ----------
     age: wiek auta w miesiącach na starcie (0 = nowe/demo). */
  function residualValue(price, segment, age, months, kmYear) {
    const c = RESIDUAL[segment] || RESIDUAL.mid, years = Math.max(0, num(months)) / 12;
    const first = pos(age) < 12 ? Math.min(years, 1) : 0;
    const share = Math.pow(c.first, first) * Math.pow(c.next, years - first);
    const kmAdj = 1 - clamp((pos(kmYear) - 20000) / 1000 * 0.004 * years, -0.08, 0.3);
    return pos(price) * clamp(share * kmAdj, 0.05, 0.95);
  }

  /* ---------- Finansowanie ----------
     Każda funkcja zwraca: gross (rata brutto), net (rata netto), down, end (wykup), interest (koszt odsetek),
     total (suma wpłat brutto) i keepsCar. vatMargin = zakup na fakturę VAT-marża (brak VAT do odliczenia przy zakupie). */
  function calcLeasing(p) {
    const L = LIMITS.leasing, price = pos(p.price), months = Math.round(clamp(p.months, L.months[0], L.months[1]));
    const downPct = clamp(p.downPct, L.down[0], L.down[1]);
    // Wpłata i wykup razem nie mogą przekroczyć wartości auta.
    const buyoutPct = Math.min(clamp(p.buyoutPct, L.buyout[0], L.buyout[1]), 100 - downPct);
    // Od leasingodawcy zawsze jest 23% VAT; przy VAT-marży kosztem leasingodawcy jest pełna cena.
    const base = p.vatMargin ? price : price / (1 + VAT);
    const down = base * downPct / 100, end = base * buyoutPct / 100;
    const net = annuity(base - down, end, p.rate, months);
    const totalNet = down + net * months + end;
    return { mode: 'leasing', months, net, gross: net * (1 + VAT), down: down * (1 + VAT), end: end * (1 + VAT),
      interest: Math.max(0, totalNet - base) * (1 + VAT), total: totalNet * (1 + VAT), base, downPct, buyoutPct, keepsCar: true };
  }

  function calcRental(p) {
    const L = LIMITS.najem, price = pos(p.price), months = Math.round(clamp(p.months, L.months[0], L.months[1]));
    const downPct = clamp(p.downPct, L.down[0], L.down[1]), km = clamp(p.kmYear, L.km[0], L.km[1]);
    const base = p.vatMargin ? price : price / (1 + VAT), down = base * downPct / 100;
    // Najemca nie ponosi ryzyka odsprzedaży, więc firma przyjmuje ostrożniejszą wartość końcową (95%).
    const residual = residualValue(base, p.segment, p.age, months, km) * 0.95;
    const rent = annuity(base - down, residual, p.rate, months);
    const pack = p.servicePack ? pos(p.packPrice) / (1 + VAT) : 0, net = rent + pack;
    const totalNet = down + net * months;
    return { mode: 'najem', months, net, gross: net * (1 + VAT), down: down * (1 + VAT), end: 0,
      interest: Math.max(0, down + rent * months - (base - residual)) * (1 + VAT), total: totalNet * (1 + VAT),
      base, downPct, residual: residual * (1 + VAT), km, pack: pack * (1 + VAT), keepsCar: false };
  }

  function calcLoan(p) {
    const L = LIMITS.kredyt, price = pos(p.price), months = Math.round(clamp(p.months, L.months[0], L.months[1]));
    const downPct = clamp(p.downPct, L.down[0], L.down[1]), down = price * downPct / 100, received = price - down;
    const fee = received * clamp(p.feePct, 0, 20) / 100; // prowizja doliczona do kwoty kredytu
    const gross = annuity(received + fee, 0, p.rate, months), total = down + gross * months;
    return { mode: 'kredyt', months, net: gross, gross, down, end: 0, fee, interest: Math.max(0, total - price), total,
      base: p.vatMargin ? price : price / (1 + VAT), downPct, rrso: calcRRSO(received, gross, months), keepsCar: true };
  }
  const CALC = { leasing: calcLeasing, najem: calcRental, kredyt: calcLoan };

  /* ---------- Paliwo i energia, zł/rok ---------- */
  function calcEnergy(p) {
    const f = FUEL_FACTORS[p.drive] || FUEL_FACTORS.benzyna;
    let city = clamp(p.cityPct, 0, 100), highway = clamp(p.highwayPct, 0, 100);
    if (city + highway > 100) { const k = 100 / (city + highway); city *= k; highway *= k; }
    const other = 100 - city - highway;
    const l100 = pos(p.fuel) * (city * f.city + highway * f.highway + other * f.other) / 100;
    const electric = p.drive === 'phev' ? clamp(p.electricPct, 0, 100) / 100 : 0;
    const km = pos(p.kmYear), litres = km / 100 * l100 * (1 - electric), kwh = km / 100 * pos(p.kwh100 || 22) * electric;
    return { l100, litres, kwh, year: litres * pos(p.fuelPrice) + kwh * pos(p.energyPrice) };
  }

  /* Serwis, opony i rezerwa na naprawy, zł/rok. U używanych rezerwa rośnie o 10% rocznie. */
  function calcUpkeep(p) {
    const u = UPKEEP[p.segment] || UPKEEP.mid, k = 0.5 + 0.5 * pos(p.kmYear) / 20000, years = pos(p.months) / 12;
    const used = pos(p.age) >= 24;
    const service = p.includedInRent ? 0 : u.service * (used ? 1.15 : 1) * k;
    const repair = p.includedInRent ? 0 : (used ? u.repairUsed * (1 + 0.05 * Math.max(0, years - 1)) : u.repairNew) * k;
    return { service, repair, year: service + repair };
  }

  /* ---------- Tarcza podatkowa (uproszczona) ----------
     Zwraca odliczony VAT i podatek dochodowy w całym okresie. Część kapitałowa i wpłata podlegają limitowi
     wartości auta, odsetki nie. Użytek mieszany: 50% VAT i 75% kosztów eksploatacji. */
  function calcTax(fin, running, p) {
    if (!p.b2b) return { vat: 0, income: 0, total: 0 };
    const rate = TAX_FORMS[p.taxForm] || 0, vatShare = p.businessOnly ? 1 : 0.5, runShare = p.businessOnly ? 1 : 0.75;
    const limit = COST_LIMITS[p.costLimit] || COST_LIMITS.standard, vatOf = g => g * VAT / (1 + VAT);
    const vatRun = vatOf(running.vatable) * vatShare, runCost = (running.vatable - vatRun) * runShare;
    let vatFin, cost;
    if (fin.mode === 'kredyt') {
      vatFin = p.vatMargin ? 0 : vatOf(fin.total - fin.interest) * vatShare;
      const carValue = Math.max(0, fin.total - fin.interest - vatFin), years = fin.months / 12;
      cost = Math.min(carValue, limit) * Math.min(1, 0.2 * years) + fin.interest; // amortyzacja 20% rocznie
    } else {
      vatFin = vatOf(fin.total) * vatShare;
      const interest = fin.interest * (1 - VAT / (1 + VAT) * vatShare), all = fin.total - vatFin, capital = Math.max(0, all - interest);
      const carValue = fin.base * (1 + VAT * (1 - vatShare));
      cost = capital * (carValue > limit ? limit / carValue : 1) + interest;
    }
    const income = Math.max(0, (cost + runCost + running.insurance * (p.businessOnly ? 1 : 0.75)) * rate), vat = vatFin + vatRun;
    return { vat, income, total: vat + income };
  }

  /* ---------- TCO ----------
     Suma wszystkich wpłat i kosztów jazdy pomniejszona o wartość auta na koniec (nie dotyczy najmu)
     oraz o odliczone podatki (B2B). */
  function calcTCO(p) {
    const fin = (CALC[p.mode] || calcLeasing)(p), years = fin.months / 12;
    const kmYear = p.mode === 'najem' ? fin.km : pos(p.kmYear);
    const packed = p.mode === 'najem' && !!p.servicePack;
    const energy = calcEnergy(Object.assign({}, p, { kmYear }));
    const upkeep = calcUpkeep({ segment: p.segment, age: p.age, kmYear, months: fin.months, includedInRent: packed });
    const insurance = pos(p.price) * clamp(p.insurancePct, 0, 20) / 100;
    const resale = fin.keepsCar ? residualValue(p.price, p.segment, p.age, fin.months, kmYear) : 0;
    const parts = { finance: fin.total - resale, energy: energy.year * years, upkeep: upkeep.year * years, insurance: insurance * years };
    const tax = calcTax(fin, { vatable: parts.energy + parts.upkeep, insurance: parts.insurance }, p);
    const before = parts.finance + parts.energy + parts.upkeep + parts.insurance, total = before - tax.total;
    return { fin, energy, upkeep, insuranceYear: insurance, resale, parts, tax, before, total,
      monthly: safeDiv(total, fin.months), perKm: safeDiv(total, kmYear * years), kmYear,
      running: energy.year / 12 + upkeep.year / 12 + insurance / 12 };
  }

  return { VAT, LIMITS, TAX_FORMS, COST_LIMITS, clamp, annuity, calcRRSO, exciseRate, calcImport, residualValue,
    calcLeasing, calcRental, calcLoan, calcEnergy, calcUpkeep, calcTax, calcTCO };
});
