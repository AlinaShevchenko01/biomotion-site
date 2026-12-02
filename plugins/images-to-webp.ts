/**
 * Автоматичне перетворення картинок у WebP.
 *
 * Покладіть .png / .jpg / .jpeg у будь-яку папку images/ всередині src —
 * плагін створить поруч .webp (якість 80, максимальне стиснення), а оригінал
 * перенесе в image-sources/ у корені проєкту (нічого не губиться, але й не потрапляє на сайт).
 * У коді завжди посилайтесь на .webp.
 *
 * Працює при `npm run dev` (на льоту, коли файл додали або змінили) і перед `npm run build`.
 */
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import type { Logger, Plugin } from 'vite';

export interface WebpOptions {
  /** Якість 0–100 (80 — майже без видимої різниці при меншій вазі) */
  quality?: number;
  /** Ширина, більше якої картинка зменшується (для екранів з подвійною щільністю пікселів) */
  maxWidth?: number;
  /** Куди переносити оригінали (відносно кореня проєкту) */
  originalsDir?: string;
}

const RASTER_RE = /\.(png|jpe?g)$/i;
const CODE_RE = /\.(html|scss|ts)$/i;

function walk(dir: string, out: string[] = []): string[] {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, out);
    else out.push(full);
  }
  return out;
}

export function imagesToWebp(opts: WebpOptions = {}): Plugin {
  const quality = opts.quality ?? 80;
  const maxWidth = opts.maxWidth ?? 2400;
  let srcRoot = '';
  let originalsRoot = '';
  let logger: Logger;

  async function convert(file: string): Promise<void> {
    const target = file.replace(RASTER_RE, '.webp');
    const img = sharp(file).rotate(); // rotate() враховує орієнтацію з камери
    const meta = await img.metadata();
    if ((meta.width ?? 0) > maxWidth) img.resize({ width: maxWidth });
    await img
      .webp({ quality, effort: 6, smartSubsample: true, alphaQuality: 90 })
      .toFile(target);

    const original = path.join(originalsRoot, path.relative(srcRoot, file));
    fs.mkdirSync(path.dirname(original), { recursive: true });
    fs.renameSync(file, original);

    const kb = (p: string) => Math.round(fs.statSync(p).size / 1024);
    logger.info(
      `[webp] ${path.relative(srcRoot, file)} → ${path.basename(target)} (${kb(original)} КБ → ${kb(target)} КБ)`,
    );
  }

  async function convertAll(): Promise<void> {
    const files = walk(srcRoot).filter((f) => RASTER_RE.test(f));
    for (const f of files) await convert(f);
  }

  /** Підказка, якщо в коді лишилось посилання на .png/.jpg */
  function findRasterRefs(): string[] {
    return walk(srcRoot)
      .filter((f) => CODE_RE.test(f))
      .filter((f) =>
        /["'(](?!https?:)[^"'()]+\.(png|jpe?g)["')]/i.test(fs.readFileSync(f, 'utf-8')),
      )
      .map((f) => path.relative(srcRoot, f));
  }

  return {
    name: 'biomotion:images-to-webp',
    enforce: 'pre',

    configResolved(c) {
      srcRoot = c.root;
      logger = c.logger;
      originalsRoot = path.resolve(
        c.root,
        '..',
        opts.originalsDir ?? 'image-sources',
      );
    },

    async buildStart() {
      await convertAll();
      for (const f of findRasterRefs()) {
        this.warn(
          `У файлі ${f} є посилання на .png/.jpg — замініть розширення на .webp`,
        );
      }
    },

    configureServer(server) {
      const onFile = (file: string) => {
        if (
          RASTER_RE.test(file) &&
          file.startsWith(srcRoot) &&
          fs.existsSync(file)
        ) {
          convert(file).catch((e: unknown) => console.error('[webp]', e));
        }
      };
      server.watcher.on('add', onFile);
      server.watcher.on('change', onFile);
    },
  };
}
