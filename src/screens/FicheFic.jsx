import React, { useState } from "react";
import {
  majFic,
  lireChapitre,
  ajouterMoment,
  supprimerMoment,
  supprimerFic,
} from "../lib/api";
import { C, serif, sans } from "../lib/theme";
import { Etiquette, Tag, Etoiles, Trait } from "../components/ui";

export default function FicheFic({ fic, moments, retour, onMaj }) {
  const [notePerso, setNotePerso] = useState(fic.note_perso ?? "");
  const [souvenir, setSouvenir] = useState("");
  const [occupe, setOccupe] = useState(false);
  const [resumeOuvert, setResumeOuvert] = useState(false);
  const [erreur,setErreur]=useState("");
  const pct = fic.total ? Math.round((fic.lus / fic.total) * 100) : 0;

  const plusUnChapitre = async () => {
    if (occupe || fic.lus >= fic.total) return;
    setOccupe(true);
    try {
      setErreur('');
      await lireChapitre(fic.id);
      await onMaj();
    } catch(e) {setErreur(e.message || 'Impossible de noter ce chapitre.');
    } finally {
      setOccupe(false);
    }
  };

  const changerListe = async (liste) => {
    if (liste === fic.liste) return;
    const champs = { liste };
    if (liste === "finies") champs.lus = fic.total;
    if (liste === "alire") champs.lus = 0;
    await majFic(fic.id, champs);
    await onMaj();
  };

  const changerTotal = async () => {
    const r = window.prompt("Nombre total de chapitres ?", String(fic.total));
    const total = parseInt(r, 10);
    if (!total || total < 1 || total === fic.total) return;
    const champs = { total, lus: Math.min(fic.lus, total) };
    if (fic.liste === "finies" && total > fic.lus) champs.liste = "encours";
    else if (fic.lus >= total) champs.liste = "finies";
    await majFic(fic.id, champs);
    await onMaj();
  };

  const changerNote = async (n) => {
    await majFic(fic.id, { note: n });
    await onMaj();
  };

  const sauverNotePerso = async () => {
    if (notePerso === (fic.note_perso ?? "")) return;
    await majFic(fic.id, { note_perso: notePerso });
    await onMaj();
  };

  const capturerSouvenir = async () => {
    const extrait = souvenir.trim();
    if (!extrait) return;
    try {
      setErreur("");
      await ajouterMoment(fic.id, extrait);
      setSouvenir("");
      await onMaj();
    } catch(e) {setErreur(e.message || "Impossible d'enregistrer le souvenir.");}
  };

  const supprimer = async () => {
    if (!window.confirm(`Supprimer « ${fic.titre} » de ta bibliothèque ?`)) return;
    await supprimerFic(fic.id);
    retour();
    await onMaj();
  };

  return (
    <div style={{ padding: "0 24px" }}>
      {erreur && <p role="alert">{erreur}</p>}
      <button
        onClick={retour}
        style={{
          background: "none",
          border: "none",
          color: C.taupe,
          fontFamily: sans,
          fontSize: 10.5,
          letterSpacing: 2,
          textTransform: "uppercase",
          cursor: "pointer",
          padding: "22px 0 0",
        }}
      >
        ← Retour
      </button>

      <div style={{ textAlign: "center", padding: "10px 0 0" }}>
        <Etiquette>
          {[fic.plateforme, fic.statut].filter(Boolean).join(" · ")}
        </Etiquette>
        <h1
          style={{
            fontFamily: serif,
            fontSize: 28,
            fontWeight: 500,
            fontStyle: "italic",
            margin: "8px 0 4px",
            color: C.charbon,
            lineHeight: 1.1,
          }}
        >
          {fic.titre}
        </h1>
        <div style={{ fontFamily: sans, fontSize: 11.5, fontWeight: 300, color: C.taupe, letterSpacing: 0.5 }}>
          {fic.auteur ? `par ${fic.auteur}` : ""}
        </div>
        <div style={{ display: "flex", gap: 6, marginTop: 14, flexWrap: "wrap", justifyContent: "center" }}>
          {fic.ship && <Tag accent>{fic.ship}</Tag>}
          {(fic.tags ?? []).map((t) => (
            <Tag key={t}>{t}</Tag>
          ))}
        </div>
      </div>

      {/* Progression */}
      <div style={{ marginTop: 30 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
          <Etiquette>Progression</Etiquette>
          <span style={{ fontFamily: serif, fontSize: 22, fontStyle: "italic", color: C.nude }}>{pct} %</span>
        </div>
        <div style={{ marginTop: 10 }}>
          <Trait lus={fic.lus} total={fic.total} />
        </div>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginTop: 18,
          }}
        >
          <span style={{ fontFamily: serif, fontSize: 19, color: C.charbon }}>
            Chapitre {fic.lus}{" "}
            <span onClick={changerTotal} title="Modifier le nombre de chapitres" style={{ color: C.taupe, fontSize: 15, cursor: "pointer", borderBottom: `1px dotted ${C.taupe}` }}>
              sur {fic.total}
            </span>
          </span>
          <button
            onClick={plusUnChapitre}
            disabled={occupe || fic.lus >= fic.total}
            style={{
              background: "transparent",
              border: `1px solid ${C.nude}`,
              borderRadius: 999,
              padding: "9px 20px",
              fontFamily: sans,
              fontSize: 10.5,
              letterSpacing: 2,
              textTransform: "uppercase",
              color: C.nude,
              cursor: "pointer",
              opacity: fic.lus >= fic.total ? 0.4 : 1,
            }}
          >
            {fic.lus >= fic.total ? "Terminée ✓" : "+ 1 chapitre"}
          </button>
        </div>
      </div>

      <div style={{ height: 1, background: C.filet, margin: "26px 0" }} />

      {/* Liste : À lire / En cours / Terminée */}
      <div style={{ display: "flex", gap: 8, margin: "-8px 0 26px" }}>
        {[
          ["alire", "À lire"],
          ["encours", "En cours"],
          ["finies", "Terminée"],
        ].map(([id, label]) => {
          const actif = fic.liste === id;
          return (
            <button
              key={id}
              onClick={() => changerListe(id)}
              style={{
                flex: 1,
                padding: "9px 0",
                borderRadius: 999,
                fontFamily: sans,
                fontSize: 10,
                letterSpacing: 1.5,
                textTransform: "uppercase",
                fontWeight: actif ? 500 : 300,
                color: actif ? "#fff" : C.taupe,
                background: actif ? C.nude : "transparent",
                border: `1px solid ${actif ? C.nude : C.filet}`,
                cursor: "pointer",
              }}
            >
              {label}
            </button>
          );
        })}
      </div>

      {/* Résumé et liens (fics importées) */}
      {(fic.resume || (fic.sources || []).length > 1) && (
        <>
          {fic.resume && (
            <>
              <Etiquette>Résumé{fic.mots ? ` · ${fic.mots.toLocaleString("fr-FR")} mots` : ""}</Etiquette>
              <div
                onClick={() => setResumeOuvert(!resumeOuvert)}
                style={{
                  fontFamily: serif,
                  fontSize: 15.5,
                  fontStyle: "italic",
                  color: C.charbon,
                  lineHeight: 1.5,
                  marginTop: 8,
                  whiteSpace: "pre-line",
                  cursor: "pointer",
                  ...(resumeOuvert ? {} : { display: "-webkit-box", WebkitLineClamp: 4, WebkitBoxOrient: "vertical", overflow: "hidden" }),
                }}
              >
                {fic.resume}
              </div>
            </>
          )}
          {(fic.sources || []).length > 1 && (
            <div style={{ display: "flex", gap: 14, marginTop: 12, flexWrap: "wrap" }}>
              {fic.sources.map((s) => {
                const [site, id] = s.split(":");
                const url =
                  site === "ffn" ? `https://www.fanfiction.net/s/${id}/1/` : site === "wp" ? `https://www.wattpad.com/story/${id}` : null;
                return url ? (
                  <a key={s} href={url} target="_blank" rel="noreferrer" style={{ fontFamily: sans, fontSize: 10.5, letterSpacing: 1.5, textTransform: "uppercase", color: C.nude }}>
                    Sur {site === "ffn" ? "FanFiction" : "Wattpad"} ↗
                  </a>
                ) : null;
              })}
            </div>
          )}
          <div style={{ height: 1, background: C.filet, margin: "26px 0" }} />
        </>
      )}

      {/* Note + lien */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div>
          <Etiquette>Ma note</Etiquette>
          <div style={{ marginTop: 5 }}>
            <Etoiles n={fic.note} taille={16} onChange={changerNote} />
          </div>
        </div>
        {fic.lien && (
          <a
            href={fic.lien.startsWith("http") ? fic.lien : `https://${fic.lien}`}
            target="_blank"
            rel="noreferrer"
            style={{
              fontFamily: sans,
              fontSize: 10.5,
              letterSpacing: 2,
              textTransform: "uppercase",
              color: C.charbon,
              borderBottom: `1px solid ${C.charbon}`,
              paddingBottom: 2,
              cursor: "pointer",
              textDecoration: "none",
            }}
          >
            Reprendre la lecture
          </a>
        )}
      </div>

      <div style={{ height: 1, background: C.filet, margin: "26px 0 22px" }} />

      {/* Notes privées */}
      <Etiquette>Mes notes privées</Etiquette>
      <textarea
        value={notePerso}
        onChange={(e) => setNotePerso(e.target.value)}
        onBlur={sauverNotePerso}
        placeholder="capture une impression, une émotion…"
        rows={3}
        style={{
          width: "100%",
          background: "transparent",
          border: "none",
          borderBottom: `1px solid ${C.filet}`,
          outline: "none",
          resize: "vertical",
          fontFamily: serif,
          fontSize: 17,
          fontStyle: "italic",
          lineHeight: 1.55,
          color: C.charbon,
          marginTop: 8,
          padding: "4px 0 10px",
        }}
      />

      <div style={{ height: 1, background: C.filet, margin: "22px 0" }} />

      {/* Souvenirs 📍 — alimentent l'écran Retrouve-fic */}
      <button style={{display:"block",margin:"12px 0"}} type="button" onClick={async()=>{
        const titre=window.prompt("Titre de la fic",fic.titre);
        if(titre===null || !titre.trim())return;
        const auteur=window.prompt("Auteur·ice de la fic",fic.auteur);
        if(auteur===null)return;
        try{await majFic(fic.id,{titre:titre.trim(),auteur:auteur.trim()});await onMaj();}
        catch(e){setErreur(e.message);}
      }}>Modifier titre / auteur</button>
      <label style={{display:"block",margin:"18px 0",fontFamily:sans}}>
        <input type="checkbox" checked={!!fic.suivi} onChange={async e=>{
          setErreur("");
          try{ await majFic(fic.id,{suivi:e.target.checked}); await onMaj(); }
          catch(err){setErreur(err.message);}
        }} /> Suivre les nouveaux chapitres
      </label>
      {fic.suivi && <p style={{fontFamily:sans,fontSize:12,color:C.taupe}}>Vérifie le lien de la fic puis ajuste son total si de nouveaux chapitres sont publiés. Cette liste n'effectue pas de vérification automatique pour le moment.</p>}
      <Etiquette>Mes souvenirs de lecture</Etiquette>
      <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
        <input
          value={souvenir}
          onChange={(e) => setSouvenir(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && capturerSouvenir()}
          placeholder="une scène à ne pas oublier…"
          style={{
            flex: 1,
            background: "#FFFFFF",
            border: `1px solid ${C.filet}`,
            borderRadius: 12,
            outline: "none",
            fontFamily: serif,
            fontSize: 15,
            fontStyle: "italic",
            color: C.charbon,
            padding: "10px 14px",
          }}
        />
        <button
          onClick={capturerSouvenir}
          style={{
            border: `1px solid ${C.nude}`,
            background: C.nudePale,
            borderRadius: 12,
            padding: "0 14px",
            fontSize: 15,
            cursor: "pointer",
          }}
        >
          📍
        </button>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 10, margin: "14px 0 24px" }}>
        {moments.map((m) => (
          <div
            key={m.id}
            style={{
              display: "flex",
              alignItems: "baseline",
              gap: 8,
              fontFamily: serif,
              fontSize: 14.5,
              fontStyle: "italic",
              color: C.charbon,
              lineHeight: 1.5,
              paddingLeft: 12,
              borderLeft: `2px solid ${C.nudePale}`,
            }}
          >
            <span style={{ flex: 1 }}>📍 {m.extrait}</span>
            <button
              onClick={async () => {
                await supprimerMoment(m.id);
                await onMaj();
              }}
              title="Supprimer ce souvenir"
              style={{ background: "none", border: "none", color: C.taupe, cursor: "pointer", fontSize: 12 }}
            >
              ✕
            </button>
          </div>
        ))}
        {moments.length === 0 && (
          <span style={{ fontFamily: serif, fontSize: 14, fontStyle: "italic", color: C.taupe }}>
            Aucun souvenir capturé — ils te serviront à retrouver cette fic plus tard.
          </span>
        )}
      </div>

      <button
        onClick={supprimer}
        style={{
          background: "none",
          border: "none",
          cursor: "pointer",
          fontFamily: sans,
          fontSize: 10,
          letterSpacing: 2,
          textTransform: "uppercase",
          color: C.taupe,
          padding: "0 0 28px",
        }}
      >
        Supprimer cette fic
      </button>
    </div>
  );
}
