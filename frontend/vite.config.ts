import { defineConfig } from "vite";

export default defineConfig({
  base: "/",
  build: {
    outDir: "dist",
    emptyOutDir: true,
  },
  server: {
    proxy: {
      "/api": "http://localhost:8000",
      "/sounds": "http://localhost:8000",
      "/icons": "http://localhost:8000",
    },
  },
});
