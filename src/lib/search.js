const stop = new Set("que qui quoi avec pour dans une les des aux sur est sont ses son mes mon ma tes ton ta cette ces comme mais plus pas par chez après avant alors tout tous elle elles lui leur leurs nous vous ils je tu où quand comment".split(" "));
export const normaliserRecherche = s => String(s ?? "").normalize("NFD").replace(/\p{M}/gu,"").toLowerCase().replace(/[^\p{L}\p{N}]+/gu," ").trim();
const tokens = s => normaliserRecherche(s).split(/\s+/).filter(Boolean);
const motsUtiles = s => [...new Set(tokens(s).filter(t=>t.length>=2&&!stop.has(t)))];
// Distance de Levenshtein bornée : une coquille pour 4+ lettres, deux pour 8+.
function proche(a,b) {
  const max=a.length>=8?2:a.length>=4?1:0;
  if(!max || Math.abs(a.length-b.length)>max) return false;
  let prev=Array.from({length:b.length+1},(_,i)=>i);
  for(let i=1;i<=a.length;i++) {
    const next=[i];
    for(let j=1;j<=b.length;j++) next[j]=Math.min(next[j-1]+1,prev[j]+1,prev[j-1]+(a[i-1]===b[j-1]?0:1));
    prev=next;
  }
  return prev[b.length]<=max;
}
export function construireIndex(fics,moments) {
  const byFic=new Map();
  for(const m of moments) {
    if(!byFic.has(m.fic_id)) byFic.set(m.fic_id,[]);
    byFic.get(m.fic_id).push(m.extrait);
  }
  const indexField=(texte,poids,label)=>({texte:String(texte??""),normalise:normaliserRecherche(texte),mots:[...new Set(tokens(texte))],poids,label});
  return fics.map(f=>({fic:f,champs:[
    indexField(f.titre,5,"Titre"),indexField(f.auteur,4,"Auteur"),indexField(f.fandom,3,"Fandom"),
    indexField(f.ship,4,"Couple"),indexField((f.tags||[]).join(" "),3,"Tags"),
    indexField(f.resume,3,"Résumé"),indexField(f.note_perso,5,"Note personnelle"),
    ...((byFic.get(f.id)||[]).map(t=>indexField(t,6,"Souvenir"))),
  ]}));
}
function scoreMot(mot,champ) {
  if(champ.mots.includes(mot)) return champ.poids*3;
  if(mot.length>=3 && champ.mots.some(x=>x.startsWith(mot))) return champ.poids*2;
  if(champ.mots.some(x=>proche(mot,x))) return champ.poids;
  return 0;
}
export function chercherFics(index,query) {
  const mots=motsUtiles(query);
  if(!mots.length)return [];
  const phrase=normaliserRecherche(query);
  return index.flatMap(({fic,champs})=>{
    const scores=mots.map(m=>Math.max(0,...champs.map(c=>scoreMot(m,c))));
    const matching=scores.filter(s=>s>0).length;
    if(!matching)return [];
    const best=champs.map(c=>({c,score:mots.reduce((n,m)=>n+scoreMot(m,c),0)+(phrase.length>=7&&c.normalise.includes(phrase)?c.poids*3:0)})).sort((a,b)=>b.score-a.score)[0];
    const score=scores.reduce((a,b)=>a+b,0)+matching/mots.length*20+best.score*0.25;
    return [{fic,score,matching,label:best.c.label,extrait:best.c.texte}];
  }).sort((a,b)=>b.score-a.score||a.fic.titre.localeCompare(b.fic.titre,"fr"));
}
