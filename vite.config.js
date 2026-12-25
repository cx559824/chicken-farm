import { defineConfig, serverConfigDefaults } from 'vite';
import react from '@vitejs/plugin-react';

// Relative base: dist/ works from any folder on any static server.
// The dev server listens on this computer only and never serves private/. Preview serves dist/ only; add --host ADDRESS to share it.
// allowedHosts is a check on the name in the request, not a firewall.
// Share images need a full address. Set it once the site has a home, for example https://NAME.github.io/REPO/
process.env.VITE_SITE_URL ??= '';
const allowedHosts = ['.ts.net'];
export default defineConfig({
  base: './', plugins: [react()],
  server: { allowedHosts, fs: { deny: [...serverConfigDefaults.fs.deny, '**/private/**'] } }, preview: { allowedHosts },
  build: { chunkSizeWarningLimit: 1500 }, // three.js is one big library, nothing to split
});
