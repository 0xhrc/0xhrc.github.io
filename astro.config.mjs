import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

const siteUrl = process.env.SITE_URL?.trim() || 'https://0xhrc.github.io';
const rawBase = process.env.BASE_PATH?.trim() || '/';
const normalizedBase = rawBase.startsWith('/') ? rawBase : `/${rawBase}`;

export default defineConfig({
  output: 'static',
  trailingSlash: 'always',
  site: siteUrl,
  base: normalizedBase,
  integrations: [sitemap()],
  build: {
    assets: '_astro',
  },
});
