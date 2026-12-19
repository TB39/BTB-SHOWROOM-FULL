import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig(({ command }) => ({
  plugins: [react()],
  // Local development opens at http://localhost:5173/. Production keeps GitHub Pages path.
  base: command === "serve" ? "/" : "/SHOPBTB/",
}));
