import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  // Relative URLs let the static build work at a domain root or in a subfolder.
  base: './',
  plugins: [react(), tailwindcss()],
  build: { target: 'es2022' },
});
