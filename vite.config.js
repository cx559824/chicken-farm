import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Relative base: dist/ works from any folder on any static server.
// allowedHosts: only names on the private tailnet may reach the dev and preview servers.
// Share images need a full address. Set it once the site has a home, for example https://NAME.github.io/REPO/
process.env.VITE_SITE_URL ??= '';
const allowedHosts = ['.ts.net'];
export default defineConfig({
  base: './', plugins: [react()],
  server: { allowedHosts }, preview: { allowedHosts },
  build: { chunkSizeWarningLimit: 1500 }, // three.js is one big library, nothing to split
});
