import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_');
  const connect = new Set(["'self'", "https://identitytoolkit.googleapis.com", "https://securetoken.googleapis.com"]);
  const images = new Set(["'self'", "blob:", "data:"]);
  function addHttpsOrigin(value: string | undefined, targets: Set<string>) {
    if (!value || value.startsWith('/')) return;
    const url = new URL(value);
    if (url.protocol !== 'https:') return;
    targets.add(url.origin);
  }
  addHttpsOrigin(env.VITE_API_BASE_URL, connect);
  addHttpsOrigin(env.VITE_SENTRY_DSN, connect);
  if (env.VITE_FIREBASE_AUTH_DOMAIN && /^[a-z0-9.-]+$/i.test(env.VITE_FIREBASE_AUTH_DOMAIN)) {
    connect.add('https://' + env.VITE_FIREBASE_AUTH_DOMAIN);
  }
  if (env.VITE_PUSHER_CLUSTER && /^[a-z0-9-]+$/.test(env.VITE_PUSHER_CLUSTER)) {
    connect.add('wss://ws-' + env.VITE_PUSHER_CLUSTER + '.pusher.com');
    connect.add('https://sockjs-' + env.VITE_PUSHER_CLUSTER + '.pusher.com');
  }
  for (const origin of (env.VITE_R2_MEDIA_ORIGINS ?? '').split(',').map(value => value.trim()).filter(Boolean)) {
    addHttpsOrigin(origin, connect);
    addHttpsOrigin(origin, images);
  }
  const headers = [
    '/*',
    '  X-Content-Type-Options: nosniff',
    '  X-Frame-Options: DENY',
    '  Referrer-Policy: no-referrer',
    '  Permissions-Policy: camera=(), microphone=(), geolocation=()',
    '  Strict-Transport-Security: max-age=31536000; includeSubDomains',
    "  Content-Security-Policy-Report-Only: default-src 'self'; script-src 'self'; style-src 'self'; img-src " + [...images].join(' ') + "; media-src " + [...images].join(' ') + "; connect-src " + [...connect].join(' ') + "; object-src 'none'; base-uri 'self'; frame-ancestors 'none'; form-action 'self'",
    '/release.json',
    '  Cache-Control: no-store',
  ].join('\n') + '\n';

  return {
    plugins: [react(), {
      name: 's3t-deployment-metadata',
      apply: 'build',
      generateBundle() {
        this.emitFile({ type: 'asset', fileName: '_headers', source: headers });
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
