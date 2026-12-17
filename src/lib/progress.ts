import { distance, type Point } from "./model";
import type { Route } from "./routing";

// Project onto outdoor segments, not merely the closest graph vertex.
export function progress(route: Route, position: Point, first: number) {
  let gap = Infinity,
    leg = first,
    fraction = 0;
  for (let i = first; i < route.legs.length; i++) {
    const { from, to } = route.legs[i];
    if (from.level || to.level) break;
    const [x, y] = from.position;
    const dx = to.position[0] - x,
      dy = to.position[1] - y;
    const m = dx * 69000,
      n = dy * 111200;
    const ratio =
      ((position[0] - x) * 69000 * m + (position[1] - y) * 111200 * n) /
      (m * m + n * n || 1);
    const t = Math.max(0, Math.min(1, ratio));
    const d = distance(position, [x + t * dx, y + t * dy]);
    if (d < gap) {
      gap = d;
      leg = i;
      fraction = t;
    }
  }
  return { gap, leg, fraction };
}

export function deviation(previous: number, gap: number, accuracy: number) {
  if (accuracy > 25 || !Number.isFinite(gap) || gap < 15) return 0;
  return gap > Math.max(25, accuracy + 10) ? previous + 1 : previous;
}
