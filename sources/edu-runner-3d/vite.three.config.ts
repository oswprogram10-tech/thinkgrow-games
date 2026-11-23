import { defineConfig, type Plugin } from 'vite';

const BANNER = '/* three.js r186 (subset for the edu-runner-3d student screen), MIT License, Copyright 2010-2025 Three.js Authors, see LICENSE */\n';
/** The license line on top of the finished file (after minifying, which drops comments). */
const banner: Plugin = { name: 'license-banner', generateBundle(_, bundle) { for (const f of Object.values(bundle)) if (f.type === 'chunk') f.code = BANNER + f.code; } };
import { fileURLToPath } from 'node:url';

// `npm run build:three`: the subset of three.js the student screen imports (three-lite/entry.js) as one
// ES module, public/vendor/three/three.lite.js (committed, like the teacher build).
export default defineConfig({
  publicDir: false,
  plugins: [banner],
  build: {
    outDir: fileURLToPath(new URL('../../server-games/tg-edu-runner-3d/public/vendor/three', import.meta.url)),
    emptyOutDir: false,
    copyPublicDir: false,
    lib: { entry: fileURLToPath(new URL('./three-lite/entry.js', import.meta.url)), formats: ['es'], fileName: () => 'three.lite.js' },
    minify: true,
    rolldownOptions: { output: { minify: true } }, // a library build keeps white space otherwise
  },
});
