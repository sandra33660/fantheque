import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  // Chemins relatifs : marche sur GitHub Pages (/fantheque/) et plus tard dans Capacitor.
  base: "./",
});
