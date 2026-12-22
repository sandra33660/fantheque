import React, { useMemo, useState } from "react";
import { estSauvegarde } from "../lib/backup";
import {itemsAO3DepuisHTML,itemsAO3DepuisLiens} from "../lib/liens";
import { importerFics, listesWattpad } from "../lib/api";
import { preparer, lireDonnees, depuisWattpad, listeParDefaut } from "../lib/import";
import { C, serif, sans } from "../lib/theme";
import { Entete, Etiquette, ChampTexte, BoutonPlein } from "../components/ui";
import codeRecolte from "../recolte/recolte.js?bookmarklet";

const LISTES = [
  { id: "alire", label: "À lire" },
  { id: "encours", label: "En cours" },
  { id: "finies", label: "Terminées" },
];

const Bloc = ({ titre, children }) => (
  <div
    style={{
      background: "#fff",
      border: `1px solid ${C.filet}`,
      borderRadius: 16,
      padding: "18px 18px 8px",
      marginBottom: 16,
    }}
  >
    <div style={{ fontFamily: serif, fontSize: 20, fontWeight: 500, marginBottom: 8 }}>{titre}</div>
    {children}
  </div>
);

const Texte = ({ children, style }) => (
  <div style={{ fontFamily: sans, fontSize: 12.5, fontWeight: 300, color: C.charbon, lineHeight: 1.6, marginBottom: 12, ...style }}>
    {children}
  </div>
);

const BoutonClair = ({ children, ...props }) => (
  <button
    {...props}
    style={{
      width: "100%",
      padding: "12px 0",
      borderRadius: 999,
      border: `1px solid ${C.nude}`,
      background: C.nudePale,
      color: C.nude,
      fontFamily: sans,
      fontSize: 11,
      letterSpacing: 2.5,
      textTransform: "uppercase",
      cursor: "pointer",
      marginBottom: 12,
      opacity: props.disabled ? 0.5 : 1,
    }}
  >
    {children}
  </button>
);

/* Favori court : charge l'outil publié avec l'appli (recolte.js).
   Le code complet (codeRecolte) reste utilisable en secours, collé ailleurs. */
const baseAppli = () => window.location.origin + window.location.pathname.replace(/[^/]*$/, "");
export const marquePage = () =>
  `javascript:(function(){var s=document.createElement('script');s.charset='utf-8';s.src='${baseAppli()}recolte.js?'+Date.now();` +
  `s.onerror=function(){alert('Fanthèque : le site a bloqué l\\'outil.')};document.body.appendChild(s)})()`;
export const codeComplet = () => codeRecolte.replaceAll("__FANTHEQUE__", baseAppli());

export default function Importer({ fics, recues, oublierRecues, apresImport,ouvrirRestauration }) {
  const [items, setItems] = useState(recues || null);
  const [choix, setChoix] = useState({});
  const [liensAO3,setLiensAO3]=useState("");
  const [nomWp, setNomWp] = useState(() => localStorage.getItem("fanthequeWp") || "");
  const [texte, setTexte] = useState("");
  const [occupe, setOccupe] = useState("");
  const [erreur, setErreur] = useState("");
  const [fini, setFini] = useState(null);
  const [copie, setCopie] = useState(false);

  const groupes = useMemo(() => {
    const n = {};
    for (const it of items || []) for (const g of it.groupes || ["?"]) n[g] = (n[g] || 0) + 1;
    return Object.entries(n);
  }, [items]);

  const plan = useMemo(() => (items ? preparer(items, fics, choix) : null), [items, fics, choix]);

  const charger = (liste) => {
    setErreur("");
    setFini(null);
    if (!liste.length) {
      setErreur("Aucune fic trouvée.");
      return;
    }
    setItems(liste);
  };

  const recupererWattpad = async () => {
    const nom = nomWp.trim();
    if (!nom) return;
    setErreur("");
    setOccupe("Wattpad…");
    try {
      localStorage.setItem("fanthequeWp", nom);
      const lists = await listesWattpad(nom);
      charger(lists.flatMap((l) => l.stories.map((s) => depuisWattpad(s, l.name))));
    } catch (e) {
      setErreur(`Wattpad : ${e.message}`);
    } finally {
      setOccupe("");
    }
  };

  const lireTexte = (t) => {
    try {
      const data=JSON.parse(t);
      if(estSauvegarde(data)){ouvrirRestauration(data);return;}
      charger(lireDonnees(t));
    } catch (e) {
      setErreur(`Données illisibles : ${e.message}`);
    }
  };

  const lireFichier = async (e) => {
    const f = e.target.files?.[0];
    if (f) lireTexte(await f.text());
    e.target.value = "";
  };

  const copierOutil = async () => {
    try {
      await navigator.clipboard.writeText(marquePage());
      setCopie(true);
    } catch {
      setErreur("Copie impossible : appuie longuement sur le code ci-dessous pour le copier.");
      setCopie("manuel");
    }
  };

  const lancer = async () => {
    setErreur("");
    try {
      await importerFics(plan.nouvelles, plan.fusions, (fait, total) => setOccupe(`Import : ${fait} / ${total}`));
      setFini({ nouvelles: plan.nouvelles.length, fusions: plan.fusions.length });
      setItems(null);
      setChoix({});
      oublierRecues?.();
      await apresImport();
    } catch (e) {
      setErreur(`Import interrompu : ${e.message}. Relance : les fics déjà importées seront reconnues.`);
      await apresImport();
    } finally {
      setOccupe("");
    }
  };

  const annuler = () => {
    setItems(null);
    setChoix({});
    oublierRecues?.();
  };

  return (
    <div style={{ padding: "0 24px" }}>
      <Entete surTitre="Fanthèque" titre="Importer" />
      <div style={{ height: 14 }} />

      {erreur && <Texte style={{ color: C.nude }}>{erreur}</Texte>}

      {fini && (
        <Bloc titre="C'est fait ✓">
          <Texte>
            {fini.nouvelles} fic{fini.nouvelles > 1 ? "s" : ""} ajoutée{fini.nouvelles > 1 ? "s" : ""}
            {fini.fusions ? `, ${fini.fusions} déjà présente${fini.fusions > 1 ? "s" : ""} complétée${fini.fusions > 1 ? "s" : ""}` : ""}.
          </Texte>
        </Bloc>
      )}

      {items && plan ? (
        <Bloc titre={`${items.length} fics reçues`}>
          <Texte>Choisis où ranger chaque groupe. Une fic présente dans plusieurs groupes va dans la liste la plus avancée.</Texte>
          {groupes.map(([g, n]) => {
            const valeur = choix[g] || listeParDefaut(g);
            return (
              <div key={g} style={{ padding: "10px 0", borderTop: `1px solid ${C.filet}` }}>
                <div style={{ fontFamily: sans, fontSize: 13, marginBottom: 8 }}>
                  {g} <span style={{ color: C.taupe }}>· {n}</span>
                </div>
                <div style={{ display: "flex", gap: 6 }}>
                  {LISTES.map((l) => {
                    const actif = valeur === l.id;
                    return (
                      <button
                        key={l.id}
                        onClick={() => setChoix({ ...choix, [g]: l.id })}
                        style={{
                          flex: 1,
                          padding: "7px 0",
                          borderRadius: 999,
                          fontFamily: sans,
                          fontSize: 9.5,
                          letterSpacing: 1.2,
                          textTransform: "uppercase",
                          color: actif ? "#fff" : C.taupe,
                          background: actif ? C.nude : "transparent",
                          border: `1px solid ${actif ? C.nude : C.filet}`,
                          cursor: "pointer",
                        }}
                      >
                        {l.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
          <div style={{ borderTop: `1px solid ${C.filet}`, padding: "14px 0 4px" }}>
            <Texte>
              <b style={{ fontWeight: 500 }}>{plan.nouvelles.length}</b> nouvelle{plan.nouvelles.length > 1 ? "s" : ""} fic
              {plan.nouvelles.length > 1 ? "s" : ""}
              {plan.fusions.length > 0 && (
                <>
                  {" "}· <b style={{ fontWeight: 500 }}>{plan.fusions.length}</b> déjà dans ta Fanthèque (complétée
                  {plan.fusions.length > 1 ? "s" : ""}, sans doublon)
                </>
              )}
              {items.length - plan.nouvelles.length - plan.fusions.length > 0 &&
                ` · ${items.length - plan.nouvelles.length - plan.fusions.length} doublon(s) fusionné(s) ou déjà à jour`}
            </Texte>
            {plan.nouvelles.slice(0, 5).map((f, i) => (
              <div key={i} style={{ fontFamily: serif, fontSize: 15, color: C.charbon, marginBottom: 4 }}>
                {f.titre} <span style={{ fontFamily: sans, fontSize: 10.5, color: C.taupe }}>— {[f.auteur, f.ship].filter(Boolean).join(" · ")}</span>
              </div>
            ))}
            {plan.nouvelles.length > 5 && <Etiquette>et {plan.nouvelles.length - 5} autres…</Etiquette>}
          </div>
          <div style={{ padding: "14px 0 10px" }}>
            <BoutonPlein onClick={lancer} disabled={!!occupe || plan.nouvelles.length + plan.fusions.length === 0}>
              {occupe || (plan.nouvelles.length + plan.fusions.length ? "Importer" : "Rien de nouveau")}
            </BoutonPlein>
            <button
              onClick={annuler}
              disabled={!!occupe}
              style={{ width: "100%", marginTop: 10, background: "none", border: "none", fontFamily: sans, fontSize: 11, letterSpacing: 2, textTransform: "uppercase", color: C.taupe, cursor: "pointer" }}
            >
              Annuler
            </button>
          </div>
        </Bloc>
      ) : (
        <>
          <Bloc titre="AO3 · favoris">
            <Texte>Colle des liens AO3 (un par ligne) ou charge un fichier HTML de tes favoris enregistré depuis ton navigateur. Aucune connexion ni collecte automatique à AO3.</Texte>
            <textarea aria-label="Liens AO3" value={liensAO3} onChange={e=>setLiensAO3(e.target.value)} placeholder="https://archiveofourown.org/works/…" style={{width:"100%",height:75}}/>
            <BoutonClair disabled={!liensAO3.trim()} onClick={()=>charger(itemsAO3DepuisLiens(liensAO3))}>Préparer l'import des liens</BoutonClair>
            <label style={{fontFamily:sans,fontSize:12}}>Fichier HTML des favoris AO3
              <input type="file" accept=".html,.htm,text/html" style={{width:"100%",margin:"8px 0"}} onChange={async e=>{
                const f=e.target.files?.[0];e.target.value="";
                if(!f)return;
                try{charger(itemsAO3DepuisHTML(await f.text()));}catch(err){setErreur(err.message);}
              }}/>
            </label>
          </Bloc>
          <Bloc titre="Wattpad · listes publiques">
            <Texte>Tes listes de lecture publiques, sans te connecter. Ta bibliothèque et tes archives passent par l'outil navigateur ci-dessous.</Texte>
            <ChampTexte
              label="Nom de compte Wattpad"
              value={nomWp}
              onChange={(e) => setNomWp(e.target.value)}
              placeholder="ex. Sandra33660"
              autoCapitalize="none"
              autoCorrect="off"
            />
            <BoutonClair onClick={recupererWattpad} disabled={!!occupe || !nomWp.trim()}>
              {occupe || "Récupérer mes listes"}
            </BoutonClair>
          </Bloc>

          <Bloc titre="Outil navigateur · FanFiction & Wattpad">
            <Texte>
              Récupère tes <b style={{ fontWeight: 500 }}>favoris et suivis FanFiction.Net</b>, ou ta{" "}
              <b style={{ fontWeight: 500 }}>bibliothèque, tes archives et tes listes Wattpad</b>, depuis le site où tu es connectée. Rien ne
              quitte ton téléphone, à part vers ta Fanthèque.
            </Texte>
            <BoutonClair onClick={copierOutil}>{copie === true ? "Outil copié ✓" : "1. Copier l'outil"}</BoutonClair>
            {copie === "manuel" && (
              <textarea
                readOnly
                value={marquePage()}
                onFocus={(e) => e.target.select()}
                style={{ width: "100%", height: 80, fontSize: 10, marginBottom: 12 }}
              />
            )}
            <Texte>
              <b style={{ fontWeight: 500 }}>2.</b> Dans <b style={{ fontWeight: 500 }}>Chrome</b> (pas l'onglet ouvert depuis Google : ⋮ →
              « Ouvrir dans Chrome »), ajoute n'importe quelle page aux favoris ☆.
              <br />
              <b style={{ fontWeight: 500 }}>3.</b> Ouvre tes favoris, modifie celui-ci : nom <b style={{ fontWeight: 500 }}>Fantheque</b>, et
              colle l'outil à la place de l'adresse (URL).
              <br />
              <b style={{ fontWeight: 500 }}>4.</b> Va sur <b style={{ fontWeight: 500 }}>fanfiction.net</b> connectée, tape{" "}
              <b style={{ fontWeight: 500 }}>Fantheque</b> dans la barre d'adresse et touche la suggestion avec l'étoile ☆.
              <br />
              <b style={{ fontWeight: 500 }}>5.</b> À la fin, touche <b style={{ fontWeight: 500 }}>« Envoyer dans la Fanthèque »</b>.
              <br />
              Même chose ensuite sur <b style={{ fontWeight: 500 }}>wattpad.com</b>.
            </Texte>
          </Bloc>

          <Bloc titre="Coller ou ouvrir des données">
            <Texte>Les données copiées par l'outil, ou un export JSON de la Fanthèque.</Texte>
            <textarea
              value={texte}
              onChange={(e) => setTexte(e.target.value)}
              placeholder="Colle ici…"
              style={{
                width: "100%",
                height: 70,
                border: `1px solid ${C.filet}`,
                borderRadius: 10,
                padding: 10,
                fontFamily: sans,
                fontSize: 12,
                background: C.fond,
                marginBottom: 10,
                resize: "vertical",
              }}
            />
            <BoutonClair onClick={() => lireTexte(texte)} disabled={!texte.trim()}>
              Lire les données
            </BoutonClair>
            <label style={{ display: "block", textAlign: "center", fontFamily: sans, fontSize: 11, letterSpacing: 2, textTransform: "uppercase", color: C.taupe, paddingBottom: 12, cursor: "pointer" }}>
              Ou choisir un fichier…
              <input type="file" accept=".json,application/json,text/plain" onChange={lireFichier} style={{ display: "none" }} />
            </label>
          </Bloc>
        </>
      )}
    </div>
  );
}
