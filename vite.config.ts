import { copyFileSync, mkdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";

function copyManifestPlugin(): Plugin {
  return {
    name: "deentab-copy-manifest",
    closeBundle() {
      const sourcePath = resolve(import.meta.dirname, "manifest.json");
      const outDir = resolve(import.meta.dirname, "dist");
      const targetPath = resolve(outDir, "manifest.json");
      // Validate JSON before copying so malformed manifest fails the build immediately.
      JSON.parse(readFileSync(sourcePath, "utf-8"));
      mkdirSync(outDir, { recursive: true });
      copyFileSync(sourcePath, targetPath);
    },
  };
}

export default defineConfig({
  base: "./",
  plugins: [react(), tailwindcss(), copyManifestPlugin()],
  resolve: {
    alias: {
      "@": resolve(import.meta.dirname, "src"),
    },
  },
  build: {
    outDir: "dist",
    emptyOutDir: true,
    sourcemap: false,
    rollupOptions: {
      input: {
        newtab: resolve(import.meta.dirname, "newtab.html"),
      },
    },
  },
});
