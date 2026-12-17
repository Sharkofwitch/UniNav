import { blocked } from "./avoid";
import {
  distance,
  type Campus,
  type Edge,
  type Vertex,
  type Point,
} from "./model";
export type Profile = "standard" | "stepfree" | "covered";
export type Leg = { from: Vertex; to: Vertex; edge: Edge };
export type Route = { legs: Leg[]; seconds: number; meters: number };
type Candidate = { id: string; priority: number; g: number };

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
  return (
    edge.length / (profile === "stepfree" ? 1 : 1.3) + (edge.extra ?? 0) + delay
  );
}
export function route(
  c: Campus,
  start: string,
  end: string,
  profile: Profile = "standard",
  width = 90,
  reuse?: ReadonlyMap<string, number>,
  exclusions?: ReadonlySet<string>,
): Route | null {
  const nodes = new Map(c.nodes.map((n) => [n.id, n]));
  const origin = nodes.get(start),
    goal = nodes.get(end);
  if (!origin || !goal) return null;
  const speed = profile === "stepfree" ? 1 : 1.3;
  const adj = new Map(c.nodes.map((n) => [n.id, [] as Leg[]]));
  let scale = 1 / speed;
  for (const edge of c.edges) {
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
    prior = new Map<string, Leg>();
  const queue = [{ id: start, priority: 0, g: 0 }];
  while (queue.length) {
    const { id, g } = dequeue(queue);
    if (g !== cost.get(id)) continue;
    if (id === end) {
      const legs: Leg[] = [];
      let key = end,
        meters = 0,
        seconds = 0;
      while (key !== start) {
        const leg = prior.get(key)!;
        legs.push(leg);
        meters += leg.edge.length;
        key = leg.from.id;
        seconds += travelTime(c, leg.edge, profile);
      }
      return { legs: legs.reverse(), seconds, meters };
    }
    for (const leg of adj.get(id)!) {
      const { edge, to } = leg;
      const seconds =
        g +
        travelTime(c, edge, profile) +
        (reuse?.get(edge.id) ?? 0) * edge.length +
        (profile === "covered" && !edge.covered ? edge.length * 0.6 : 0);
      if (seconds >= (cost.get(to.id) ?? Infinity)) continue;
      cost.set(to.id, seconds);
      prior.set(to.id, leg);
      enqueue(queue, {
        id: to.id,
        g: seconds,
        priority: seconds + distance(to.position, goal.position) * scale,
      });
    }
  }
  return null;
}
export type Comparison = {
  data: Campus;
  start: string;
  end: string;
  profile: Profile;
  exclude?: string[];
};
export type RouteOverlay = {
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
}: Comparison) {
  const exclusions = exclude?.length ? new Set(exclude) : undefined;
  const choices: Route[] = [];
  const reuse = new Map<string, number>();
  const seen: Set<string>[] = [];
  const key = ({ from, to }: Leg) =>
    `${from.level}:${from.position}/${to.level}:${to.position}`;
  for (let pass = 0; pass < 8 && choices.length < 4; pass++) {
    const candidate = route(data, start, end, profile, 90, reuse, exclusions);
    if (!candidate) break;
    if (!candidate.legs.length) return [candidate];
    for (const { edge } of candidate.legs)
      reuse.set(edge.id, (reuse.get(edge.id) ?? 0) + 1);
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
    !!route(request.data, request.start, request.end, request.profile);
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
    label: string;
    length: number;
    seconds: number;
    level?: string;
  }[] = [];
  let bearing: number | undefined;
  for (const { from, to, edge } of r.legs) {
    const angle = Math.atan2(
      (to.position[0] - from.position[0]) * 69000,
      (to.position[1] - from.position[1]) * 111200,
    );
    const turn =
      bearing === undefined
        ? 0
        : Math.atan2(Math.sin(angle - bearing), Math.cos(angle - bearing));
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
        label,
        length: edge.length,
        seconds: travelTime(c, edge, profile),
        level: to.level,
      });
    bearing = vertical ? undefined : angle;
  }
  return items;
}
