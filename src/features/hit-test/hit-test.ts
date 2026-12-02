/**
 * Влучання точки в зону на картинці. Координати — у відсотках від ширини і висоти,
 * тому результат однаковий за будь-якого розміру картинки на екрані.
 * Ці ж функції працюватимуть у серверній перевірці (Supabase Edge Function / SQL).
 */
export type Point = [number, number];
export type Polygon = Point[];

/** Точка всередині багатокутника (метод променя) */
export function insidePolygon([x, y]: Point, poly: Polygon): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i];
    const [xj, yj] = poly[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi)
      inside = !inside;
  }
  return inside;
}

/** Найкоротша відстань від точки до краю багатокутника */
export function distanceToPolygon([x, y]: Point, poly: Polygon): number {
  let best = Infinity;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [ax, ay] = poly[j];
    const [bx, by] = poly[i];
    const dx = bx - ax;
    const dy = by - ay;
    const len = dx * dx + dy * dy;
    const t = len
      ? Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / len))
      : 0;
    best = Math.min(best, Math.hypot(x - (ax + t * dx), y - (ay + t * dy)));
  }
  return best;
}

/**
 * Чи влучила точка в одну із зон.
 * aspect = висота / ширина картинки: y переводимо в ті самі одиниці, що й x, щоб допуск був круглим.
 * tolerance — допуск у відсотках ширини (для пальця більший, ніж для миші).
 */
export function hitsZones(
  point: Point,
  zones: Polygon[],
  aspect: number,
  tolerance: number,
): boolean {
  const scale = (p: Point): Point => [p[0], p[1] * aspect];
  const pt = scale(point);
  return zones.some((zone) => {
    const poly = zone.map(scale);
    return insidePolygon(pt, poly) || distanceToPolygon(pt, poly) <= tolerance;
  });
}
