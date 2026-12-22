import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import basicSsl from '@vitejs/plugin-basic-ssl';

// HTTPS=true npm run dev  → https (нужен для камеры и GPS на телефоне по локальной сети)
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const target = env.VITE_PROXY_TARGET || 'http://localhost:4000';
  const proxy = { '/api': { target, changeOrigin: true } };
  return {
    plugins: [react(), ...(process.env.HTTPS ? [basicSsl()] : [])],
    server: { port: 5173, proxy },
    preview: { port: 4173, proxy },
    build: { chunkSizeWarningLimit: 1500 },
  };
});
