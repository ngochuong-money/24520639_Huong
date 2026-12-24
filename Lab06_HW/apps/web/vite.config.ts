import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_');

  return {
    plugins: [react(), {
      name: 's3t-deployment-metadata',
      apply: 'build',
      generateBundle() {
        const release = env.VITE_SENTRY_RELEASE;
        if (release && /^[a-f0-9]{40}$/.test(release)) {
          this.emitFile({type:'asset',fileName:'release.json',source:JSON.stringify({release})});
        }
      },
    }],
    build: { sourcemap: process.env.SENTRY_UPLOAD_SOURCEMAPS === 'true' ? 'hidden' : false },
    server: {
      host: '127.0.0.1',
      port: 5173,
      strictPort: true,
      proxy: { '/api': { target: process.env.S3T_API_PROXY_TARGET || 'http://127.0.0.1:3000', changeOrigin: true } },
    },
    preview: { host: '127.0.0.1', port: 4173, strictPort: true },
  };
});
