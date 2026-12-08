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
        start_url: '/app',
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
        globPatterns: ['**/*.{js,css,html,svg}'],
        globIgnores: [
          'email/**',
          'privacy.html',
          'terms.html',
          'index.html',
          'assets/charts-vendor-*.js',
          'assets/fit-parser-*.js',
          'assets/fit-encoder-*.js',
          'assets/ProgressTab-*.js',
          'assets/WorkoutLibraryView-*.js',
        ],
        navigateFallback: '/app.html',
        navigateFallbackDenylist: [
          /^\/api\//,
          /^\/email\//,
          /^\/privacy/,
          /^\/terms/,
          /^\/home/,
          /^\/$/,
        ],
        runtimeCaching: [
          {
            urlPattern: ({ sameOrigin, url }) =>
              sameOrigin && /^\/assets\/.*\.(?:js|css)$/.test(url.pathname),
            handler: 'CacheFirst',
            options: {
              cacheName: 'wattflow-lazy-assets',
              expiration: {
                maxEntries: 60,
                maxAgeSeconds: 60 * 60 * 24 * 30,
              },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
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
          const normId = id.replace(/\\/g, '/');
          if (normId.endsWith('/src/i18n/vi.ts')) {
            return 'i18n-vi';
          }
          if (normId.endsWith('/src/i18n/en.ts')) {
            return 'i18n-en';
          }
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
