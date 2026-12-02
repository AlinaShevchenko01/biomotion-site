/**
 * Невеликий Vite-плагін для багатосторінкового сайту.
 *
 * 1. <include src="./sections/hero/hero.html"></include>
 *    Підставляє HTML-файл розділу або компонента. Шлях — відносно файлу,
 *    у якому стоїть include, або від src/ через "@/".
 *    Відносні шляхи до картинок усередині розділу ("./images/x.webp")
 *    переписуються так, щоб Vite їх знайшов і оптимізував.
 *
 * 2. Чисті адреси сторінок: src/pages/home → "/", src/pages/quizzes → "/quizzes/".
 *    Працює і в `npm run dev`, і в зібраній папці dist.
 */
import fs from 'node:fs';
import path from 'node:path';
import type { Plugin } from 'vite';

const INCLUDE_RE = /<include\s+src="([^"]+)"\s*(?:\/>|><\/include>)/g;
const ASSET_ATTR_RE =
  /\b(src|href|xlink:href|srcset)="(\.{1,2}\/[^"]+|@\/[^"]+)"/g;

export interface PagesOptions {
  /** Папка зі сторінками відносно root (за замовчуванням "pages") */
  pagesDir?: string;
  /** Яка сторінка відкривається за адресою "/" */
  home?: string;
}

export function htmlPartials(opts: PagesOptions = {}): Plugin {
  const pagesDir = opts.pagesDir ?? 'pages';
  const home = opts.home ?? 'home';
  let srcRoot = '';
  let base = '/';

  /** Шлях від root Vite у вигляді "/pages/home/…" */
  const toRootUrl = (abs: string) =>
    '/' + path.relative(srcRoot, abs).split(path.sep).join('/');

  const resolveFrom = (fromFile: string, ref: string) =>
    ref.startsWith('@/')
      ? path.join(srcRoot, ref.slice(2))
      : path.resolve(path.dirname(fromFile), ref);

  /** Відносні шляхи (./images/x.webp, ./home.ts, @/assets/…) → шлях від src/, щоб Vite їх знайшов */
  const absolutize = (html: string, file: string) =>
    html.replace(
      ASSET_ATTR_RE,
      (_a, attr: string, url: string) =>
        `${attr}="${toRootUrl(resolveFrom(file, url))}"`,
    );

  function inline(html: string, file: string, depth = 0): string {
    if (depth > 10)
      throw new Error(
        `[html-partials] Занадто глибока вкладеність include у ${file}`,
      );
    // спершу підставляємо розділи (вони вже повертаються з виправленими шляхами), потім правимо шляхи цього файлу
    const withParts = html.replace(INCLUDE_RE, (_m, ref: string) => {
      const partPath = resolveFrom(file, ref);
      if (!fs.existsSync(partPath)) {
        throw new Error(
          `[html-partials] Не знайдено файл ${ref} (з ${path.relative(srcRoot, file)})`,
        );
      }
      return inline(fs.readFileSync(partPath, 'utf-8'), partPath, depth + 1);
    });
    return absolutize(withParts, file);
  }

  /** "/quizzes/" → "/pages/quizzes/index.html" */
  function rewriteUrl(url: string): string | null {
    const [pathname, query = ''] = url.split('?');
    const q = query ? `?${query}` : '';
    if (pathname === '/' || pathname === '/index.html')
      return `/${pagesDir}/${home}/index.html${q}`;
    // також приймаємо старі адреси на кшталт /quizzes.html
    // і адреси окремих записів: /quiz/skeleton-overview/ → сторінка quiz (id скрипт бере з адреси)
    const m = pathname.match(
      /^\/([\w-]+)(?:\.html|\/?(?:index\.html)?|\/[^/.]+\/?)$/,
    );
    if (m && fs.existsSync(path.join(srcRoot, pagesDir, m[1], 'index.html'))) {
      return `/${pagesDir}/${m[1]}/index.html${q}`;
    }
    return null;
  }

  return {
    name: 'biomotion:html-partials',

    configResolved(c) {
      srcRoot = c.root;
      base = c.base;
    },

    configureServer(server) {
      server.middlewares.use((req, _res, next) => {
        if (req.url && (req.headers.accept ?? '').includes('text/html')) {
          const next_ = rewriteUrl(req.url);
          if (next_) req.url = next_;
        }
        next();
      });
    },

    // перезавантажуємо сторінку, коли змінився HTML-розділ
    handleHotUpdate({ file, server }) {
      if (file.endsWith('.html')) {
        server.ws.send({ type: 'full-reload' });
        return [];
      }
    },

    transformIndexHtml: {
      order: 'pre',
      handler(html, ctx) {
        const out = inline(html, ctx.filename);
        // посилання між сторінками (<a href="/quizzes/">) отримують base, напр. /biomotion-site/ на GitHub Pages
        return base === '/'
          ? out
          : out.replace(/(<a\b[^>]*?\shref=")\/(?!\/)/g, `$1${base}`);
      },
    },

    // dist/pages/home/index.html → dist/index.html, dist/pages/quizzes/index.html → dist/quizzes/index.html
    writeBundle(output) {
      const outDir = output.dir;
      if (!outDir) return;
      const builtPages = path.join(outDir, pagesDir);
      if (!fs.existsSync(builtPages)) return;
      for (const page of fs.readdirSync(builtPages)) {
        const from = path.join(builtPages, page, 'index.html');
        if (!fs.existsSync(from)) continue;
        const to =
          page === home
            ? path.join(outDir, 'index.html')
            : path.join(outDir, page, 'index.html');
        fs.mkdirSync(path.dirname(to), { recursive: true });
        fs.renameSync(from, to);
      }
      fs.rmSync(builtPages, { recursive: true, force: true });
    },
  };
}
