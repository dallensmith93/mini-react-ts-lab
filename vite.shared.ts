import { defineConfig } from "vite";

export const sharedViteConfig = defineConfig({
  server: {
    port: 5173,
    open: false
  }
});
