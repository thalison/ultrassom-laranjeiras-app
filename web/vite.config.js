import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { viteSingleFile } from "vite-plugin-singlefile";

// index.html único (JS, CSS e imagens embutidos) para o WebView
export default defineConfig({
  plugins: [react(), viteSingleFile()],
  base: "./",
});
