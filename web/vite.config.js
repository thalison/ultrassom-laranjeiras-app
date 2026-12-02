import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { viteSingleFile } from "vite-plugin-singlefile";

// VERSÃO DO APP
//
// O build gera UM ÚNICO index.html com todo o JavaScript, CSS e a logo
// embutidos. O app Android abre esse arquivo direto do celular,
// sem internet e sem servidor.
export default defineConfig({
  plugins: [react(), viteSingleFile()],
  base: "./",
});
