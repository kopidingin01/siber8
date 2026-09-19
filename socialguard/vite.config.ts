import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Server lokal hanya mendengarkan 127.0.0.1 (bukan 0.0.0.0).
// CSP hanya disisipkan saat build/preview (dev server butuh skrip inline untuk HMR).
const csp = "default-src 'self'; img-src 'self' blob: data:; style-src 'self' 'unsafe-inline'; connect-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'"

export default defineConfig({
  plugins: [
    react(),
    {
      name: 'sg-csp',
      apply: 'build',
      transformIndexHtml: (html) =>
        html.replace('<head>', `<head>\n    <meta http-equiv="Content-Security-Policy" content="${csp}" />`),
    },
  ],
  server: { host: '127.0.0.1', port: 5173, strictPort: false },
  preview: { host: '127.0.0.1', port: 4173 },
})
