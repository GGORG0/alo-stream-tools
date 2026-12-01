import react from "@vitejs/plugin-react";
import { resolve } from "node:path";
import { defineConfig } from "vite";

export default defineConfig({
  devtools: {
    apply: "serve",
  },
  plugins: [react({ compiler: true })],
  input: {
    controller: resolve(import.meta.dirname, "index.html"),
    overlay: resolve(import.meta.dirname, "overlay.html"),
  },
  css: {
    modules: {
      localsConvention: "camelCaseOnly",
    },
  },
});
