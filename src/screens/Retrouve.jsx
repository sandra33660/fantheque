import React,{useMemo,useState} from "react";
import {C,serif,sans} from "../lib/theme";
import {Entete,Etiquette} from "../components/ui";
import {construireIndex,chercherFics} from "../lib/search";

export default function Retrouve({fics,moments,ouvrirFic}){
  const [q,setQ]=useState("");
  const index=useMemo(()=>construireIndex(fics,moments),[fics,moments]);
  const resultats=useMemo(()=>chercherFics(index,q),[index,q]);
  const suggestions=useMemo(()=>[...new Set(fics.flatMap(f=>f.tags||[]))].slice(0,5),[fics]);
  const [limite,setLimite]=useState(40);
  return <div style={{padding:"0 24px"}}>
    <Entete surTitre="Plus jamais une fic perdue" titre="Retrouve-fic"/>
    <div style={{paddingTop:16}}>
      <label htmlFor="recherche-fic"><Etiquette>Décris ce dont tu te souviens</Etiquette></label>
      <input id="recherche-fic" type="search" value={q} onChange={e=>{setQ(e.target.value);setLimite(40);}}
       placeholder="une scène, un détail, une émotion…" style={{width:"100%",background:"#fff",border:"1px solid "+C.filet,borderRadius:14,fontFamily:serif,fontSize:17,fontStyle:"italic",color:C.charbon,padding:"13px 16px",marginTop:8}}/>
      <p style={{fontFamily:sans,fontSize:12,color:C.taupe}}>La recherche explore aussi les résumés, titres, couples, tags et notes, même sans souvenir. Elle tolère les petites coquilles.</p>
      <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>
        {suggestions.map(s=><button type="button" key={s} onClick={()=>{setQ(s);setLimite(40);}} style={{fontFamily:sans,border:"1px solid "+C.filet,borderRadius:999,background:q===s?C.nudePale:"#fff",padding:"5px 11px",color:C.charbon}}>{s}</button>)}
      </div>
    </div>
    <div style={{marginTop:22}} role="region" aria-live="polite">
      <Etiquette>{!q.trim()?"Cherche dans toute ta bibliothèque":resultats.length?resultats.length+" fic(s) trouvée(s)":"Aucune fic ne correspond"}</Etiquette>
      <div style={{display:"grid",gap:12,marginTop:10}}>
      {resultats.slice(0,limite).map(r=><button type="button" key={r.fic.id} onClick={()=>ouvrirFic(r.fic)} style={{textAlign:"left",background:"#fff",border:"1px solid "+C.filet,borderRadius:16,padding:"15px 17px",cursor:"pointer",color:C.charbon}}>
        <div style={{display:"flex",justifyContent:"space-between",gap:10}}>
          <span style={{fontFamily:serif,fontSize:18.5,fontWeight:500}}>{r.fic.titre}</span>
          <Etiquette>{r.fic.plateforme}</Etiquette>
        </div>
        <div style={{fontFamily:sans,fontSize:11,color:C.taupe}}>{r.fic.auteur} · {r.label}</div>
        <p style={{fontFamily:serif,fontSize:14.5,lineHeight:1.5,borderLeft:"2px solid "+C.nudePale,paddingLeft:12}}>{r.extrait.length>250?r.extrait.slice(0,250)+"…":r.extrait}</p>
      </button>)}
      {resultats.length>limite&&<button onClick={()=>setLimite(limite+40)}>Afficher plus de résultats</button>}
      {q.trim()&&!resultats.length&&<p style={{fontFamily:serif,fontStyle:"italic"}}>Essaie d'autres mots ou ajoute un détail dont tu te souviens.</p>}
      </div>
    </div>
    <div style={{height:24}}/>
  </div>;
}
