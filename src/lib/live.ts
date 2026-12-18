import { z } from "zod";
import { distance, type Point, type Place } from "./model";

const encode = (bytes: Uint8Array) =>
  btoa(String.fromCharCode(...bytes))
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replace(/=+$/, "");
const decode = (text: string) =>
  Uint8Array.from(atob(text.replaceAll("-", "+").replaceAll("_", "/")), (x) =>
    x.charCodeAt(0),
  );
export const random = () => encode(crypto.getRandomValues(new Uint8Array(32)));
export type Invite = { group: string; key: string };
export type Identity = { sender: string; token: string };
export type Snapshot = {
  expires: number;
  viewers: number;
  senders: number;
  items: { sender: string; packet: string; updated: number }[];
};
export function invitation(hash: string): Invite | undefined {
  const found = /^#live=([A-Za-z0-9_-]{43})\.([A-Za-z0-9_-]{43})$/.exec(hash);
  if (found) return { group: found[1], key: found[2] };
}
const message = z
  .strictObject({
    name: z.string().trim().min(1).max(28),
    avatar: z.enum(["●", "◆", "★", "▲"]).optional(),
    accuracy: z.number().min(0).max(25).optional(),
    point: z
      .tuple([
        z.number().min(8.763).max(8.781),
        z.number().min(51.703).max(51.711),
      ])
      .optional(),
    place: z.string().max(100).optional(),
    meeting: z.string().max(100).optional(),
    at: z.number().int().positive(),
  })
  .refine((m) => !!m.point !== !!m.place);
export type Update = z.infer<typeof message>;
export type Member = Update & { sender: string; updated: number };
export function fresh(m: Member, now: number) {
  return [m.at, m.updated].every((time) => time <= now && now - time <= 30000);
}
export function allArrived(
  members: Member[],
  senders: number,
  goal: Place,
  now: number,
) {
  return (
    senders >= 2 &&
    members.length === senders &&
    members.every((m) => {
      if (!fresh(m, now)) return false;
      if (m.meeting && m.meeting !== goal.id) return false;
      if (m.place) return m.place === goal.id;
      return (
        !!m.point &&
        !goal.level &&
        m.accuracy !== undefined &&
        m.accuracy <= 10 &&
        distance(m.point, goal.position) + m.accuracy <= 20
      );
    })
  );
}
export function onCampus([lon, lat]: Point) {
  return lon >= 8.763 && lon <= 8.781 && lat >= 51.703 && lat <= 51.711;
}
const importKey = (key: string) =>
  crypto.subtle.importKey("raw", decode(key), "AES-GCM", false, [
    "encrypt",
    "decrypt",
  ]);
const aad = (group: string, sender: string) =>
  new TextEncoder().encode(`uninav:v1:${group}:${sender}`);
export async function seal(invite: Invite, sender: string, value: Update) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const bytes = new TextEncoder().encode(JSON.stringify(message.parse(value)));
  const encrypted = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv, additionalData: aad(invite.group, sender) },
    await importKey(invite.key),
    bytes,
  );
  return encode(new Uint8Array([...iv, ...new Uint8Array(encrypted)]));
}
export async function unseal(
  invite: Invite,
  item: Snapshot["items"][number],
): Promise<Member> {
  const bytes = decode(item.packet);
  const plain = await crypto.subtle.decrypt(
    {
      name: "AES-GCM",
      iv: bytes.slice(0, 12),
      additionalData: aad(invite.group, item.sender),
    },
    await importKey(invite.key),
    bytes.slice(12),
  );
  return {
    ...message.parse(JSON.parse(new TextDecoder().decode(plain))),
    sender: item.sender,
    updated: item.updated,
  };
}
export async function relay<T>(body: object): Promise<T> {
  const response = await fetch("/api/live", {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-uninav": "1" },
    cache: "no-store",
    credentials: "omit",
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(6000),
  });
  if (!response.ok) throw Error(String(response.status));
  return response.json();
}
