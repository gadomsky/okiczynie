# OKI czy zwykłe konto?

**https://gadomsky.github.io/okiczynie/**

Symulator pokazujący, które konto daje więcej na rękę. Działa w całości w przeglądarce.

```sh
npm install
npm run dev      # podgląd
npm test         # testy silnika
npm run build    # sprawdzenie typów i build do dist/
```

- `src/config/tax.ts`: wszystkie stawki i limity
- `src/lib/simulate.ts`: silnik obliczeń, czyste funkcje
- `src/lib/verdict.ts`: teksty wynikające z obliczeń
- `src/lib/settings.ts`: wartości domyślne, scenariusze, zapis w URL
- `src/config/app.ts`: zakres zwrotu, próg remisu, osie mapy
- `src/components/`: widoki

Push na `main` uruchamia testy, build i publikację na GitHub Pages.

To symulacja, nie porada inwestycyjna ani podatkowa.
