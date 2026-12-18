import { blocked, exclusionsFor } from "./avoid";
import {
  distance,
  type Campus as BaseCampus,
  type Edge,
  type Vertex,
  type Point,
} from "./model";
type Campus = BaseCampus & { walkingSpeed?: number };
const speedFor = (c: Campus, p: Profile) =>
  c.walkingSpeed || (p === "stepfree" ? 1 : 1.3);
export const profiles = [
  "standard",
  "shortest",
  "easy",
  "relaxed",
  "covered",
  "stepfree",
] as const;
export type Profile = (typeof profiles)[number];
export type Leg = { from: Vertex; to: Vertex; edge: Edge };
export type Route = { legs: Leg[]; seconds: number; meters: number };
type Candidate = { id: string; key: string; priority: number; g: number };

// Binary min-heap. An improved path adds a new candidate; stale costs are
// discarded when popped, so no node-to-index bookkeeping is needed.
function enqueue(heap: Candidate[], item: Candidate) {
  let i = heap.length;
  while (i > 0) {
    const parent = Math.floor((i - 1) / 2);
    if (heap[parent].priority <= item.priority) break;
    heap[i] = heap[parent];
    i = parent;
  }
  heap[i] = item;
}
function dequeue(heap: Candidate[]) {
  const first = heap[0];
  const last = heap.pop()!;
  if (!heap.length) return first;
  let i = 0;
  while (2 * i + 1 < heap.length) {
    let child = 2 * i + 1;
    if (
      child + 1 < heap.length &&
      heap[child + 1].priority < heap[child].priority
    )
      child++;
    if (last.priority <= heap[child].priority) break;
    heap[i] = heap[child];
    i = child;
  }
  heap[i] = last;
  return first;
}
function travelTime(c: Campus, edge: Edge, profile: Profile) {
  const delay = edge.kind === "lift" ? c.wait : edge.kind === "door" ? 2 : 0;
  return edge.length / speedFor(c, profile) + (edge.extra ?? 0) + delay;
}
function heading({ from, to }: Leg) {
  return Math.atan2(
    (to.position[0] - from.position[0]) * 69000,
    (to.position[1] - from.position[1]) * 111200,
  );
}
function turnAngle(a: number, b: number) {
  return Math.atan2(Math.sin(b - a), Math.cos(b - a));
}
export type Wishes = { stairs: number; uncovered: number };
function preferenceCost(
  c: Campus,
  leg: Leg,
  profile: Profile,
  previous?: Leg,
  wishes?: Wishes,
) {
  const { edge, from, to } = leg;
  if (profile === "shortest") return edge.length;
  const time = travelTime(c, edge, profile);
  if (profile === "standard" && wishes)
    return (
      time +
      (edge.kind === "stairs" ? wishes.stairs : 0) +
      (edge.covered ? 0 : wishes.uncovered * edge.length)
    );
  if (profile === "covered" && !edge.covered) return time + edge.length * 0.6;
  if (profile === "relaxed" && edge.kind === "stairs") return time + 30;
  if (profile === "easy") {
    const change = from.level && to.level && from.level !== to.level;
    const turn =
      previous &&
      !change &&
      previous.from.level === previous.to.level &&
      Math.abs(turnAngle(heading(previous), heading(leg))) > 0.65;
    return time + (turn ? 15 : 0) + (change ? 45 : 0);
  }
  return time;
}
function findPath(
  c: Campus,
  start: string,
  end: string,
  profile: Profile = "standard",
  width = 90,
  reuse?: ReadonlyMap<string, number>,
  exclusions?: ReadonlySet<string>,
  wishes?: Wishes,
): Route | null {
  const nodes = new Map(c.nodes.map((n) => [n.id, n]));
  const origin = nodes.get(start),
    goal = nodes.get(end);
  if (!origin || !goal) return null;
  const speed = profile === "shortest" ? 1 : speedFor(c, profile);
  const adj = new Map(c.nodes.map((n) => [n.id, [] as Leg[]]));
  let scale = 1 / speed;
  const now = Date.now();
  for (const edge of c.edges) {
    if (edge.closedUntil && edge.closedUntil > now) continue;
    if (exclusions && blocked(edge, exclusions)) continue;
    if (
      profile === "stepfree" &&
      (edge.kind === "stairs" ||
        !edge.stepFree ||
        !edge.width ||
        edge.width < width ||
        (!edge.verified && edge.provenance !== "demo"))
    )
      continue;
    const from = nodes.get(edge.from)!,
      to = nodes.get(edge.to)!;
    if (profile === "stepfree" && [from.kind, to.kind].includes("stairs"))
      continue;
    // Bound the heuristic even when stored lengths differ from projected coordinates.
    const direct = distance(from.position, to.position);
    if (direct) scale = Math.min(scale, edge.length / (direct * speed));
    adj.get(from.id)!.push({ from, to, edge });
    if (!edge.oneWay) adj.get(to.id)!.push({ from: to, to: from, edge });
  }
  const cost = new Map([[start, 0]]),
    prior = new Map<string, { leg: Leg; parent: string }>();
  const queue = [{ id: start, key: start, priority: 0, g: 0 }];
  while (queue.length) {
    const { id, key, g } = dequeue(queue);
    if (g !== cost.get(key)) continue;
    if (id === end) {
      const legs: Leg[] = [];
      let cursor = key,
        meters = 0,
        seconds = 0;
      while (cursor !== start) {
        const { leg, parent } = prior.get(cursor)!;
        legs.push(leg);
        meters += leg.edge.length;
        cursor = parent;
        seconds += travelTime(c, leg.edge, profile);
      }
      return { legs: legs.reverse(), seconds, meters };
    }
    for (const leg of adj.get(id)!) {
      const { edge, to } = leg;
      // A turn depends on how this junction was reached. Keep separate
      // arrival states for each directed edge in the easy profile.
      const next = profile === "easy" ? `${edge.id}/${to.id}` : to.id;
      const score =
        g +
        preferenceCost(c, leg, profile, prior.get(key)?.leg, wishes) +
        (reuse?.get(edge.id) ?? 0) * edge.length;
      if (score >= (cost.get(next) ?? Infinity)) continue;
      cost.set(next, score);
      prior.set(next, { leg, parent: key });
      enqueue(queue, {
        id: to.id,
        key: next,
        g: score,
        priority: score + distance(to.position, goal.position) * scale,
      });
    }
  }
  return null;
}
export function route(
  c: Campus,
  start: string,
  end: string,
  profile: Profile = "standard",
  width = 90,
): Route | null {
  const candidate = findPath(c, start, end, profile, width);
  if (!candidate || profile !== "relaxed") return candidate;
  const fastest = findPath(c, start, end, "standard", width);
  return fastest && candidate.seconds > fastest.seconds * 1.6
    ? fastest
    : candidate;
}
export type Comparison = {
  data: Campus;
  start: string;
  end: string;
  profile: Profile;
  exclude?: string[];
  via?: string[];
  wishes?: Wishes;
};
export type RouteOverlay = {
  focus?: Point;
  transitions?: { node: string; from: number; to: number }[];
  segments: { points: Point[]; index: number; active: boolean }[];
  choose?: (index: number) => void;
};

// Penalise reused stretches only during search, never in the displayed ETA.
// Compare geometry rather than edge IDs (parallel records may coincide).
export function alternatives({
  data,
  start,
  end,
  profile,
  exclude,
  via = [],
  wishes,
}: Comparison) {
  const exclusions = exclude?.length ? exclusionsFor(data, exclude) : undefined;
  function itinerary(
    mode: Profile,
    penalties?: ReadonlyMap<string, number>,
  ): Route | null {
    const result: Route = { legs: [], meters: 0, seconds: 0 };
    let origin = start;
    for (const goal of [...via, end]) {
      const part = findPath(
        data,
        origin,
        goal,
        mode,
        90,
        penalties,
        exclusions,
        profile === "standard" ? wishes : undefined,
      );
      if (!part) return null;
      result.legs.push(...part.legs);
      result.meters += part.meters;
      result.seconds += part.seconds;
      origin = goal;
    }
    return result;
  }
  const fastest = profile === "relaxed" ? itinerary("standard") : null;
  const choices: Route[] = [];
  const reuse = new Map<string, number>();
  const seen: Set<string>[] = [];
  const key = ({ from, to }: Leg) =>
    `${from.level}:${from.position}/${to.level}:${to.position}`;
  for (let pass = 0; pass < 8 && choices.length < 4; pass++) {
    let candidate = itinerary(profile, reuse);
    if (!candidate) break;
    if (!candidate.legs.length) return [candidate];
    for (const { edge } of candidate.legs)
      reuse.set(edge.id, (reuse.get(edge.id) ?? 0) + 1);
    if (fastest && candidate.seconds > fastest.seconds * 1.6) {
      if (pass > 0) continue;
      candidate = fastest;
    }
    const distinct = seen.every((path, i) => {
      const shared = candidate.legs.reduce(
        (sum, l) => sum + (path.has(key(l)) ? l.edge.length : 0),
        0,
      );
      return shared < 0.9 * Math.min(choices[i].meters, candidate.meters);
    });
    if (
      distinct &&
      (!choices.length || candidate.seconds <= choices[0].seconds * 1.6)
    ) {
      choices.push(candidate);
      seen.push(new Set(candidate.legs.map(key)));
    }
  }
  return choices;
}
export function compare(request: Comparison) {
  const routes = alternatives(request);
  // Diagnose a personal conflict using the same accessibility profile.
  // Never return the diagnostic path as a selectable alternative.
  const conflict =
    !routes.length &&
    !!request.exclude?.length &&
    alternatives({ ...request, exclude: undefined }).length > 0;
  return { routes, conflict };
}
export function nearest(c: Campus, p: Point) {
  let best: Vertex | undefined,
    d = 25;
  for (const n of c.nodes)
    if (!n.level && distance(n.position, p) < d) {
      best = n;
      d = distance(n.position, p);
    }
  return best;
}
export function instructions(
  c: Campus,
  r: Route,
  en: boolean,
  profile: Profile = "standard",
) {
  const t = (de: string, eng: string) => (en ? eng : de);
  const items: {
    first: number;
    label: string;
    length: number;
    seconds: number;
    level?: string;
  }[] = [];
  let bearing: number | undefined;
  for (const [first, { from, to, edge }] of r.legs.entries()) {
    const angle = heading({ from, to, edge });
    const turn = bearing === undefined ? 0 : turnAngle(bearing, angle);
    const vertical = ["lift", "stairs", "ramp"].includes(edge.kind);
    const floor = c.levels.find((l) => l.id === to.level);
    const last = items.at(-1);
    const straight = t("Geradeaus", "Continue straight");
    let label = straight;
    if (vertical)
      label =
        (edge.kind === "lift"
          ? t("Aufzug", "Lift")
          : edge.kind === "stairs"
            ? t("Treppe", "Stairs")
            : t("Rampe", "Ramp")) +
        (floor ? t(" bis Etage ", " to floor ") + floor.ordinal : "");
    else if (to.kind === "entrance")
      label = t("Zum Eingang", "Go to the entrance");
    else if (edge.kind === "door")
      label = t("Durch die Tür", "Through the door");
    else if (to.kind === "door")
      label = t("Zur Zieltür", "To the destination door");
    else if (Math.abs(turn) > 0.65)
      label =
        turn > 0
          ? t("Rechts abbiegen", "Turn right")
          : t("Links abbiegen", "Turn left");
    if (
      label === straight &&
      last &&
      last.level === to.level &&
      last.label === straight
    ) {
      last.length += edge.length;
      last.seconds += travelTime(c, edge, profile);
    } else
      items.push({
        first,
        label,
        length: edge.length,
        seconds: travelTime(c, edge, profile),
        level: to.level,
      });
    bearing = vertical ? undefined : angle;
  }
  return items;
}
