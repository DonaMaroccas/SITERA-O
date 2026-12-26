import { getStore } from "@netlify/blobs";
import { randomUUID } from "node:crypto";
import { loggedIn, reply } from "../session";
export const config = { path: "/api/leaflet" };
export default async function leaflet(r: Request) {
  const url = new URL(r.url),
    id = url.searchParams.get("id") || "",
    store = getStore("pet-leaflets", { consistency: "strong" });
  if (r.method === "GET" && /^[a-f0-9-]{36}$/.test(id)) {
    const pdf = await store.get(id, { type: "arrayBuffer" });
    return pdf
      ? new Response(pdf, {
          headers: {
            "Content-Type": "application/pdf",
            "Content-Disposition": "attachment; filename=bula.pdf",
            "X-Content-Type-Options": "nosniff",
          },
        })
      : reply({}, 404);
  }
  if (
    !loggedIn(r) ||
    r.method !== "POST" ||
    r.headers.get("origin") !== url.origin ||
    r.headers.get("content-type") !== "application/pdf"
  )
    return reply({}, 403);
  const bytes = await r.arrayBuffer();
  if (
    bytes.byteLength > 4000000 ||
    new TextDecoder().decode(bytes.slice(0, 5)) !== "%PDF-"
  )
    return reply({}, 400);
  const key = randomUUID();
  await store.set(key, bytes);
  return reply({ id: key });
}
