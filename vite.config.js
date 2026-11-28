import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// Relative base './' ensures static builds work identically on GitHub Pages
// project subpaths (e.g. /Learn-chinese/), custom domains, and local dev.
export default defineConfig({
  base: './',
  plugins: [react()],
});
