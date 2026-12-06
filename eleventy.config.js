// Next Bistro — az oldal építése (Eleventy)
//
// A menüoldalak tartalma a src/_data/*.json fájlokban van: ezeket szerkeszti
// az admin (Pages CMS). Az oldalak (src/*.njk) ezekből készülnek el.
//
// Környezeti változók (a GitHub Actions állítja be):
//   SITE_MODE=teszt  → noindex mindenhol, a robots.txt mindent tilt,
//                      és az oldal egy alkönyvtárban fut (PATH_PREFIX)
//   PATH_PREFIX      → pl. "/nextbistro-web/" a github.io teszt-címhez
import { HtmlBasePlugin } from "@11ty/eleventy";
import { execSync } from "node:child_process";

const TESZT = process.env.SITE_MODE === "teszt";
const PREFIX = process.env.PATH_PREFIX || "/";

// "4.690 Ft" → "4690"; "8.900 / 1.780 Ft" (palack / pohár) → "8900";
// minden más (pl. "4.990 Ft / 100 g", "+3.500 Ft") → null
function arSzam(ar) {
  const m = String(ar || "").trim().match(/^(\d{1,3}(?:\.\d{3})*|\d+)(?: \/ (?:\d{1,3}(?:\.\d{3})*|\d+))? Ft$/);
  return m ? m[1].replace(/\./g, "") : null;
}

// Schema.org MenuItem egy tételből
function menuItem(t) {
  const item = { "@type": "MenuItem", name: t.nev };
  if (t.leiras) item.description = t.leiras;
  // felár (pl. Trilógia: "+3.500 Ft") — a leírásba kerül
  if (/^\+/.test(String(t.ar || "").trim())) {
    item.description = `${item.description ? item.description + " — " : ""}${t.ar.trim().replace(/\./g, " ")} felárral`;
  }
  if (t.vega) item.suitableForDiet = "https://schema.org/VegetarianDiet";
  const ar = arSzam(t.ar);
  if (ar) item.offers = { "@type": "Offer", price: ar, priceCurrency: "HUF" };
  return item;
}

function menuSection(nev, tetelek, leiras) {
  const items = [];
  for (const t of tetelek || []) {
    items.push(menuItem(t));
    for (const f of t.feltetek || []) {
      items.push(menuItem({ nev: `${f.nev} — feltét (${t.nev})`, leiras: "Kiegészítő feltét", ar: f.ar }));
    }
  }
  const sec = { "@type": "MenuSection", name: nev };
  if (leiras) sec.description = leiras;
  if (items.length) sec.hasMenuItem = items;
  return sec;
}

// Utolsó módosítás dátuma a git-előzményből (sitemap lastmod)
function gitDatum(fajlok) {
  try {
    const d = execSync(`git log -1 --format=%cs -- ${fajlok.join(" ")}`, { encoding: "utf8" }).trim();
    if (d) return d;
  } catch (e) {}
  return new Date().toISOString().slice(0, 10);
}

export default function (eleventyConfig) {
  eleventyConfig.addPlugin(HtmlBasePlugin);

  // Változatlanul átmásolt fájlok: képek, PDF-ek, videó
  eleventyConfig.addPassthroughCopy({ "src/file": "file" });
  eleventyConfig.addPassthroughCopy({ "src/static": "/" });

  eleventyConfig.addGlobalData("teszt", TESZT);
  eleventyConfig.addGlobalData("prefix", PREFIX);

  // Teszt-címen (alkönyvtárban) a szkriptekben és stílusokban lévő "/file/..."
  // útvonalakat is el kell látni az előtaggal; a href/src-t a HtmlBasePlugin intézi.
  if (PREFIX !== "/") {
    eleventyConfig.addTransform("prefix-file-utak", function (tartalom) {
      if (!(this.page.outputPath || "").endsWith(".html")) return tartalom;
      return tartalom.replace(/(["'(])\/file\//g, `$1${PREFIX}file/`);
    });
  }
  eleventyConfig.addGlobalData("epitesDatum", new Date().toISOString().slice(0, 10));

  // Minden oldal a régi, .html végű címén jelenik meg (etlap.njk → /etlap.html)
  eleventyConfig.addGlobalData("eleventyComputed", {
    permalink: (data) => {
      if (data.permalink) return data.permalink;
      const stem = data.page.filePathStem;
      return /\.[a-z]+$/.test(stem) ? stem : stem + ".html";
    },
  });

  eleventyConfig.addFilter("arSzam", arSzam);
  // 9990 → "9.990" (oldalakon) / "9 990" (szöveges leírásokban)
  eleventyConfig.addFilter("ezres", (n, sep = ".") =>
    String(n).replace(/\B(?=(\d{3})+(?!\d))/g, sep));
  eleventyConfig.addFilter("menuSection", menuSection);
  // Szekciólista (alblokkokkal együtt) → MenuSection-ök
  eleventyConfig.addFilter("ldSzekciok", (szekciok) => {
    const out = [];
    for (const s of szekciok || []) {
      out.push(menuSection(`${s.cim}${s.cim_kiemelt}`.trim(), s.tetelek, s.megjegyzes));
      for (const b of s.alblokkok || []) {
        out.push(menuSection(`${b.cim}${b.cim_kiemelt}`.trim(), b.tetelek, b.zaro_megjegyzes));
      }
    }
    return out;
  });
  // Nyitvatartás → schema.org OpeningHoursSpecification (azonos idejű napok összevonva)
  eleventyConfig.addFilter("nyitvaLd", (napok) => {
    const EN = { "Hétfő": "Monday", "Kedd": "Tuesday", "Szerda": "Wednesday", "Csütörtök": "Thursday",
                 "Péntek": "Friday", "Szombat": "Saturday", "Vasárnap": "Sunday" };
    const csoport = new Map();
    for (const n of napok || []) {
      if (!n.nyitva) continue;
      const zar = n.zar === "24:00" ? "00:00" : n.zar;
      const kulcs = `${n.nyit}|${zar}`;
      if (!csoport.has(kulcs)) csoport.set(kulcs, []);
      csoport.get(kulcs).push(EN[n.nap]);
    }
    return [...csoport].map(([k, nap]) => {
      const [opens, closes] = k.split("|");
      return { "@type": "OpeningHoursSpecification", dayOfWeek: nap, opens, closes };
    });
  });
  // Nyitvatartás szövegesen: "H–Cs és V 08:30–22:00, P–Szo 08:30–24:00"
  eleventyConfig.addFilter("nyitvaSzoveg", (napok) => {
    const ROV = ["H", "K", "Sze", "Cs", "P", "Szo", "V"];
    const idok = new Map();
    (napok || []).forEach((n, i) => {
      const k = n.nyitva ? `${n.nyit}–${n.zar}` : "zárva";
      if (!idok.has(k)) idok.set(k, []);
      idok.get(k).push(i);
    });
    const reszek = [];
    for (const [ido, idx] of idok) {
      const futamok = [];
      for (const i of idx) {
        const utolso = futamok[futamok.length - 1];
        if (utolso && utolso[1] === i - 1) utolso[1] = i; else futamok.push([i, i]);
      }
      const napSzoveg = futamok.map(([a, b]) => (a === b ? ROV[a] : `${ROV[a]}–${ROV[b]}`)).join(" és ");
      reszek.push(ido === "zárva" ? `${napSzoveg} zárva` : `${napSzoveg} ${ido}`);
    }
    return reszek.join(", ");
  });
  eleventyConfig.addFilter("json", (v) => JSON.stringify(v, null, 2));
  eleventyConfig.addFilter("gitDatum", (fajlok) => gitDatum([].concat(fajlok)));

  return {
    dir: { input: "src", output: "_site" },
    templateFormats: ["njk"],
    htmlTemplateEngine: "njk",
    pathPrefix: PREFIX,
  };
}
