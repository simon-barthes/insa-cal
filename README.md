# INSA EDT → agenda téléphone (GitHub)

Un workflow GitHub Actions télécharge l'ICS ADE toutes les 15 min, reformate les titres en
`TYPE - Matière - Salle` et publie `calendar.ics` dans le repo. Le téléphone s'abonne à ce fichier.

## Mise en place (tout sur github.com, dans le navigateur)

### 1. Le repo
- **Si tu as encore le repo `insa-cal` de l'an dernier** : garde-le (même lien qu'avant). Supprime dedans
  `transform.py` et `mappings.json` (ouvre le fichier → icône **⋯** → *Delete file* → *Commit changes*).
- **Sinon** : **+** (en haut à droite) → *New repository* → nom `insa-cal` → **Public** → coche *Add a README* → *Create repository*.

### 2. Le secret avec ton lien ADE (à faire AVANT d'uploader)
Dans le repo : **Settings** → *Secrets and variables* → *Actions* → **New repository secret**
- Name : `ADE_URL`
- Secret : `https://ade-outils.insa-lyon.fr/ADE-Cal:~sbarthes!2026-2027:9af8006aca1ba697819462693b24c33a5b3a0e20`

(Le lien ADE reste ainsi privé, il n'apparaît dans aucun fichier.)

### 3. Les fichiers
- **Add file → Upload files** → glisse `build.ts`, `README.md` et le **dossier** `src` (avec `config.ts` et `transform.ts` dedans) → *Commit changes*.
- Workflow : si `.github/workflows/refresh.yml` existe déjà (repo de l'an dernier), ouvre-le → crayon ✏️ → remplace tout
  le contenu ; sinon **Add file → Create new file** → nom `.github/workflows/refresh.yml`. Colle le contenu du fichier
  `.github/workflows/refresh.yml` de ce dossier → *Commit changes*.

### 4. Premier lancement
Onglet **Actions** → *Refresh INSA calendar* → **Run workflow**. Au bout d'environ 30 s le run doit être vert
et `calendar.ics` apparaît à la racine du repo. (Si l'onglet Actions demande d'activer les workflows, accepte.)

### 5. Le téléphone (ICSx⁵)
```
https://raw.githubusercontent.com/<TON_PSEUDO_GITHUB>/insa-cal/main/calendar.ics
```
ICSx⁵ → **+** → colle le lien → synchro toutes les 15 min. Si tu avais déjà ce lien l'an dernier, rien à refaire : juste *Sync*.

Délai d'une modif ADE jusqu'au téléphone : ~15 à 45 min (cron GitHub, cache GitHub de 5 min, synchro ICSx⁵).

## Modifier un nom / changer d'année
- Noms, règles de titres, créneaux masqués : `src/config.ts` (crayon ✏️ sur GitHub → *Commit*) → régénéré tout seul.
- Nouvelle année : change seulement le secret `ADE_URL`, puis *Actions → Run workflow*.
- Après un run, ouvre le run dans l'onglet Actions → étape *Generate calendar.ics* : tu y vois tous les titres
  produits et les « codes inconnus » à ajouter dans `config.ts`.

## Ce que fait le reformatage
- `FIMI:2:S1::PH-TF:TD::055` + salle `106-00-12 - B07` → `TD - Physique - B07`
- Épreuves `EV … EFS` → `EFS - Matière` ; TP de physique numérotés → `TP - Physique (TP1) - LP2.1 / LP2.2`
- Sport → `EDT - Sport` ; créneaux génériques Soutien et Langue cachés (les vrais cours, ex. `TD - Anglais - 022`
  ou `Soutien - Math - E2.3`, restent) ; les autres créneaux génériques sont cachés quand un vrai cours tombe dessus.
- Description : nom complet du cours, profs, salle complète, code ADE d'origine.
- Supprime `METHOD:REQUEST` et le `SEQUENCE` géant d'ADE : c'est ce qui empêchait l'abonnement direct à ADE d'afficher les événements.
- Si ADE est en panne ou renvoie un calendrier vide, le fichier n'est pas modifié (le téléphone garde les cours).

## Test en local (optionnel)
`node build.ts` (avec la variable `ADE_URL`) ou `node build.ts un_export_ade.ics` → écrit `calendar.ics`. Node ≥ 23.

`legacy/` : ancienne version 2025-2026 (Python), à ne pas uploader.
