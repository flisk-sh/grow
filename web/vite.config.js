import {defineConfig} from 'vite';
import react from '@vitejs/plugin-react';

// One JS file and one CSS file, fonts inlined. scripts/embed-web.mjs turns them into src/vendor/next-app.generated.js, which the Worker serves at /_app/.
export default defineConfig({
  plugins: [react()],
  // The theme's fonts.css (Figtree) is replaced by an empty file: Flisk Sans is the typeface (see src/app.css).
  resolve: {alias: [{find: /^@astryxdesign\/theme-neutral\/fonts\.css$/, replacement: new URL('./src/no-fonts.css', import.meta.url).pathname},
    {find: /^recharts$/, replacement: new URL('./src/no-charts.js', import.meta.url).pathname}]},
  build: {
    outDir: 'dist',
    assetsInlineLimit: 100000000,
    cssCodeSplit: false,
    chunkSizeWarningLimit: 4000,
    rollupOptions: {output: {entryFileNames: 'app.js', assetFileNames: 'app[extname]', codeSplitting: false}},
  },
});
