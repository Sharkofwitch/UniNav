async function request(path: string, type: string, body: BodyInit) {
  const response = await fetch("/api/admin" + path, {
    method: "POST",
    headers: { "X-UniNav": "1", "Content-Type": type },
    body,
  });
  const payload = await response.json();
  if (!response.ok) throw Error(payload.error ?? `HTTP ${response.status}`);
  return payload;
}
export function send(input: unknown) {
  return request("", "application/json", JSON.stringify(input));
}
export async function upload(
  campus: string,
  kind: "plan" | "panorama",
  file: File,
  scope?: string,
): Promise<string> {
  if (file.size > 12000000) throw Error("Maximal 12 MB");
  return (
    await request(
      `?campus=${campus}&kind=${kind}${scope ? `&scope=${encodeURIComponent(scope)}` : ""}`,
      file.type,
      file,
    )
  ).media;
}
