import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig, type Connect, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

const rootDir = resolve(fileURLToPath(new URL('.', import.meta.url)));

const APP_SHELL_PREFIXES = ['/app', '/today', '/plan', '/zones', '/progress'];

function rewriteWattFlowPath(rawUrl: string | undefined): string | null {
  if (!rawUrl) return null;
  const [rawPath, rawQuery] = rawUrl.split('?');
  const suffix = rawQuery ? `?${rawQuery}` : '';
  const cleanPath = rawPath.replace(/\/+$/, '') || '/';

  if (cleanPath === '/privacy') return `/privacy.html${suffix}`;
  if (cleanPath === '/terms') return `/terms.html${suffix}`;
  if (cleanPath === '/home') return `/index.html${suffix}`;

  const matchesApp = APP_SHELL_PREFIXES.some(
    (prefix) => cleanPath === prefix || cleanPath.startsWith(`${prefix}/`),
  );
  if (matchesApp) return `/app.html${suffix}`;

  return null;
}

function attachRouteMiddleware(middlewares: Connect.Server): void {
  middlewares.use((req, _res, next) => {
    const rewritten = rewriteWattFlowPath(req.url);
    if (rewritten) {
      req.url = rewritten;
    }
    next();
  });
}

function wattflowMpaRoutes(): Plugin {
  return {
    name: 'wattflow-mpa-routes',
    configureServer(server) {
      attachRouteMiddleware(server.middlewares);
    },
    configurePreviewServer(server) {
      attachRouteMiddleware(server.middlewares);
    },
  };
}

export default defineConfig({
  plugins: [
    wattflowMpaRoutes(),
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: [
        'favicon.ico',
        'favicon-32x32.png',
        'favicon-48x48.png',
        'favicon-96x96.png',
        'apple-touch-icon.png',
      ],
      manifest: {
        name: 'WattFlow',
        short_name: 'WattFlow',
        description: '16-Week Indoor + Outdoor Cycling Plan & Weight Loss Tracker',
        theme_color: '#0C0D0F',
        background_color: '#0C0D0F',
        display: 'standalone',
        orientation: 'portrait',
        start_url: '/today',
        scope: '/',
        icons: [
          {
            src: 'pwa-192x192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: 'pwa-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: 'pwa-maskable-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,svg}'],
        globIgnores: ['email/**', 'privacy.html', 'terms.html'],
        navigateFallback: '/app.html',
        navigateFallbackDenylist: [
          /^\/api\//,
          /^\/email\//,
          /^\/privacy/,
          /^\/terms/,
          /^\/home/,
          /^\/$/,
        ],
      },
    }),
  ],
  build: {
    rollupOptions: {
      input: {
        home: resolve(rootDir, 'index.html'),
        app: resolve(rootDir, 'app.html'),
      },
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return;
          if (
            id.includes('/recharts/') ||
            id.includes('/d3-') ||
            id.includes('/victory-vendor/') ||
            id.includes('/lodash')
          ) {
            return 'charts-vendor';
          }
          if (id.includes('/@supabase/')) {
            return 'supabase-vendor';
          }
          if (
            id.includes('/react/') ||
            id.includes('/react-dom/') ||
            id.includes('/scheduler/')
          ) {
            return 'react-vendor';
          }
        },
      },
    },
  },
});
