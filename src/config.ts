// Configuration du flux INSA -> agenda telephone.
// Modifie ce fichier sur GitHub : le calendrier est regenere automatiquement.

// Nom de l'agenda affiche dans l'appli.
export const CAL_NAME = "INSA EDT";

// Le lien ADE n'est PAS ici : il est dans le secret GitHub "ADE_URL" (Settings > Secrets > Actions).

export interface Config {
  // Code matiere ADE (partie avant le premier "-", ex: "PH" pour "PH-TF") -> nom affiche
  matiere: Record<string, string>;
  // Salle par defaut si ADE n'en donne pas
  matiereDefaultLocation: Record<string, string>;
  // Titres libres (SUMMARY qui ne suit pas le format FIMI:...). $1 = 1er groupe capture, la salle est ajoutee a la fin.
  // Le premier qui matche gagne. Si aucun ne matche : titre d'origine + " - salle".
  freeFormRules: { match: string; title: string }[];
  // Creneaux generiques ADE ("Creneau XXX") toujours caches
  alwaysHide: string[];
  // Titre impose par code matiere (remplace "TYPE - Matiere - Salle")
  fixedTitle: Record<string, string>;
  // Suffixe ADE apres le "#00x" -> type affiche a la place (le suffixe disparait du titre),
  // et salle affichee a la place de la liste ADE si "salle" est donne
  suffixType: Record<string, { type: string; salle?: string }>;
}

export const CONFIG: Config = {
  matiere: {
    MA: "Math",
    PH: "Physique",
    CH: "Chimie",
    MS: "Méca-sys",
    CP: "Concep",
    CO: "Concep",
    ISN: "Info",
    ETRE: "ETRE",
    CSS: "CSS",
    TH: "Thermo",
    EPS: "Sport",
    SPE: "Rugby",
    LV: "Langue",
    ANG: "Anglais",
    SOU: "Soutien",
    ACT: "Activité",
    HU: "Humanités",
    PPP: "PPP",
    CE: "CE",
    OMNI: "OMNI",
  },
  alwaysHide: ["SOU", "LV"],
  fixedTitle: {
    EPS: "EDT - Sport",
  },
  suffixType: {
    MS3: { type: "TPS", salle: "LP2.X" }, // "PH-TF:TP::055 #006 MS3" = TPS de physique
  },
  matiereDefaultLocation: {
    SPE: "Terrain",
  },
  freeFormRules: [
    { match: "^CP-\\d+ TP sur plateforme\\s+M[ée]catronique", title: "TP - Mécatronique" },
    { match: "^CP-\\d+ TP sur plateforme\\s+Construction m[ée]tallique", title: "TP - Constr. métal" },
    { match: "^CP-\\d+ TP sur plateforme\\s+LIMP", title: "TP - Impression 3D" },
    { match: "^CP-\\d+ TP sur plateforme\\s+(.+)", title: "TP - $1" },
    { match: "^Soutien MA\\b", title: "Soutien - Math" },
    { match: "^Soutien PH\\b", title: "Soutien - Physique" },
    { match: "^Soutien CH\\b", title: "Soutien - Chimie" },
    { match: "^Soutien MS\\b", title: "Soutien - Méca" },
    { match: "^Soutien ISN\\b", title: "Soutien - Info" },
    { match: "^CHTPS\\b", title: "TPS - Chimie" },
    { match: "^CHTP\\b", title: "TP - Chimie" },
  ],
};
