export const categories = [
  "helpful",
  "map",
  "search",
  "routing",
  "access",
  "panorama",
] as const;
export type Category = (typeof categories)[number];
export const feedbackLabels: Record<Category, [string, string]> = {
  helpful: ["Navigation war hilfreich", "Navigation was helpful"],
  map: ["Fehler in der Karte", "Map error"],
  search: ["Suchergebnis fehlt", "Missing search result"],
  routing: ["Wegführung fehlerhaft", "Incorrect directions"],
  access: ["Problem mit der Barrierefreiheit", "Accessibility problem"],
  panorama: ["Problem beim Umsehen", "Look around problem"],
};
