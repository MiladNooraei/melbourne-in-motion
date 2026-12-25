import { defineConfig } from "vite";
export default defineConfig({
  base: "/melbourne-in-motion/",
  build: { target: "es2022", chunkSizeWarningLimit: 2100 },
  server: { port: 5173 },
  preview: { port: 4173 },
});
