import test from "node:test";
import assert from "node:assert/strict";
import {construireSauvegarde,lireSauvegarde,planifierRestauration} from "../src/lib/backup.js";
import {construireIndex,chercherFics} from "../src/lib/search.js";
import {ficheDepuisLien,partageDepuisQuery,itemsAO3DepuisLiens} from "../src/lib/liens.js";
import {lireDonnees,preparer,versFic} from "../src/lib/import.js";

const fic={id:"old",user_id:"secret-user",titre:"L'Étoile des potions",auteur:"Auteur",fandom:"HP",ship:"Severus / Hermione",plateforme:"AO3",statut:"Complète",lien:"https://archiveofourown.org/works/123",total:60,lus:13,note:5,note_perso:"scène importante",tags:["romance"],liste:"encours",resume:"Résumé",mots:2000,sources:["ao3:123","wp:456"],created_at:"2026-01-01T10:00:00Z",updated_at:"2026-01-01T10:00:00Z",suivi:true};
const moments=[{id:"s1",fic_id:"old",extrait:"Un chaudron explose",created_at:"2026-01-01T10:10:00Z"}];
const lectures=[{id:"l1",fic_id:"old",jour:"2026-01-01",chapitres:2},{id:"l2",fic_id:"old",jour:"2026-01-01",chapitres:2},{id:"l3",fic_id:null,jour:"2026-01-02",chapitres:1}];
test("sauvegarde/restauration v1 : champs, souvenirs, journal, compte isolé",()=>{
  const backup=construireSauvegarde([fic],moments,lectures);
  assert(!JSON.stringify(backup).includes("secret-user"));
  const plan=planifierRestauration(lireSauvegarde(JSON.parse(JSON.stringify(backup))),[],[],[],()=>"new");
  assert.equal(plan.fics[0].id,"new");
  for(const field of ["titre","auteur","fandom","ship","plateforme","statut","lien","lus","total","note","note_perso","tags","liste","resume","mots","sources","suivi"])assert.deepEqual(plan.fics[0][field],fic[field],field);
  assert.equal(plan.moments[0].fic_id,"new");
  assert.equal(plan.lectures.length,3);
  assert.equal(plan.lectures[2].fic_id,null);
  assert.equal(plan.lectures[1].chapitres,2);
  const reprise=planifierRestauration(lireSauvegarde(backup),plan.fics,plan.moments,plan.lectures);
  assert.deepEqual([reprise.fics.length,reprise.moments.length,reprise.lectures.length],[0,0,0]);
});
test("ancienne sauvegarde préserve la lecture et les notes; pas de faux achèvement",()=>{
  const legacy=lireSauvegarde([fic]);
  assert.equal(legacy.legacy,true);
  assert.equal(legacy.fics[0].lus,13);
  assert.equal(legacy.fics[0].liste,"encours");
  assert.equal(legacy.fics[0].note,5);
  assert.equal(legacy.fics[0].note_perso,fic.note_perso);
  assert.throws(()=>lireDonnees(JSON.stringify([fic])),/restauration/);
});
test("conflit de sauvegarde : conserver deux versions puis réimport sans doublon",()=>{
  const backup=lireSauvegarde(construireSauvegarde([fic],moments,lectures));
  const existing={...fic,note_perso:"une note plus récente"};
  const plan=planifierRestauration(backup,[existing],[],[],()=>"copy");
  assert.equal(plan.conflits,1);
  assert.equal(plan.fics[0].note_perso,fic.note_perso);
  assert.equal(existing.note_perso,"une note plus récente");
  assert.equal(plan.moments[0].fic_id,"copy");
  const encore=planifierRestauration(backup,[existing,...plan.fics],plan.moments,plan.lectures);
  assert.equal(encore.fics.length,0);
});
test("sauvegarde invalide refusée avant écriture",()=>{
  assert.throws(()=>lireSauvegarde({app:"fantheque",version:2}),/Version/);
  assert.throws(()=>lireSauvegarde({...construireSauvegarde([fic],moments,lectures),moments:[{fic_id:"unknown",extrait:"x"}]}),/absente/);
});
test("recherche : résumés sans souvenir, accents, coquilles, score",()=>{
  const a={...fic,id:"a",titre:"La lumière",resume:"Une tempête de neige et un refuge",note_perso:""};
  const b={...fic,id:"b",titre:"Neige",resume:"Un été",note_perso:""};
  const c={...fic,id:"c",titre:"Lune",resume:"Le soleil",note_perso:""};
  const index=construireIndex([a,b,c],[{fic_id:"c",extrait:"Une bêtise avec un chaudron"}]);
  assert.equal(chercherFics(index,"tempete neigge")[0].fic.id,"a");
  assert.equal(chercherFics(index,"betise chaudron")[0].fic.id,"c");
  assert.equal(chercherFics(index,"").length,0);
});
test("partage et normalisation de liens AO3, FFnet, Wattpad",()=>{
  assert.equal(ficheDepuisLien("https://archiveofourown.org/works/123/chapters/456").lien,"https://archiveofourown.org/works/123");
  assert.equal(ficheDepuisLien("https://www.fanfiction.net/s/888/9/Mon-histoire").titre,"Mon histoire");
  assert.equal(ficheDepuisLien("https://www.wattpad.com/story/777-titre").sid,"777");
  assert.equal(ficheDepuisLien("https://archiveofourown.org.evil.test/works/123"),null);
  const q=new URLSearchParams({share_title:"Mon titre",share_text:"Lis ceci https://archiveofourown.org/works/123"});
  assert.equal(partageDepuisQuery(q.toString()).titre,"Mon titre");
});
test("import AO3 local : deux chapitres d'un même work donnent une entrée; liste à lire",()=>{
  const items=itemsAO3DepuisLiens("https://archiveofourown.org/works/123/chapters/2\nhttps://archiveofourown.org/works/123/chapters/4");
  const plan=preparer(items,[],{});
  assert.equal(plan.nouvelles.length,1);
  assert.equal(plan.nouvelles[0].plateforme,"AO3");
  assert.equal(plan.nouvelles[0].liste,"alire");
  assert.deepEqual(plan.nouvelles[0].sources,["ao3:123"]);
});
test("import Mortelbook : titre, résumé, chapitres, id et plateforme",()=>{
  const items=lireDonnees(JSON.stringify({app:"mortelbook",version:1,story:{id:"story-1",title:"Mon histoire",author:"Sandra",summary:"Résumé",chapters:["un","deux"],characters:["M"]}}));
  const [fic]=preparer(items,[],{}).nouvelles;
  assert.equal(fic.total,2);
  assert.equal(fic.plateforme,"Mortelbook");
  assert.equal(fic.resume,"Résumé");
  assert.equal(fic.liste,"alire");
  assert.deepEqual(fic.sources,["mortelbook:story-1"]);
});

test("mise à jour depuis la même source détecte un nouveau chapitre sans le marquer lu",()=>{
  const existing={...fic,liste:"finies",lus:60};
  const items=[{src:"ao3",sid:"123",titre:fic.titre,auteur:fic.auteur,total:61,groupes:["Favoris AO3"]}];
  const result=preparer(items,[existing],{});
  assert.equal(result.fusions[0].champs.total,61);
  assert.equal(result.fusions[0].champs.liste,"encours");
  assert.equal(result.fusions[0].champs.lus,undefined);
});
