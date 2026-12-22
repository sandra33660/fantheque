import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { transform } from "esbuild";
import { readFile } from "node:fs/promises";

/* « import code from './x.js?bookmarklet' » : le fichier minifié, en texte,
   pour fabriquer le marque-page de l'outil navigateur. */
const minifier = async (fichier) =>
  (await transform(await readFile(fichier, "utf8"), { minify: true, target: "es2020", charset: "ascii" })).code.trim();

const bookmarklet = () => ({
  name: "bookmarklet",
  // l'outil complet est aussi publié à côté de l'appli : recolte.js
  async generateBundle(_,bundle) {
    this.emitFile({ type: "asset", fileName: "recolte.js", source: await minifier("src/recolte/recolte.js") });
    this.emitFile({type:"asset",fileName:"precache.json",source:JSON.stringify(Object.keys(bundle).filter(p=>p.startsWith("assets/")))});
  },
  async load(id) {
    if (!id.endsWith("?bookmarklet")) return null;
    const source = await readFile(id.replace(/\?bookmarklet$/, ""), "utf8");
    const { code } = await transform(source, { minify: true, target: "es2020", charset: "utf8" });
    return `export default ${JSON.stringify(code.trim())};`;
  },
});

export default defineConfig({
  plugins: [bookmarklet(), react()],
  // Chemins relatifs : marche sur GitHub Pages (/fantheque/) et plus tard dans Capacitor.
  base: "./",
});
