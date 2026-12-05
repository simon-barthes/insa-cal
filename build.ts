// Genere calendar.ics a partir d'ADE.
//   node build.ts                -> telecharge ADE (variable d'environnement ADE_URL)
//   node build.ts fichier.ics    -> transforme un ICS deja telecharge (test local)
// Affiche la liste des titres produits. Sort en erreur (sans rien ecrire) si ADE ne repond pas
// ou renvoie un calendrier vide : l'ancien calendar.ics reste alors en place.
import { readFileSync, writeFileSync } from "node:fs";
import { CAL_NAME, CONFIG } from "./src/config.ts";
import { transformIcs } from "./src/transform.ts";

async function fetchAde(): Promise<string> {
  const url = process.env.ADE_URL;
  if (!url) throw new Error("ADE_URL manquant (secret GitHub non configure ?)");
  let lastErr: unknown;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const r = await fetch(url, { redirect: "follow", signal: AbortSignal.timeout(60_000) });
      if (!r.ok) throw new Error(`ADE HTTP ${r.status}`);
      return await r.text();
    } catch (e) {
      lastErr = e;
      await new Promise((res) => setTimeout(res, 10_000));
    }
  }
  throw lastErr;
}

const file = process.argv[2];
const raw = file ? readFileSync(file, "utf-8") : await fetchAde();
if (!raw.includes("BEGIN:VCALENDAR") || !raw.includes("BEGIN:VEVENT")) {
  console.error("ADE a renvoye un calendrier vide ou invalide, calendar.ics non modifie.");
  process.exit(1);
}

const res = transformIcs(raw, CONFIG, CAL_NAME);
writeFileSync(new URL("./calendar.ics", import.meta.url), res.ics);

const counts = new Map<string, number>();
for (const m of res.ics.replace(/\r\n /g, "").matchAll(/^SUMMARY:(.*)$/gm)) {
  counts.set(m[1], (counts.get(m[1]) ?? 0) + 1);
}
for (const [t, n] of [...counts].sort()) console.log(String(n).padStart(3), t);
console.log(
  `\nOK: ${res.total} evenements, ${res.hidden} creneaux masques, codes inconnus: ${res.unknownCodes.join(", ") || "aucun"}`,
);
