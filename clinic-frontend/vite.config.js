import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Dev server on 5173 (allowed by the backend CORS policy).
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
  },
});
