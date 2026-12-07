import { fileURLToPath } from "node:url";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import react from "@vitejs/plugin-react";
import { nitro } from "nitro/vite";
import { defineConfig } from "vite";

const src = fileURLToPath(new URL("./src", import.meta.url));

export default defineConfig({
  resolve: {
    alias: [
      // Le SDK Base44 est remplacé par une couche Supabase qui garde la même API.
      { find: /^@base44\/sdk$/, replacement: `${src}/shim/base44-sdk.js` },
      { find: /^base44:runtime$/, replacement: `${src}/shim/base44-runtime.js` },
      { find: /^@\//, replacement: `${src}/` },
    ],
  },
  server: { port: 3000 },
  plugins: [tanstackStart({ srcDirectory: "src" }), nitro(), react()],
});
