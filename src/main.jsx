import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App.jsx";

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

// Installation sur téléphone + ouverture hors ligne (uniquement sur la version en ligne).
if ("serviceWorker" in navigator && import.meta.env.PROD) {
  navigator.serviceWorker.register("./sw.js", { updateViaCache: "none" }).then((reg) => reg.update()).catch(() => {});
  // Nouvelle version installée : recharger une fois pour l'utiliser tout de suite
  // (sauf pendant un import reçu dans l'adresse, déjà mis de côté par l'appli)
  const avaitUnControleur = !!navigator.serviceWorker.controller;
  let recharge = false;
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (avaitUnControleur && !recharge) {
      recharge = true;
      window.location.reload();
    }
  });
}
