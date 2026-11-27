import { defineConfig, loadEnv } from 'vite';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  if (!env.WEBSSO_WORKER_URL || !env.API_PROXY_SECRET) return {};

  const proxy = {
    '/api/v1': {
      target: env.WEBSSO_WORKER_URL,
      changeOrigin: true,
      configure(server) {
        server.on('proxyReq', (upstream, request) => {
          upstream.setHeader('x-websso-proxy', env.API_PROXY_SECRET);
          upstream.setHeader('x-websso-client', request.socket.remoteAddress ?? 'unknown');
        });
      },
    },
  };
  return { server: { proxy }, preview: { proxy } };
});
