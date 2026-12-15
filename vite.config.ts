import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// https://vite.dev/config/
export default defineConfig({
  base: './',
  build: { target: ['chrome90', 'edge90', 'firefox90', 'safari15', 'ios15'] },
  plugins: [react()],
});
