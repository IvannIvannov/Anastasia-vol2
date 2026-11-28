import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],

  server: {
    proxy: {
      "/api/reels": {
        target: "https://anastasia-portfolio.vercel.app",
        changeOrigin: true,
        secure: true,
      },
    },
  },
});
