import {
  type Campus,
  type Point,
  type Edge,
  type Vertex,
  distance,
  validate,
} from "../src/lib/model";
export function demo() {
  const meta = {
    provenance: "demo" as const,
    verified: false,
    updatedAt: "2026-12-13T00:00:00.000Z",
  };
  const at = (x: number, y: number): Point => [
    8.771 + x / 69000,
    51.708 + y / 111200,
  ];
  const rect = (x: number, y: number, w: number, h: number) => [
    at(x, y),
    at(x + w, y),
    at(x + w, y + h),
    at(x, y + h),
    at(x, y),
  ];
  const c: Campus = {
    ...meta,
    id: "simulation",
    name: "Demo",
    center: at(0, 0),
    zoom: 17.5,
    wait: 25,
    levels: [],
    places: [],
    nodes: [],
    edges: [],
  };
  function add(
    id: string,
    kind: Vertex["kind"],
    x: number,
    y: number,
    level?: string,
  ) {
    c.nodes.push({ ...meta, id, kind, position: at(x, y), level });
    return id;
  }
  function join(from: string, to: string, kind: Edge["kind"]) {
    const pos = (key: string) => c.nodes.find((n) => n.id === key)!.position;
    c.edges.push({
      ...meta,
      id: `${from}-${to}`,
      from,
      to,
      kind,
      length: distance(pos(from), pos(to)) || 8,
      width: 110,
      covered: kind !== "path",
      stepFree: kind !== "stairs",
      extra: kind === "stairs" ? 12 : 0,
    });
  }
  add("stop", "path", 0, -60);
  add("fork", "path", 0, -32);
  join("stop", "fork", "path");
  c.places.push({
    ...meta,
    id: "bus",
    code: "Bus",
    kind: "poi",
    category: "bus",
    name: "Haltestelle",
    en: "Bus stop",
    position: at(0, -60),
    node: "stop",
  });
  for (const [b, x] of [
    ["O", 42],
    ["W", -42],
  ] as const) {
    const entry = add(b + "-in", "entrance", x, -16);
    join("fork", add(b + "-path", "path", x, -32), "path");
    join(b + "-path", entry, "path");
    c.places.push({
      ...meta,
      id: b,
      kind: "building",
      code: b,
      name: "Gebäude " + b,
      en: "Building " + b,
      category: "building",
      position: at(x, 4),
      ring: rect(x - 30, -16, 60, 40),
      height: 12,
      node: entry,
    });
    for (const i of [0, 2]) {
      const l = b + i;
      c.levels.push({
        ...meta,
        id: l,
        name: i ? "2" : "EG",
        building: b,
        ordinal: i,
      });
      const hall = add(l + "h", "hall", x, 0, l);
      if (!i) join(entry, hall, "door");
      for (const kind of ["stairs", "lift"] as const) {
        const k = add(l + kind, kind, x + (kind === "lift" ? -8 : 8), 0, l);
        join(hall, k, "hall");
        if (i) join(b + "0" + kind, k, kind);
      }
      for (const side of [-1, 1]) {
        const code = l + (side === 1 ? ".267" : ".101"),
          dx = x + side * 16;
        const door = add(code + "d", "door", dx, 5, l);
        join(hall, door, "hall");
        c.places.push({
          ...meta,
          id: code,
          kind: "room",
          building: b,
          level: l,
          code,
          name: side === 1 ? "Seminarraum" : "Lernplatz",
          en: side === 1 ? "Seminar room" : "Study space",
          category: side === 1 ? "seminar" : "study",
          position: at(dx, 13),
          ring: rect(dx - 12, 5, 24, 17),
          node: door,
          capacity: 24,
          equipment: ["WLAN"],
        });
      }
    }
  }
  c.panoramas = [
    {
      ...meta,
      id: "view1",
      place: "O2.267",
      media: "demo",
      position: at(58, 5),
      heading: 0,
      links: [{ to: "view2", yaw: 0, pitch: -12 }],
    },
    {
      ...meta,
      id: "view2",
      place: "O",
      media: "demo",
      position: at(42, -16),
      heading: 180,
      links: [{ to: "view1", yaw: 180, pitch: -12 }],
    },
  ];
  return validate(c);
}
