import { defineConfig } from 'astro/config';

// GitHub Actions passes SITE_URL and BASE_PATH, so both
// username.github.io/repo and a custom domain work without edits.
export default defineConfig({
  site: process.env.SITE_URL || 'http://localhost:4321',
  base: process.env.BASE_PATH || '/',
  build: { inlineStylesheets: 'always' },
});
