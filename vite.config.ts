import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

// base: "./" keeps every asset path relative, so the same build works on
// GitHub Pages project sites, custom domains, or any static sub-directory.
export default defineConfig({
  plugins: [react()],
  base: "./",
  server: { host: "0.0.0.0", port: 5173 },
  preview: { host: "127.0.0.1", port: 4173 },
  build: { target: "es2022", sourcemap: false },
  test: {
    include: ["src/**/*.test.ts"],
    environment: "node",
  },
});
