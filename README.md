# Next Bistro Debrecen — nextbistro.hu

A Next Bistro weboldala. Statikus oldal, amely a GitHub Pagesen fut, és egy admin felületről szerkeszthető.

## Szerkesztés (nem kell hozzá programozni)

1. Nyisd meg a **https://app.pagescms.org** oldalt, és lépj be a GitHub-fiókkal.
2. Válaszd ki ezt a repót. Bal oldalt a menüpontok: Szezonális ajánlat, Étlap, Bistro Trilógia, Reggeli, Borlap, Nyitvatartás, Menüfotók.
3. Írd át, amit kell, és nyomd meg a **Save** gombot.
4. 1–2 perc múlva a változás élesben is látszik. Ha hiba volt, a repó **Actions** fülén piros jelzés mutatja.

**PDF-csere:** az adott menüpontban a PDF mezőnél tölts fel új fájlt. Az oldal összes hivatkozása magától az új PDF-re mutat, és a régi PDF-címek is az aktuálisra irányítanak.

**Ebédmenü:** nem itt szerkeszthető, hanem a megszokott Google Táblázatban. A főoldal közvetlenül onnan tölti be.

## Mi hol van

| Mappa / fájl | Tartalom |
|---|---|
| `src/_data/*.json` | A menük tartalma: ezeket szerkeszti az admin |
| `src/*.njk` | Az oldalak sablonjai (a HTML, a menütételek helyén adatbetöltéssel) |
| `src/_includes/menu.njk` | A tételek közös kinézete (étel, ár, feltétek) |
| `src/file/` | Képek, PDF-ek, videó (az admin ide tölt fel) |
| `src/404.njk` | Hibaoldal + a régi címek átirányítása (régi WordPress-útvonalak, PDF-ek, /trilogia, /webmail) |
| `.pages.yml` | Az admin felület mezői |
| `eleventy.config.js` | Az építés beállításai (Eleventy) |
| `.github/workflows/pages.yml` | Automatikus építés és kitétel minden mentés után |

A schema.org adatok (JSON-LD), az `llms.txt` és a `sitemap.xml` dátumai is a menüadatokból készülnek. Ezeket nem kell külön frissíteni.

## Átmeneti időszak (amíg a nextbistro.hu a Netlifyról fut)

A tartalom egyetlen forrása ez a repó. Menücsere után az `npm run build` paranccsal kell élesre építeni (SITE_MODE nélkül), majd a `_site` mappa tartalmát a megszokott módon fel kell tölteni a Netlifyra. A `netlify.toml` is az építés része. Az átirányításai a PDF-célokat az adatfájlokból veszik, ezért ott nem kell semmit kézzel átírni.

## Fejlesztőknek

```bash
npm install
npm start        # helyi előnézet: http://localhost:8080
npm run build    # kész oldal a _site mappában
```

**Üzemmód:** a repó *Settings → Secrets and variables → Actions → Variables* alatt a `SITE_MODE` változó állítja.
- `teszt` vagy üres: minden oldal noindex.
- `elo`: éles oldal.

**Saját domain:** *Settings → Pages → Custom domain* = `www.nextbistro.hu`. A DNS-ben ehhez ezek kellenek:
- a `www` CNAME-rekord mutasson a `<fiók>.github.io` címre;
- a csupasz domain A-rekordjai mutassanak a GitHub Pages IP-címeire.

**Mérés és sütik:** a GTM (GTM-5Z6X8WM8), a Meta Pixel és a Google Ads címke csak hozzájárulás után töltődik be (`nb-consent-v1`). A kód az oldalak alján, a „SÜTIKEZELÉS” blokkban van, ehhez ne nyúlj.
