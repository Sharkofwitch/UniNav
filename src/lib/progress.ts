import { distance, type Point } from "./model";
import type { Route } from "./routing";

// Project onto outdoor segments, not merely the closest graph vertex.
export function progress(
  route: Route,
  position: Point,
  first: number,
  stop?: string,
) {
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
    if (to.id === stop) break;
  }
  return { gap, leg, fraction };
}

// Keep the return journey ineligible until the outbound stop was reached.
export function locate(
  route: Route,
  position: Point,
  accuracy: number,
  first: number,
  via: string[],
  passed: number,
) {
  const legs = route.legs;
  let start = 0;
  for (let i = 0; i < passed; i++) {
    while (start < legs.length && legs[start].from.id !== via[i]) start++;
  }
  while (passed < via.length && legs[start]?.from.id === via[passed]) passed++;
  const stop = via[passed];
  const match = progress(route, position, Math.max(start, first), stop);
  const target = legs[match.leg]?.to;
  const reached =
    !!target &&
    Number.isFinite(match.gap) &&
    accuracy <= 10 &&
    distance(position, target.position) + accuracy <= 15;
  if (reached)
    while (passed < via.length && target.id === via[passed]) passed++;
  const arrived =
    reached && passed === via.length && match.leg === legs.length - 1;
  return { ...match, passed, arrived };
}

export function deviation(previous: number, gap: number, accuracy: number) {
  if (accuracy > 25 || !Number.isFinite(gap) || gap < 15) return 0;
  return gap > Math.max(25, accuracy + 10) ? previous + 1 : previous;
}
