import { defineConfig, loadEnv } from 'vite';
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
 * Vite config with dynamic proxy based on environment.
 * In Docker Compose, BACKEND_ORIGIN is set to http://backend:8080.
 * For local development, defaults to http://localhost:8080.
 */
export default defineConfig(({ mode }) => {
  // Load env vars so they're available in config
  const env = loadEnv(mode, '.', '');
  const backendOrigin = env.BACKEND_ORIGIN || 'http://localhost:8080';

  /*
   * HMR configuration for Docker. When running in Docker with port mapping
   * (host:5174 -> container:5173), the HMR WebSocket needs to know the public
   * host/port to connect correctly from the browser.
   * 
   * Set HMR_ENABLED=false to disable HMR if WebSocket issues persist.
   */
  const hmrEnabled = env.HMR_ENABLED !== 'false';
  const hmrHost = env.HMR_HOST || 'localhost';
  const hmrPort = env.HMR_PORT || '5174';

  return {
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
  };
});
