# Sosialisturin

Føroysk tíðinda- og ástøðisútgáva bygd við Astro.

## Menning

```bash
npm install
npm run dev
```

## Innihald

Greinar liggja í `src/content/posts/` sum Markdown. Frontmatter stýrir heiti, lýsing, dagfesting, kategori, høvundi, miðlaslóð og øðrum. Bólkar: `Tíðindi`, `Ástøði`, `Poddvarp`. Lesarabrøv nýta `category: Ástøði` og `section: Lesarabrøv`.

## Greinaritil á Chromebook

Lat [Sosialisturin — Ritstjórn](https://sosialistur.info/ritstjorn/) upp í Chrome og goym síðuna sum bókamerki.

- Skriva nýggjar greinar við sjálvvirkandi dagfesting, fílunavni og røttum frontmatter.
- Vel Tíðindi, Ástøði, Lesarabrøv ella Poddvarp. Vel fleiri upplýsingar fyri mynd, evni, forsíðu og neyva útgávutíð.
- Innles verandi Markdown-greinar við vanligum flatum YAML-frontmatter, ella tak nýggju greinina niður sum `.md`.
- Útkøst verða goymd lokalt í tínum kaga. Tak niður avrit av týdningarmiklum útkøstum; goymslan verður ikki samstillað við aðrar eindir.
- Tá ið greinin er klár til útgávu, legg `.md`-fíluna í `src/content/posts/` á GitHub og myndir í `public/`. Eingin grein verður útgivin beinleiðis úr greinaritlinum.

Ritstjórn er ein ólistað, statisk síða við lokalari goymslu, ikki ein innritað umsitingarskipan. Ikki commit privat útkøst til almenna repository'ið. Markdown-undansýningin tryggjar ikki neyvt sama snið sum Astro og letur ikki triðjaparts myndir ella innbygdar spælarar inn sjálvvirkandi.

## Útgáva

GitHub Actions byggir og sendir síðuna til GitHub Pages, tá broytingar verða lagdar á `main`. Í repository settings skal **Pages → Source** vera **GitHub Actions**.
