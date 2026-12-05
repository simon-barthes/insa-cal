// Transforme l'ICS brut d'ADE en ICS lisible sur telephone.
// Titre : "TYPE - Matiere - Salle" (ex: "CM - Math - Turing").
import type { Config } from "./config.ts";

// FIMI:2:S1::PH-TF:TP::055 #001 TP1   |  CDS:EPS:S0::2A:TD::EPS-2-S0-LU08--05 #001
// HU:L:S1::ANG-2:TD::ANG-2FC-M14--04 #005
const STRUCT_RE =
  /^([A-Z]+):([A-Z0-9]+):(S\d)::([A-Z0-9-]+):(CM|TD|TP|EV|EDT|DS|CC|EX)::(\S*)\s*(?:#\d+)?\s*(.*)$/;

interface Ev {
  lines: string[]; // lignes depliees, hors BEGIN/END
  summary: string; // texte (desechappe)
  location: string; // texte (desechappe)
  description: string; // texte (desechappe)
  start: number;
  end: number;
  placeholder: boolean; // "Creneau XXX" generique d'ADE
  title: string;
  hidden: boolean;
}

export interface Result {
  ics: string;
  total: number;
  hidden: number;
  unknownCodes: string[];
}

const unescapeText = (s: string) =>
  s.replace(/\\([\\,;nN])/g, (_, c) => (c === "n" || c === "N" ? "\n" : c));
const escapeText = (s: string) =>
  s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");

function parseDate(v: string): number {
  const m = v.match(/(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2}))?/);
  if (!m) return NaN;
  const [, y, mo, d, h = "0", mi = "0", s = "0"] = m;
  // ADE donne de l'UTC ("Z"); a defaut on traite comme UTC, ca ne sert qu'aux chevauchements.
  return Date.UTC(+y, +mo - 1, +d, +h, +mi, +s);
}

function fold(line: string): string {
  const enc = new TextEncoder();
  if (enc.encode(line).length <= 75) return line;
  const out: string[] = [];
  let cur = "";
  let curLen = 0;
  let limit = 75;
  for (const ch of line) {
    const n = enc.encode(ch).length;
    if (curLen + n > limit) {
      out.push(cur);
      cur = "";
      curLen = 0;
      limit = 74; // la ligne suivante commence par un espace
    }
    cur += ch;
    curLen += n;
  }
  out.push(cur);
  return out.join("\r\n ");
}

export function cleanLocation(loc: string): string {
  if (!loc) return "";
  const seen = new Set<string>();
  const res: string[] = [];
  for (let raw of loc.split(",")) {
    raw = raw.replace(/\([^)]*\)/g, " ").replace(/\s+/g, " ").trim();
    if (!raw) continue;
    if (raw.includes(" - ")) {
      const segs = raw.split(" - ").map((s) => s.trim()).filter(Boolean);
      raw = segs.length >= 2 ? segs[1] : segs[0];
    }
    raw = raw.replace(/^(Amphi|Salle|Labo|Room)\s+/i, "");
    const first = raw.split(" ")[0];
    if (first && !seen.has(first)) {
      seen.add(first);
      res.push(first);
    }
  }
  return res.join(" / ");
}

const join = (...parts: string[]) => parts.filter(Boolean).join(" - ");

function buildDescription(ev: Ev): string {
  // DESCRIPTION ADE : "\n[CODE] Nom complet\n(...)\n\nCODE\nProf 1\nProf 2\n\n(Exporté le:...)\n\n"
  const lines = ev.description.split("\n").map((l) => l.trim());
  const nameLine = lines.find((l) => l.startsWith("["));
  const fullName = nameLine ? nameLine.replace(/^\[[^\]]*\]\s*/, "") : "";
  const profs: string[] = [];
  const codeIdx = lines.findIndex((l, i) => i > 0 && l !== "" && !l.startsWith("[") && !l.startsWith("("));
  if (codeIdx >= 0) {
    for (let i = codeIdx + 1; i < lines.length && lines[i] !== ""; i++) {
      if (!lines[i].startsWith("(Export")) profs.push(lines[i]);
    }
  }
  const out: string[] = [];
  if (fullName && fullName !== ev.summary) out.push(fullName);
  if (profs.length) out.push(profs.join(", "));
  if (ev.location) out.push(ev.location);
  out.push(`ADE : ${ev.summary}`);
  return out.join("\n");
}

function makeTitle(ev: Ev, cfg: Config, unknown: Set<string>): { title: string; placeholder: boolean; alwaysHide?: boolean } {
  const salle0 = cleanLocation(ev.location);
  const m = ev.summary.match(STRUCT_RE);
  if (m) {
    const [, dept, sub, , code, type, , suffixRaw] = m;
    let base = code.split("-")[0];
    if (dept === "CDS" && sub === "EPS") base = "EPS"; // cours de sport reels
    if (!(base in cfg.matiere)) unknown.add(base);
    const mat = cfg.matiere[base] ?? base;
    const salle = salle0 || cfg.matiereDefaultLocation[base] || "";
    const suffix = suffixRaw.trim();
    if (type === "EDT" && cfg.alwaysHide.includes(base)) {
      return { title: join(type, mat), placeholder: true, alwaysHide: true };
    }
    if (base in cfg.fixedTitle) {
      return { title: join(cfg.fixedTitle[base], salle0), placeholder: type === "EDT" };
    }
    if (type === "EV" && /\bEFS\b/.test(suffix)) {
      return { title: join("EFS", mat, salle), placeholder: false };
    }
    if (type === "EDT" && base === "ACT" && suffix) {
      return { title: join(suffix, salle0), placeholder: false }; // ex: "Forum des P2i"
    }
    if (suffix in cfg.suffixType) {
      const st = cfg.suffixType[suffix];
      return { title: join(st.type, mat, st.salle ?? salle), placeholder: false };
    }
    const matTxt = suffix ? `${mat} (${suffix})` : mat;
    return { title: join(type, matTxt, salle), placeholder: type === "EDT" };
  }
  for (const r of cfg.freeFormRules) {
    const re = new RegExp(r.match);
    const mm = ev.summary.match(re);
    if (mm) {
      const t = r.title.replace(/\$(\d)/g, (_, i) => mm[+i] ?? "");
      return { title: join(t, salle0), placeholder: false };
    }
  }
  return { title: join(ev.summary.trim(), salle0), placeholder: false };
}

export function transformIcs(raw: string, cfg: Config, calName: string): Result {
  const text = raw.replace(/\r?\n[ \t]/g, "");
  const allLines = text.split(/\r?\n/);
  const events: Ev[] = [];
  let cur: string[] | null = null;
  for (const line of allLines) {
    if (line === "BEGIN:VEVENT") cur = [];
    else if (line === "END:VEVENT" && cur) {
      const get = (k: string) => {
        const l = cur!.find((x) => x.startsWith(k + ":") || x.startsWith(k + ";"));
        return l ? l.slice(l.indexOf(":") + 1) : "";
      };
      events.push({
        lines: cur,
        summary: unescapeText(get("SUMMARY")),
        location: unescapeText(get("LOCATION")),
        description: unescapeText(get("DESCRIPTION")),
        start: parseDate(get("DTSTART")),
        end: parseDate(get("DTEND")),
        placeholder: false,
        title: "",
        hidden: false,
      });
      cur = null;
    } else if (cur) cur.push(line);
  }

  const unknown = new Set<string>();
  for (const ev of events) {
    const t = makeTitle(ev, cfg, unknown);
    ev.title = t.title;
    ev.placeholder = t.placeholder;
    ev.hidden = !!t.alwaysHide;
  }

  // Un creneau generique ADE ("Creneau LV/SOU/EPS/ACT") est masque s'il chevauche un vrai cours.
  const real = events.filter((e) => !e.placeholder);
  for (const ev of events) {
    if (!ev.placeholder || ev.hidden) continue;
    ev.hidden = real.some((o) => o.start < ev.end && ev.start < o.end);
  }

  const out: string[] = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//insa-cal//ADE reformat//FR",
    "CALSCALE:GREGORIAN",
    `X-WR-CALNAME:${escapeText(calName)}`,
    "X-WR-TIMEZONE:Europe/Paris",
    "REFRESH-INTERVAL;VALUE=DURATION:PT1H",
    "X-PUBLISHED-TTL:PT1H",
  ];
  const keep = events.filter((e) => !e.hidden);
  for (const ev of keep) {
    out.push("BEGIN:VEVENT");
    for (const l of ev.lines) {
      if (/^(SUMMARY|DESCRIPTION)[:;]/.test(l)) continue;
      if (/^SEQUENCE[:;]/.test(l)) continue; // ADE met un nombre geant qui change a chaque export
      out.push(l);
    }
    out.push(`SUMMARY:${escapeText(ev.title)}`);
    out.push(`DESCRIPTION:${escapeText(buildDescription(ev))}`);
    out.push("END:VEVENT");
  }
  out.push("END:VCALENDAR");
  return {
    ics: out.map(fold).join("\r\n") + "\r\n",
    total: keep.length,
    hidden: events.length - keep.length,
    unknownCodes: [...unknown].sort(),
  };
}
