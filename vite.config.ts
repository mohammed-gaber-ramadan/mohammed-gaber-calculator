import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

/**
 * Content Security Policy for the production build (GR-6 #3).
 * Scripts and styles load only from the app's own origin; no 'unsafe-inline' or 'unsafe-eval'.
 * It is added to the built index.html only: Vite's dev server needs inline scripts.
 * frame-ancestors cannot be set in a meta tag; it is sent as a header once a host is chosen.
 */
export const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self'",
  "img-src 'self' data:",
  "font-src 'self'",
  "connect-src 'self'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
].join('; ');

function contentSecurityPolicy(): Plugin {
  return {
    name: 'content-security-policy',
    apply: 'build',
    transformIndexHtml() {
      return [
        {
          tag: 'meta',
          attrs: { 'http-equiv': 'Content-Security-Policy', content: CONTENT_SECURITY_POLICY },
          injectTo: 'head-prepend',
        },
      ];
    },
  };
}

export default defineConfig({
  plugins: [react(), contentSecurityPolicy()],
  build: {
    // Keep every asset as a file: inlined data: scripts or styles would need a looser policy.
    assetsInlineLimit: 0,
  },
});
