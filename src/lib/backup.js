// Export indépendant du compte, versionné. Les champs métier connus sont
// explicitement validés; les identifiants de compte ne sont jamais importés.
const FIELDS = {
  titre: "", auteur: "", fandom: "", ship: "", plateforme: "", statut: "En cours d'écriture",
  lien: "", lus: 0, total: 1, note: null, tags: [], note_perso: "", liste: "alire",
  resume: "", mots: null, sources: [],
};
const stamp = value => typeof value === "string" && Number.isFinite(Date.parse(value)) ? new Date(value).toISOString() : undefined;
const id = value => typeof value === "string" && value.trim() ? value : undefined;
const date = value => typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0,10) === value;
const key = value => JSON.stringify(value);
function fiche(row, legacy = false) {
  if (!row || typeof row.titre !== "string" || !row.titre.trim()) throw new Error("Fiche sans titre valide.");
  const out = {};
  for (const [k,v] of Object.entries(FIELDS)) {
    const x = row[k];
    if (x === undefined && legacy) { out[k] = Array.isArray(v) ? [] : v; continue; }
    if (Array.isArray(v) && (!Array.isArray(x) || x.some(t => typeof t !== "string"))) throw new Error("Liste invalide : " + k);
    if (typeof v === "string" && typeof x !== "string") throw new Error("Champ invalide : " + k);
    if (typeof v === "number" && (!Number.isSafeInteger(x) || x < 0)) throw new Error("Nombre invalide : " + k);
    if (v === null && x !== null && (!Number.isSafeInteger(x) || x < 0)) throw new Error("Note/nombre invalide : " + k);
    out[k] = x;
  }
  if (out.total < 1 || out.lus > out.total || (out.note !== null && (out.note < 1 || out.note > 5)) || !["alire","encours","finies"].includes(out.liste)) throw new Error("Progression, liste ou note invalide.");
  if (legacy && row.liste === undefined) out.liste = out.lus >= out.total ? "finies" : out.lus > 0 ? "encours" : "alire";
  // Date de création préservée; updated_at est géré par le serveur.
  if (stamp(row.created_at)) out.created_at = stamp(row.created_at);
  if (stamp(row.updated_at)) out.updated_at = stamp(row.updated_at);
  if (typeof row.suivi === "boolean") out.suivi = row.suivi;
  return out;
}
function souvenir(row) {
  if (!row || !id(row.fic_id) || typeof row.extrait !== "string" || !row.extrait.trim()) throw new Error("Souvenir invalide.");
  return { fic_id: row.fic_id, extrait: row.extrait, ...(stamp(row.created_at) ? {created_at: stamp(row.created_at)} : {}) };
}
function lecture(row) {
  if (!row || (row.fic_id != null && !id(row.fic_id)) || !date(row.jour) || !Number.isSafeInteger(row.chapitres) || row.chapitres < 1) throw new Error("Lecture invalide.");
  return { fic_id: row.fic_id ?? null, jour: row.jour, chapitres: row.chapitres };
}
export function construireSauvegarde(fics,moments,lectures, exportedAt = new Date().toISOString()) {
  return { app: "fantheque", version: 1, exportedAt,
    fics: fics.map(f => ({id:f.id,...fiche(f,true)})),
    moments: moments.map(souvenir),
    lectures: lectures.map(lecture) };
}
export function estSauvegarde(d) {
  return d?.app === "fantheque" || (Array.isArray(d) && d.every(r => r && typeof r.titre === "string"));
}
export function lireSauvegarde(d) {
  const legacy = Array.isArray(d);
  if (!legacy && (d?.app !== "fantheque" || d.version !== 1)) throw new Error("Version de sauvegarde non reconnue.");
  if (!legacy && !["fics","moments","lectures"].every(k => Array.isArray(d[k]))) throw new Error("Sauvegarde incomplète.");
  const source = legacy ? d : d.fics;
  const ids = new Set();
  const fics = source.map((row,i) => {
    const sourceId = id(row.id) || (legacy ? "legacy-" + i : undefined);
    if (!sourceId || ids.has(sourceId)) throw new Error("Identifiants de fiches absents ou en double.");
    ids.add(sourceId);
    return {id: sourceId,...fiche(row,legacy)};
  });
  const moments = legacy ? [] : d.moments.map(souvenir);
  const lectures = legacy ? [] : d.lectures.map(lecture);
  if (moments.some(x=>!ids.has(x.fic_id)) || lectures.some(x=>x.fic_id!==null && !ids.has(x.fic_id))) throw new Error("Une lecture ou un souvenir pointe vers une fiche absente.");
  return {fics,moments,lectures,legacy};
}
// L'identité sémantique ignore les dates de modification mais pas les données
// utilisateur. Une version en conflit reste une copie distincte : jamais de
// suppression ou d'écrasement. Les copies identiques sont reconnues au réimport.
function signature(f) {
  const clean=fiche(f,true);
  delete clean.created_at; delete clean.updated_at;
  clean.suivi=clean.suivi ?? false;
  return key(clean);
}
function identite(f) {
  const norm = s => (s || "").normalize("NFD").replace(/\p{M}/gu,"").trim().toLowerCase();
  return norm(f.titre)+"|"+norm(f.auteur);
}
function compter(rows, fn) {
  const counts=new Map();
  for(const row of rows){const k=fn(row);counts.set(k,(counts.get(k)||0)+1);}
  return counts;
}
function nouvellesOccurrences(source,existantes,fn) {
  const counts=compter(existantes,fn);
  return source.filter(row=>{const k=fn(row); const n=counts.get(k)||0; if(n){counts.set(k,n-1);return false;}return true;});
}
export function planifierRestauration(backup, existantes, moments, lectures, nouveauId = ()=>crypto.randomUUID()) {
  const local = new Map(existantes.map(f=>[signature(f),f.id]));
  const known = new Set(existantes.map(identite));
  const sourcesConnues = new Set(existantes.flatMap(f=>f.sources||[]));
  const mapping = new Map();
  const inserts = []; let conflits=0, identiques=0;
  for(const f of backup.fics) {
    const sig=signature(f);
    if(local.has(sig)){mapping.set(f.id,local.get(sig));identiques++;continue;}
    if(known.has(identite(f)) || (f.sources||[]).some(s=>sourcesConnues.has(s))) conflits++;
    const newId=nouveauId();
    mapping.set(f.id,newId);
    local.set(sig,newId);
    known.add(identite(f));
    (f.sources||[]).forEach(s=>sourcesConnues.add(s));
    const {id:ignored,...fields}=f;
    inserts.push({id:newId,...fields});
  }
  const ms=backup.moments.map(r=>({...r,fic_id:mapping.get(r.fic_id)}));
  const ls=backup.lectures.map(r=>({...r,fic_id:r.fic_id ? mapping.get(r.fic_id) : null}));
  const newMs=nouvellesOccurrences(ms,moments,r=>key([r.fic_id,r.extrait,stamp(r.created_at) ?? ""]));
  const newLs=nouvellesOccurrences(ls,lectures,r=>key([r.fic_id??null,r.jour,r.chapitres]));
  return {fics:inserts,moments:newMs,lectures:newLs,conflits,identiques};
}
