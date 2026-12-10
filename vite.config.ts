import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Relative asset paths plus hash routing let the build work under any GitHub Pages path.
export default defineConfig({
  base: './',
  plugins: [react()],
  build: { sourcemap: false },
});
