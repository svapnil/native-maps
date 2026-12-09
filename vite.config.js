import { defineConfig } from 'vite';
import places from './vite-plugin-places.js';

export default defineConfig({
  plugins: [places()],
  // maplibre-gl v6 loads its worker relative to its own module URL;
  // Vite's dep pre-bundling moves the module and breaks that.
  optimizeDeps: { exclude: ['maplibre-gl'] },
  // sources/ holds ~2 GB of raw maps/docs for generating data; never bundled,
  // and not worth watching.
  server: { watch: { ignored: ['**/sources/**'] } },
});
