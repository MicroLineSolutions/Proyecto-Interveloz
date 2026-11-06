import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

/*
 * The dependency list for this stage does not include @types/node, so declare
 * the minimal Node surface this config file uses. Keep in sync if more Node
 * APIs are needed here (at which point @types/node should be added instead).
 */
declare const process: {
  env: Record<string, string | undefined>;
};

/*
 * API origin for the dev-server proxy. Inside Docker Compose the backend is
 * reachable as http://backend:8080, injected via the BACKEND_ORIGIN variable;
 * outside Docker the default is the local backend port.
 */
const backendOrigin = process.env.BACKEND_ORIGIN ?? 'http://localhost:8080';

/*
 * HMR configuration for Docker. When running in Docker with port mapping
 * (host:5174 -> container:5173), the HMR WebSocket needs to know the public
 * host/port to connect correctly from the browser.
 * 
 * Set HMR_ENABLED=false to disable HMR if WebSocket issues persist.
 */
const hmrEnabled = process.env.HMR_ENABLED !== 'false';
const hmrHost = process.env.HMR_HOST ?? 'localhost';
const hmrPort = process.env.HMR_PORT ?? '5174';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    host: true,
    port: 5173,
    hmr: hmrEnabled
      ? {
          host: hmrHost,
          port: parseInt(hmrPort, 10),
          protocol: 'ws',
          clientPort: parseInt(hmrPort, 10),
        }
      : false,
    proxy: {
      '/api': {
        target: backendOrigin,
        changeOrigin: true,
      },
    },
  },
});
