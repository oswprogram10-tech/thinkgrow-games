import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { fileURLToPath } from 'node:url';

// client/ is the root; the build goes straight into the game's public/teacher (committed).
// The student screen (play.html, js/) is plain files in the game folder and is not built here.
export default defineConfig({
  root: 'client',
  base: './',
  publicDir: false,
  plugins: [react(), tailwindcss()],
  build: {
    outDir: fileURLToPath(new URL('../../server-games/tg-edu-runner-3d/public/teacher', import.meta.url)),
    emptyOutDir: true,
  },
});
