import React, { useCallback, useEffect, useRef, useState } from "react";
import { supabase, estConfigure } from "./lib/supabase";
import { modeDemo, listerFics, listerMoments, listerLectures } from "./lib/api";
import { C, sans, serif } from "./lib/theme";
import Connexion from "./screens/Connexion";
import Bibliotheque from "./screens/Bibliotheque";
import Ajouter from "./screens/Ajouter";
import FicheFic from "./screens/FicheFic";
import Stats from "./screens/Stats";
import Retrouve from "./screens/Retrouve";
import Profil from "./screens/Profil";
import Importer from "./screens/Importer";
import { decoderLien, lireDonnees } from "./lib/import";
import {partageDepuisQuery} from "./lib/liens";

const CLE_RECUES = "fantheque-import";

const STYLES_GLOBAUX = `
  @import url('https://fonts.googleapis.com/css2?family=Cormorant:ital,wght@0,400;0,500;0,600;1,400;1,500&family=Outfit:wght@200;300;400;500&display=swap');
  * { box-sizing: border-box; }
  body { margin: 0; }
  button { font-family: inherit; }
  input::placeholder, textarea::placeholder { color: #C9C0BA; opacity: 1; }
`;

export default function App() {
  const [session, setSession] = useState(undefined); // undefined = chargement
  const [ecran, setEcran] = useState("biblio");
  const [ficOuverteId, setFicOuverteId] = useState(null);
  const [fics, setFics] = useState([]);
  const [moments, setMoments] = useState([]);
  const [lectures, setLectures] = useState([]);
  const [recues, setRecues] = useState(null);
  const [partage,setPartage]=useState(null);
  const [backupRecue,setBackupRecue]=useState(null);
  const [proprietaire,setProprietaire]=useState(null);
  const [chargement,setChargement]=useState(false);
  const [erreurChargement,setErreurChargement]=useState("");
  const uid=modeDemo?"demo":session?.user?.id;
  const actif=useRef(uid);
  actif.current=uid;
  const chargementSeq=useRef(0);
  const comptePrecedent=useRef(null); // fics envoyées par l'outil navigateur

  useEffect(()=>{
    try{
      const data=partageDepuisQuery(window.location.search);
      if(data){
        sessionStorage.setItem("fantheque-partage",JSON.stringify(data));
        history.replaceState(null,"",window.location.pathname+window.location.hash);
        setPartage(data);setEcran("ajouter");
      }else{
        const saved=sessionStorage.getItem("fantheque-partage");
        if(saved){setPartage(JSON.parse(saved));setEcran("ajouter");}
      }
    }catch{}
  },[]);
  const oublierPartage=()=>{sessionStorage.removeItem("fantheque-partage");setPartage(null);};
  /* Données reçues dans l'adresse (#import=…) : gardées le temps de se connecter */
  useEffect(() => {
    const code = window.location.hash.match(/^#import=(.+)$/)?.[1];
    if (code) {
      history.replaceState(null, "", window.location.pathname + window.location.search);
      decoderLien(code)
        .then((texte) => {
          sessionStorage.setItem(CLE_RECUES, texte);
          setRecues(lireDonnees(texte));
          setEcran("importer");
        })
        .catch((e) => console.error("Import illisible :", e));
    } else {
      const texte = sessionStorage.getItem(CLE_RECUES);
      if (texte) {
        try {
          setRecues(lireDonnees(texte));
          setEcran("importer");
        } catch {
          sessionStorage.removeItem(CLE_RECUES);
        }
      }
    }
  }, []);
  const oublierRecues = () => {
    sessionStorage.removeItem(CLE_RECUES);
    setRecues(null);
  };

  /* Session : réelle via Supabase, ou factice en mode démo */
  useEffect(() => {
    if (modeDemo) {
      setSession({ user: { id:"demo", email: "demo@fantheque.app", created_at: new Date().toISOString() } });
      return;
    }
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: abonnement } = supabase.auth.onAuthStateChange((_evt, s) => setSession(s));
    return () => abonnement.subscription.unsubscribe();
  }, []);

  const recharger = useCallback(async () => {
    if (!uid) return;
    const seq=++chargementSeq.current;
    setChargement(true);
    setErreurChargement("");
    try {
      const [f,m,l]=await Promise.all([listerFics(),listerMoments(),listerLectures()]);
      if(actif.current!==uid || seq!==chargementSeq.current)return;
      setFics(f);setMoments(m);setLectures(l);setProprietaire(uid);
    } catch (err) {
      if(actif.current===uid && seq===chargementSeq.current)setErreurChargement(err.message || "Impossible de charger la bibliothèque.");
    } finally {
      if(actif.current===uid && seq===chargementSeq.current)setChargement(false);
    }
  }, [uid]);

  useEffect(() => {
    setFics([]);setMoments([]);setLectures([]);setProprietaire(null);setFicOuverteId(null);
    if(comptePrecedent.current && comptePrecedent.current!==uid) {
      setBackupRecue(null);setRecues(null);setPartage(null);setEcran("biblio");
      sessionStorage.removeItem(CLE_RECUES);sessionStorage.removeItem("fantheque-partage");
    }
    comptePrecedent.current=uid;
    if(uid)recharger();
    return ()=>{++chargementSeq.current;};
  }, [uid,recharger]);

  const ficOuverte = fics.find((f) => f.id === ficOuverteId) ?? null;

  const ouvrirFic = (f) => setFicOuverteId(f.id);
  const fermerFic = () => setFicOuverteId(null);
  const changerEcran = (id) => {
    setEcran(id);
    setFicOuverteId(null);
    if(id!=="ajouter"&&partage)oublierPartage();
  };

  const tabs = [
    { id: "biblio", label: "Biblio" },
    { id: "retrouve", label: "Retrouve" },
    { id: "stats", label: "Stats" },
    { id: "profil", label: "Profil" },
  ];

  return (
    <div
      style={{
        minHeight: "100dvh",
        background: "linear-gradient(165deg, #F1EAE3, #E4D8CF)",
        display: "flex",
        justifyContent: "center",
      }}
    >
      <style>{STYLES_GLOBAUX}</style>

      <div
        style={{
          width: "100%",
          maxWidth: 430,
          height: "100dvh",
          background: C.fond,
          color: C.charbon,
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
          position: "relative",
          boxShadow: "0 0 60px rgba(43,38,39,.18)",
        }}
      >
        {modeDemo && session && (
          <div
            style={{
              background: C.nudePale,
              textAlign: "center",
              padding: "8px 16px",
              fontFamily: sans,
              fontSize: 10,
              letterSpacing: 1.2,
              color: C.nude,
              textTransform: "uppercase",
            }}
          >
            Mode démo — connecte Supabase pour sauvegarder (voir README)
          </div>
        )}

        {session === undefined && (
          <div
            style={{
              flex: 1,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontFamily: serif,
              fontStyle: "italic",
              color: C.taupe,
            }}
          >
            Fanthèque…
          </div>
        )}

        {session === null && estConfigure && <Connexion />}

        {session && proprietaire!==uid && (
          <div style={{flex:1,padding:24,fontFamily:sans}} role="status">
            {erreurChargement ? <><p role="alert">{erreurChargement}</p><button onClick={recharger}>Réessayer</button></> : "Chargement de ta bibliothèque…"}
          </div>
        )}
        {session && proprietaire===uid && (
          <>
            {erreurChargement && <div role="alert" style={{padding:10,color:C.charbon}}>Mise à jour impossible. <button onClick={recharger}>Réessayer</button></div>}
            <div style={{ flex: 1, overflowY: "auto", paddingBottom: 20 }}>
              {ficOuverte ? (
                <FicheFic
                  fic={ficOuverte}
                  moments={moments.filter((m) => m.fic_id === ficOuverte.id)}
                  retour={fermerFic}
                  onMaj={recharger}
                />
              ) : (
                <>
                  {ecran === "biblio" && (
                    <Bibliotheque fics={fics} ouvrirFic={ouvrirFic} ouvrirImport={() => changerEcran("importer")} />
                  )}
                  {ecran === "ajouter" && (
                    <Ajouter
                      partage={partage}
                      apresAjout={async () => {
                        oublierPartage();
                        await recharger();
                        setEcran("biblio");
                      }}
                    />
                  )}
                  {ecran === "retrouve" && (
                    <Retrouve fics={fics} moments={moments} ouvrirFic={ouvrirFic} />
                  )}
                  {ecran === "stats" && <Stats fics={fics} lectures={lectures} />}
                  {ecran === "profil" && (
                    <Profil key={uid} session={session} fics={fics} moments={moments} lectures={lectures} rafraichir={recharger} backupRecue={backupRecue} oublierBackup={()=>setBackupRecue(null)} ouvrirImport={() => changerEcran("importer")} />
                  )}
                  {ecran === "importer" && (
                    <Importer
                      fics={fics}
                      recues={recues}
                      oublierRecues={oublierRecues}
                      apresImport={recharger}
                      ouvrirRestauration={backup=>{setBackupRecue(backup);changerEcran("profil");}}
                    />
                  )}
                </>
              )}
            </div>

            {!ficOuverte && ecran !== "ajouter" && ecran !== "importer" && (
              <button
                onClick={() => changerEcran("ajouter")}
                aria-label="Ajouter une fic"
                style={{
                  position: "absolute",
                  bottom: 80,
                  right: 22,
                  width: 50,
                  height: 50,
                  borderRadius: "50%",
                  border: "none",
                  background: C.charbon,
                  color: "#fff",
                  fontSize: 22,
                  fontWeight: 300,
                  cursor: "pointer",
                  boxShadow: "0 8px 22px rgba(43,38,39,.3)",
                }}
              >
                +
              </button>
            )}

            <div
              style={{
                display: "flex",
                background: "rgba(252,250,247,.97)",
                borderTop: `1px solid ${C.filet}`,
                padding: "13px 0 16px",
              }}
            >
              {tabs.map((t) => {
                const actif = ecran === t.id && !ficOuverte;
                return (
                  <button
                    key={t.id}
                    onClick={() => changerEcran(t.id)}
                    style={{
                      flex: 1,
                      background: "none",
                      border: "none",
                      cursor: "pointer",
                      fontFamily: sans,
                      fontSize: 9.5,
                      fontWeight: actif ? 500 : 300,
                      letterSpacing: 2.5,
                      textTransform: "uppercase",
                      color: actif ? C.charbon : C.taupe,
                    }}
                  >
                    <div
                      style={{
                        width: 4,
                        height: 4,
                        borderRadius: "50%",
                        background: actif ? C.nude : "transparent",
                        margin: "0 auto 6px",
                      }}
                    />
                    {t.label}
                  </button>
                );
              })}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
