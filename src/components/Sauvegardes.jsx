import React,{useEffect,useMemo,useState} from "react";
import {construireSauvegarde,lireSauvegarde,planifierRestauration} from "../lib/backup";
import {listerFics,listerMoments,listerLectures,restaurerSauvegarde} from "../lib/api";
import {C,sans} from "../lib/theme";

export default function Sauvegardes({session,fics,moments,lectures,rafraichir,backupRecue,oublierBackup}) {
  const [backup,setBackup]=useState(null);
  const [erreur,setErreur]=useState("");
  const [info,setInfo]=useState("");
  const [occupe,setOccupe]=useState(false);
  const charger=d=>{
    try{setBackup(lireSauvegarde(d));setErreur("");setInfo("");}
    catch(e){setBackup(null);setErreur(e.message);}
  };
  useEffect(()=>{ if(backupRecue){charger(backupRecue);oublierBackup?.();} },[backupRecue]);
  const plan=useMemo(()=>backup?planifierRestauration(backup,fics,moments,lectures):null,[backup,fics,moments,lectures]);
  const prendreDonnees=()=>Promise.all([listerFics(),listerMoments(),listerLectures()]);
  const exporter=async()=>{
    setOccupe(true);setErreur("");setInfo("");
    try{
      const data=construireSauvegarde(...await prendreDonnees());
      const a=document.createElement("a");
      const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:"application/json"}));
      a.href=url;
      a.download="fantheque-sauvegarde-"+data.exportedAt.slice(0,10)+".json";
      a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
      setInfo("Sauvegarde complète téléchargée. Elle contient tes notes privées : garde-la en lieu sûr.");
    }catch(e){setErreur(e.message);}
    finally{setOccupe(false);}
  };
  const restaurer=async()=>{
    setOccupe(true);setErreur("");setInfo("");
    try{
      // Relecture avant écriture : aucune écriture à partir d'une ancienne bibliothèque.
      const frais=planifierRestauration(backup,...await prendreDonnees());
      if(frais.fics.length!==plan.fics.length || frais.moments.length!==plan.moments.length || frais.lectures.length!==plan.lectures.length || frais.conflits!==plan.conflits){
        await rafraichir(); throw new Error("La bibliothèque a changé. Vérifie le nouvel aperçu avant de restaurer.");
      }
      await restaurerSauvegarde(frais,session.user.id);
      setBackup(null);
      setInfo("Sauvegarde fusionnée : aucune fiche existante écrasée.");
      await rafraichir();
    }catch(e){setErreur(e.message || "Restauration impossible.");}
    finally{setOccupe(false);}
  };
  return <section aria-label="Sauvegarde" style={{padding:"14px 0",fontFamily:sans,display:"grid",gap:10,color:C.charbon,fontSize:13}}>
    <h3 style={{fontWeight:500,margin:0}}>Sauvegarder et restaurer</h3>
    <p style={{margin:0,color:C.taupe}}>Sauvegarde complète des fiches, souvenirs et journal de lecture.</p>
    <button type="button" disabled={occupe} onClick={exporter}>Télécharger ma sauvegarde JSON</button>
    <label>Restaurer un fichier (aussi compatible ancien export)
      <input type="file" accept=".json,application/json" disabled={occupe} style={{display:"block",width:"100%",marginTop:8}} onChange={async e=>{
        const file=e.target.files?.[0];e.target.value="";
        if(!file)return;
        setOccupe(true);
        try{charger(JSON.parse(await file.text()));}catch(err){setErreur(err.message);}
        finally{setOccupe(false);}
      }} />
    </label>
    {plan && <div style={{border:"1px solid "+C.filet,padding:12,borderRadius:10}}>
      {backup.legacy && <p>Ancien export : il ne contient pas les souvenirs ni le journal.</p>}
      <p>{plan.fics.length} nouvelle(s) fiche(s), {plan.identiques} déjà présente(s), {plan.moments.length} souvenir(s), {plan.lectures.length} lecture(s).</p>
      {plan.conflits>0 && <p>{plan.conflits} fiche(s) différente(s) seront conservées en copies distinctes, sans écraser les versions actuelles.</p>}
      <div style={{display:"flex",gap:8}}>
        <button type="button" disabled={occupe} onClick={restaurer}>Confirmer la fusion</button>
        <button type="button" disabled={occupe} onClick={()=>setBackup(null)}>Annuler</button>
      </div>
    </div>}
    {erreur && <p role="alert">{erreur}</p>}
    {info && <p role="status">{info}</p>}
  </section>;
}
