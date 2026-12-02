// @ts-check
import fs from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig } from 'vite';
import { htmlPartials } from './plugins/html-partials.ts';
import { imagesToWebp } from './plugins/images-to-webp.ts';
import { seo } from './plugins/seo.ts';

const src = resolve(import.meta.dirname, 'src');

// Кожна папка в src/pages з index.html — окрема сторінка сайту.
const pages = Object.fromEntries(
  fs
    .readdirSync(resolve(src, 'pages'))
    .filter((name) => fs.existsSync(resolve(src, 'pages', name, 'index.html')))
    .map((name) => [name, resolve(src, 'pages', name, 'index.html')]),
);

export default defineConfig({
  root: src,
  // для GitHub Pages сайт живе в підпапці: BASE_PATH=/biomotion-site/ (задається в workflow)
  base: process.env.BASE_PATH ?? '/',
  publicDir: resolve(import.meta.dirname, 'public'),
  resolve: {
    alias: { '@': src },
  },
  // npm run dev одразу відкриває сайт у браузері
  server: { open: true },
  preview: { open: true },
  plugins: [
    imagesToWebp({ quality: 80, maxWidth: 2400 }),
    htmlPartials({ pagesDir: 'pages', home: 'home' }),
    // адреса сайту для canonical, sitemap.xml і соцмереж; при переїзді на свій домен — змінити SITE_URL у workflow
    seo({
      siteUrl:
        process.env.SITE_URL ??
        'https://alinashevchenko01.github.io/biomotion-site/',
      // заповнюються в .github/workflows/deploy.yml, коли будуть коди
      googleVerification: process.env.GOOGLE_SITE_VERIFICATION || undefined,
      cfAnalyticsToken: process.env.CF_ANALYTICS_TOKEN || undefined,
    }),
  ],
  build: {
    outDir: resolve(import.meta.dirname, 'dist'),
    emptyOutDir: true,
    // картинки до 4 КБ вбудовуються прямо в код, щоб не було зайвих запитів
    assetsInlineLimit: 4096,
    cssCodeSplit: true,
    rollupOptions: { input: pages },
  },
});
