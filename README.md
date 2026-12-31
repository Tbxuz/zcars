# zcars

Porównywarka SUV-ów i kombi CC/XC z kalkulatorem raty i TCO. Strona: https://tbxuz.github.io/zcars/

- `index.html`: aplikacja i baza modeli (`VEHICLES`)
- `kalkulator.js`: obliczenia (`calcLeasing`, `calcRental`, `calcLoan`, `calcTCO`, `calcImport`), bez zależności i bez sieci
- `kalkulator-ui.js`: formularz, wyniki, zapis i lead; tu są ceny wariantów (`FIN`), ustawienia domyślne (`BASE`) i adresat zapytań (`LEAD`)
- `img/`: zdjęcia prasowe producentów

Testy: `node tests/kalkulator.test.js`

## Zapytania o wycenę

W `kalkulator-ui.js` uzupełnij `LEAD.url` (adres formularza) albo `LEAD.email`. Formularz dostaje w adresie m.in. `model`, `tryb`, `wplata`, `okres`, `rata`, `rata_typ`, `benchmark`, `benchmark_cena` i `benchmark_rata`.
