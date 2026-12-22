import React, { useState } from "react";
import { C, serif, sans } from "../lib/theme";
import { Entete, Etiquette, Trait } from "../components/ui";

const sansAccent = (t = "") => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

export default function Bibliotheque({ fics, ouvrirFic, ouvrirImport }) {
  const [onglet, setOnglet] = useState("encours");
  const [recherche, setRecherche] = useState("");
  const [limite, setLimite] = useState(40);
  const [suivi,setSuivi]=useState(false);
  const onglets = [
    { id: "encours", label: "En cours" },
    { id: "alire", label: "À lire" },
    { id: "finies", label: "Terminées" },
  ];
  const mots = sansAccent(recherche).split(/\s+/).filter(Boolean);
  const correspond = (f) => {
    if (!mots.length) return true;
    const t = sansAccent([f.titre, f.auteur, f.ship, f.fandom, (f.tags || []).join(" ")].join(" "));
    return mots.every((m) => t.includes(m));
  };
  const filtrees = fics.filter((f) => (suivi?f.suivi:f.liste===onglet) && correspond(f));
  const visibles = filtrees.slice(0, limite);
  const compte = (id) => fics.filter((f) => f.liste === id).length;

  return (
    <div style={{ padding: "0 24px" }}>
      <Entete titre="Bibliothèque" />
      <div style={{ display: "flex", justifyContent: "center", gap: 26, padding: "14px 0 10px" }}>
        {onglets.map((o) => {
          const actif = onglet === o.id;
          return (
            <button
              key={o.id}
              onClick={() => {
                setOnglet(o.id);
                setLimite(40);
              }}
              style={{
                background: "none",
                border: "none",
                cursor: "pointer",
                fontFamily: sans,
                fontSize: 11,
                fontWeight: actif ? 500 : 300,
                letterSpacing: 2,
                textTransform: "uppercase",
                color: actif ? C.charbon : C.taupe,
                borderBottom: actif ? `1px solid ${C.nude}` : "1px solid transparent",
                paddingBottom: 5,
              }}
            >
              {o.label}
              {fics.length > 20 && <span style={{ color: C.nude, fontWeight: 300 }}> {compte(o.id)}</span>}
            </button>
          );
        })}
      </div>

      <label style={{fontFamily:sans,fontSize:12,display:"block",margin:"10px 0"}}><input type="checkbox" checked={suivi} onChange={e=>{setSuivi(e.target.checked);setLimite(40);}}/> Fics à surveiller (toutes listes)</label>
      {fics.length > 0 && (
        <input
          type="search"
          value={recherche}
          onChange={(e) => {
            setRecherche(e.target.value);
            setLimite(40);
          }}
          placeholder="Titre, autrice, couple, tag…"
          style={{
            width: "100%",
            background: "transparent",
            border: "none",
            borderBottom: `1px solid ${C.filet}`,
            outline: "none",
            fontFamily: serif,
            fontSize: 16,
            fontStyle: "italic",
            color: C.charbon,
            padding: "8px 0",
            margin: "4px 0 10px",
          }}
        />
      )}

      <div style={{ display: "flex", flexDirection: "column", gap: 12, paddingTop: 6 }}>
        {visibles.map((f) => (
          <div
            key={f.id}
            onClick={() => ouvrirFic(f)}
            style={{
              background: "#FFFFFF",
              border: `1px solid ${C.filet}`,
              borderRadius: 16,
              padding: "17px 18px",
              cursor: "pointer",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 10 }}>
              <div style={{ fontFamily: serif, fontSize: 21, fontWeight: 500, color: C.charbon, lineHeight: 1.15 }}>
                {f.titre}
              </div>
              <Etiquette>{f.plateforme}</Etiquette>
            </div>
            <div style={{ fontFamily: sans, fontSize: 11, fontWeight: 300, color: C.taupe, marginTop: 4, letterSpacing: 0.5 }}>
              {[f.auteur, f.ship].filter(Boolean).join(" — ")}
            </div>
            <div style={{ marginTop: 14 }}>
              <Trait lus={f.lus} total={f.total} />
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  fontFamily: sans,
                  fontSize: 10,
                  fontWeight: 300,
                  letterSpacing: 1,
                  color: C.taupe,
                  marginTop: 6,
                }}
              >
                <span>
                  {f.lus >= f.total
                    ? "Terminée"
                    : f.lus === 0
                    ? "À découvrir"
                    : `Chapitre ${f.lus} sur ${f.total}`}
                </span>
                <span style={{ color: C.nude }}>
                  {f.total ? Math.round((f.lus / f.total) * 100) : 0} %
                </span>
              </div>
            </div>
          </div>
        ))}
        {filtrees.length > limite && (
          <button
            onClick={() => setLimite(limite + 80)}
            style={{
              background: "none",
              border: `1px solid ${C.filet}`,
              borderRadius: 999,
              padding: "11px 0",
              fontFamily: sans,
              fontSize: 10.5,
              letterSpacing: 2,
              textTransform: "uppercase",
              color: C.taupe,
              cursor: "pointer",
            }}
          >
            Voir plus · {filtrees.length - limite} restantes
          </button>
        )}
        {fics.length === 0 && ouvrirImport && (
          <button
            onClick={ouvrirImport}
            style={{
              background: C.nudePale,
              border: `1px solid ${C.nude}`,
              borderRadius: 999,
              padding: "12px 0",
              fontFamily: sans,
              fontSize: 11,
              letterSpacing: 2,
              textTransform: "uppercase",
              color: C.nude,
              cursor: "pointer",
            }}
          >
            Importer mes fics Wattpad & FanFiction
          </button>
        )}
        {visibles.length === 0 && (
          <div
            style={{
              textAlign: "center",
              fontFamily: serif,
              fontStyle: "italic",
              fontSize: 16,
              color: C.taupe,
              padding: 36,
            }}
          >
            Rien ici pour l'instant.
          </div>
        )}
      </div>
    </div>
  );
}
