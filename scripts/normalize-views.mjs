/**
 * Схеми однієї теми довідника (вид спереду, ззаду, збоку…) приводяться до ОДНАКОВОГО розміру й масштабу:
 * фігура на кожній картинці обрізається по самих контурах (темні лінії), масштабується до однакової висоти
 * і ставиться по центру полотна однакового розміру з однаковими полями. Тоді на сторінці картки однакові,
 * а тіло на всіх видах одного зросту.
 *
 *   node scripts/normalize-views.mjs <висота> <вихідна-тека> <файл1> <файл2> …
 *   node scripts/normalize-views.mjs 1600 src/db/storage/guide-images image-sources/skeleton-front.svg image-sources/skeleton-back.svg
 *
 * Вихід: <назва>.webp у вихідній теці і JSON у консолі — розміри та перетворення кожної картинки.
 * Якщо номери (marks) вже були розставлені на старих картинках, перерахуйте їх за цим JSON:
 *   x_new% = ((x_old% / 100 * srcWidth - crop.left) * scale + padX) / width * 100
 *   y_new% = ((y_old% / 100 * srcHeight - crop.top) * scale + padY) / height * 100
 */
import sharp from 'sharp';
import path from 'node:path';

const [, , heightArg, outDir, ...files] = process.argv;
if (!heightArg || !outDir || files.length === 0) {
  console.error(
    'node scripts/normalize-views.mjs <висота> <вихідна-тека> <файл1> <файл2> …',
  );
  process.exit(1);
}

/** Поля навколо фігури, частка від висоти фігури */
const PAD = 0.03;
/** Пікселі темніші за цей поріг — контур фігури (світло-сірі обриси тіла й фон не рахуються) */
const DARK = 150;
const RENDER_WIDTH = 2000;

const figureH = Math.round(+heightArg / (1 + 2 * PAD));

/** Межі фігури: мінімальний прямокутник з усіма темними пікселями */
async function bbox(file) {
  const img = sharp(file, { density: 300 })
    .resize({ width: RENDER_WIDTH })
    .flatten({ background: '#ffffff' });
  const { data, info } = await img
    .clone()
    .greyscale()
    .raw()
    .toBuffer({ resolveWithObject: true });
  let left = info.width,
    top = info.height,
    right = -1,
    bottom = -1;
  for (let y = 0; y < info.height; y++)
    for (let x = 0; x < info.width; x++)
      if (data[y * info.width + x] < DARK) {
        if (x < left) left = x;
        if (x > right) right = x;
        if (y < top) top = y;
        if (y > bottom) bottom = y;
      }
  const raster = await img.png().toBuffer();
  return {
    raster,
    srcWidth: info.width,
    srcHeight: info.height,
    crop: { left, top, width: right - left + 1, height: bottom - top + 1 },
  };
}

const boxes = await Promise.all(files.map(bbox));
const scaled = boxes.map((b) => ({
  ...b,
  scale: figureH / b.crop.height,
  w: Math.round((b.crop.width * figureH) / b.crop.height),
}));
// однакове полотно для всіх видів: висота задана, ширина — під найширшу фігуру
const width =
  Math.max(...scaled.map((s) => s.w)) + 2 * Math.round(figureH * PAD);
const height = +heightArg;

const report = [];
for (const [i, s] of scaled.entries()) {
  const padX = Math.round((width - s.w) / 2);
  const padY = Math.round((height - figureH) / 2);
  const figure = await sharp(s.raster)
    .extract(s.crop)
    .resize({ width: s.w, height: figureH, fit: 'fill' })
    .toBuffer();
  const name = path.basename(files[i]).replace(/\.\w+$/, '');
  const out = path.join(outDir, `${name}.webp`);
  await sharp({
    create: { width, height, channels: 3, background: '#ffffff' },
  })
    .composite([{ input: figure, left: padX, top: padY }])
    .webp({ quality: 82 })
    .toFile(out);
  report.push({
    file: out,
    width,
    height,
    srcWidth: s.srcWidth,
    srcHeight: s.srcHeight,
    crop: s.crop,
    scale: +s.scale.toFixed(6),
    padX,
    padY,
  });
}
console.log(JSON.stringify(report, null, 2));
