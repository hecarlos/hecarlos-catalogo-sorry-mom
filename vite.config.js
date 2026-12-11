import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Base relativa (./) para funcionar tanto no Firebase Hosting quanto no
// GitHub Pages, sem depender do nome do repositório na URL.
export default defineConfig({
  plugins: [react()],
  base: "./",
});
