/* ════════════════════════════════════════════════════════════
   Import de fics (Wattpad, FanFiction.Net, fichiers)
   Format commun d'un élément importé :
   { src: "ffn"|"wp", sid, titre, auteur, fandom, resume, lien, total,
     mots, complete, tags[], meta, mature, groupes[] }
   ════════════════════════════════════════════════════════════ */

/* ── Normalisation pour repérer les doublons ─────────────── */
export const normaliser = (s = "") =>
  String(s)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\[[^\]]*\]|\([^)]*\)|\{[^}]*\}/g, " ") // [SNAMIONE], (🍋)…
    .replace(/\b(sevmione|snamione|dramione|snanger|fanfiction|fic|ff|hp)\b/g, " ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

export const cleTitreAuteur = (titre, auteur) => `${normaliser(titre)}|${normaliser(auteur)}`;

/* ── Détection du ship ───────────────────────────────────── */
const SHIPS = [
  [/sevmione|snamione|snanger|severus\s*(\/|x|&|et)\s*hermione|hermione\s*(\/|x|&|et)\s*(severus|rogue|snape)/, "Severus / Hermione"],
  [/dramione|(drago|draco)\s*(\/|x|&|et)\s*hermione|hermione\s*(\/|x|&|et)\s*(drago|draco)/, "Drago / Hermione"],
  [/tomione|tom\s*(\/|x)\s*hermione/, "Tom / Hermione"],
  [/drarry|(drago|draco)\s*(\/|x)\s*harry/, "Drago / Harry"],
  [/snarry|severus\s*(\/|x)\s*harry/, "Severus / Harry"],
  [/harmione|harry\s*(\/|x)\s*hermione/, "Harry / Hermione"],
  [/romione|ron\s*(\/|x)\s*hermione/, "Ron / Hermione"],
  [/lumione|lucius\s*(\/|x)\s*hermione/, "Lucius / Hermione"],
  [/wolfstar|sirius\s*(\/|x)\s*remus|remus\s*(\/|x)\s*sirius/, "Sirius / Remus"],
  [/hinny|harry\s*(\/|x)\s*ginny/, "Harry / Ginny"],
];

const PRENOMS = {
  "Severus S.": "Severus",
  "Hermione G.": "Hermione",
  "Draco M.": "Drago",
  "Harry P.": "Harry",
  "Ron W.": "Ron",
  "Ginny W.": "Ginny",
  "Lucius M.": "Lucius",
  "Sirius B.": "Sirius",
  "Remus L.": "Remus",
  "Tom R. Jr.": "Tom",
  "Voldemort": "Voldemort",
};
const prenom = (n) => PRENOMS[n.trim()] || n.trim().replace(/\s+[A-Z]\.$/, "");

function detecterShip(it) {
  // FFnet : « [Hermione G., Severus S.] » dans la ligne d'infos = couple officiel
  const crochets = (it.meta || "").match(/\[([^\]]+)\]/);
  if (crochets) {
    const noms = crochets[1].split(",").map(prenom).filter(Boolean);
    if (noms.length >= 2) {
      // Hermione en second, comme dans « Severus / Hermione »
      noms.sort((a, b) => (a === "Hermione") - (b === "Hermione"));
      return noms.join(" / ");
    }
  }
  const texte = [it.titre, (it.tags || []).join(" "), it.resume, it.meta, (it.groupes || []).join(" ")]
    .join(" ")
    .toLowerCase();
  for (const [re, ship] of SHIPS) if (re.test(texte)) return ship;
  return "";
}

function detecterFandom(it) {
  if (it.fandom) return it.fandom.replace(/^.*?>\s*/, "").trim();
  // FFnet (profil, listes) : « Harry Potter - Rated: M - French - … »
  if (it.src === "ffn" && / - Rated:/.test(it.meta || "")) return it.meta.split(" - Rated:")[0].trim();
  const texte = [it.titre, (it.tags || []).join(" "), it.resume].join(" ").toLowerCase();
  if (/harry\s*potter|harrypotter|poudlard|hogwarts|sevmione|snamione|dramione|hermione|severus|drago|draco/.test(texte))
    return "Harry Potter";
  return "";
}

const nombreDans = (meta, motif) => {
  const m = (meta || "").match(motif);
  return m ? parseInt(m[1].replace(/[,\s.]/g, ""), 10) : null;
};

/* ── Élément importé → fic Fanthèque ─────────────────────── */
export function versFic(it, liste) {
  const total = it.total || nombreDans(it.meta, /Chapters:\s*([\d,]+)/) || 1;
  const mots = it.mots || nombreDans(it.meta, /Words:\s*([\d,]+)/);
  const complete = it.complete ?? /Complete/.test(it.meta || "");
  const tags = Array.isArray(it.tags) ? it.tags.filter(t=>typeof t==="string") : [];
  if (it.mature || /Rated:\s*(Fiction\s*)?M/.test(it.meta || "")) tags.push("M");
  for (const g of it.groupes || []) {
    if (/^Liste de Lecture de /i.test(g)) continue;
    if (/^(Favoris|Suivis|Bibliothèque|Archives) (FFnet|Wattpad)$/.test(g)) continue;
    tags.push(g.toLowerCase());
  }
  return {
    titre: (it.titre || "Sans titre").trim(),
    auteur: (it.auteur || "").trim(),
    fandom: detecterFandom(it),
    ship: detecterShip(it),
    plateforme: it.src === "ffn" ? "FFnet" : it.src === "wp" ? "Wattpad" : it.src==="ao3" ? "AO3" : it.src==="mortelbook" ? "Mortelbook" : it.plateforme || "Autre",
    statut: complete ? "Complète" : "En cours d'écriture",
    lien: it.lien || (it.src === "ffn" ? `https://www.fanfiction.net/s/${it.sid}/1/` : ""),
    lus: liste === "finies" ? total : 0,
    total,
    tags: [...new Set(tags)],
    liste,
    resume: (it.resume || "").trim().slice(0, 4000),
    mots: mots || null,
    sources: it.src && it.sid ? [`${it.src}:${it.sid}`] : [],
  };
}

/* ── Wattpad (API ou outil navigateur) → format commun ───── */
export const depuisWattpad = (s, groupe) => ({
  src: "wp",
  sid: String(s.id),
  titre: s.title,
  auteur: s.user?.name || "",
  resume: s.description || "",
  lien: s.url || `https://www.wattpad.com/story/${s.id}`,
  total: s.numParts || null,
  complete: !!s.completed,
  tags: s.tags || [],
  mature: !!s.mature,
  groupes: [groupe],
});

/* ── Liste par défaut selon l'origine ────────────────────── */
export function listeParDefaut(groupe) {
  if (/^Suivis|^Bibliothèque/.test(groupe)) return "encours";
  if (/^Favoris AO3|^Mortelbook/.test(groupe)) return "alire";
  if (/^Archives|^Favoris/.test(groupe)) return "finies";
  return "finies";
}

/* ── Fusionne les éléments entre eux (même fic, plusieurs listes / sites) ── */
export function regrouper(items) {
  const parSource = new Map();
  for (const it of items) {
    const k = `${it.src}:${it.sid}`;
    const p = parSource.get(k);
    if (p) {
      p.groupes = [...new Set([...p.groupes, ...(it.groupes || [])])];
      for (const c of Object.keys(it)) if (p[c] == null || p[c] === "") p[c] = it[c];
    } else parSource.set(k, { ...it, groupes: [...(it.groupes || [])] });
  }
  return [...parSource.values()];
}

/* ── Prépare l'import : nouvelles fics et fusions avec l'existant ──
   choix : { [groupe]: "alire"|"encours"|"finies" } */
export function preparer(items, existantes, choix) {
  const parSource = new Map();
  const parCle = new Map();
  for (const f of existantes) {
    for (const s of f.sources || []) parSource.set(s, f);
    parCle.set(cleTitreAuteur(f.titre, f.auteur), f);
  }

  const ordre = { finies: 3, encours: 2, alire: 1 };
  const nouvelles = [];
  const nouvellesParCle = new Map();
  const fusions = new Map(); // id existante → patch

  for (const it of regrouper(items)) {
    // la liste « la plus avancée » parmi les groupes de la fic
    const liste = (it.groupes.length ? it.groupes : ["?"])
      .map((g) => choix[g] || listeParDefaut(g))
      .sort((a, b) => ordre[b] - ordre[a])[0];
    const fic = versFic(it, liste);
    const cle = cleTitreAuteur(fic.titre, fic.auteur);
    const existante = parSource.get(fic.sources[0]) || parCle.get(cle);

    if (existante) {
      const base = fusions.get(existante.id) || {};
      const sources = [...new Set([...(base.sources || existante.sources || []), ...fic.sources])];
      const tags = [...new Set([...(base.tags || existante.tags || []), ...fic.tags])];
      const patch = { ...base, sources, tags };
      for (const c of ["resume", "fandom", "ship", "lien"]) if (!existante[c] && fic[c]) patch[c] = fic[c];
      if (!existante.mots && fic.mots) patch.mots = fic.mots;
      if ((!existante.auteur) && fic.auteur) patch.auteur=fic.auteur;
      if (/^AO3 #\d+$/.test(existante.titre) && !/^AO3 #\d+$/.test(fic.titre)) patch.titre=fic.titre;
      // détails récupérés plus tard : vrai nombre de chapitres et statut
      if ((existante.total || 1) <= 1 && fic.total > 1) {
        patch.total = fic.total;
        if (existante.liste === "finies") patch.lus = fic.total;
      }
      // Même source et total plus élevé : nouveaux chapitres, sans fausser
      // le journal ni les marquer lus.
      if ((existante.sources||[]).includes(fic.sources[0]) && existante.total>1 && fic.total>existante.total) {
        patch.total=fic.total;
        if(existante.liste==="finies")patch.liste="encours";
      }
      if (existante.statut !== "Complète" && fic.statut === "Complète") patch.statut = "Complète";
      if (existante.plateforme && existante.plateforme !== fic.plateforme && !existante.plateforme.includes(fic.plateforme))
        patch.plateforme = `${existante.plateforme} · ${fic.plateforme}`;
      const change =
        sources.length !== (existante.sources || []).length ||
        tags.length !== (existante.tags || []).length ||
        Object.keys(patch).some((c) => !["sources", "tags"].includes(c));
      if (change) fusions.set(existante.id, patch);
      continue;
    }

    const deja = nouvellesParCle.get(cle);
    if (deja) {
      // même fic sur FFnet et Wattpad : une seule fiche, les deux sources
      deja.sources = [...new Set([...deja.sources, ...fic.sources])];
      deja.tags = [...new Set([...deja.tags, ...fic.tags])];
      if (deja.plateforme !== fic.plateforme && !deja.plateforme.includes(fic.plateforme))
        deja.plateforme = `${deja.plateforme} · ${fic.plateforme}`;
      for (const c of ["resume", "fandom", "ship"]) if (!deja[c] && fic[c]) deja[c] = fic[c];
      if (ordre[fic.liste] > ordre[deja.liste]) {
        deja.liste = fic.liste;
        deja.lus = fic.liste === "finies" ? deja.total : deja.lus;
      }
      continue;
    }
    nouvellesParCle.set(cle, fic);
    nouvelles.push(fic);
  }
  return { nouvelles, fusions: [...fusions.entries()].map(([id, champs]) => ({ id, champs })) };
}

/* ── Lecture des données (fichier collé, outil navigateur, export Fanthèque) ── */
export function lireDonnees(texte) {
  const d = JSON.parse(texte);
  if (d && Array.isArray(d.items)) return d.items; // outil navigateur
  if(d?.app==="mortelbook"&&d.version===1){
    const s=d.story;
    if(!s || typeof s.title!=="string" || !s.title.trim() || !Array.isArray(s.chapters))throw new Error("Histoire Mortelbook invalide.");
    const sid=String(s.id || (s.createdAt||"")+"-"+normaliser(s.title));
    return [{src:"mortelbook",sid,titre:s.title,auteur:typeof s.author==="string"?s.author:"Mortelbook",resume:typeof s.summary==="string"?s.summary:"",total:Math.max(1,s.chapters.length),complete:true,groupes:["Mortelbook"],tags:Array.isArray(s.characters)?s.characters.filter(x=>typeof x==="string"):[]}];
  }
  if(d?.app==="fantheque" || (Array.isArray(d)&&d.every(x=>x&&x.titre!==undefined))){
    throw new Error("Utilise la restauration complète dans Profil pour conserver toutes tes données.");
  }
  throw new Error("Format non reconnu.");
}

/* Données transmises par l'outil navigateur dans l'adresse (#import=…) :
   JSON compressé (gzip) puis encodé en base64url. */
export async function decoderLien(code) {
  const b64 = code.replace(/-/g, "+").replace(/_/g, "/");
  const bin = atob(b64 + "=".repeat((4 - (b64.length % 4)) % 4));
  const octets = Uint8Array.from(bin, (c) => c.charCodeAt(0));
  const flux = new Blob([octets]).stream().pipeThrough(new DecompressionStream("gzip"));
  return await new Response(flux).text();
}
