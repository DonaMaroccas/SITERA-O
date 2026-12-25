import { randomUUID } from "node:crypto";
import { getStore } from "@netlify/blobs";
import { loggedIn, reply } from "../session";

export const config = { path: "/api/image" };
const maxBytes = 120000;
const keyPattern = /^img-[0-9a-f-]{36}$/i;
const store = () => getStore("pet-images", { consistency: "strong" });
const sameSite = (request: Request) =>
  request.headers.get("origin") === new URL(request.url).origin;

export default async function image(request: Request) {
  const key = new URL(request.url).searchParams.get("key") || "";
  if (request.method === "GET") {
    if (!keyPattern.test(key)) return reply({}, 400);
    const blob = await store().get(key, { type: "arrayBuffer" });
    if (!blob) return reply({}, 404);
    return new Response(blob, {
      headers: {
        "Content-Type": "image/webp",
        "Cache-Control": "public, max-age=31536000, immutable",
        "X-Content-Type-Options": "nosniff",
      },
    });
  }
  if (!sameSite(request) || !loggedIn(request)) return reply({}, 403);
  if (request.method === "POST") {
    if (!request.headers.get("content-type")?.startsWith("multipart/form-data"))
      return reply({}, 415);
    const form = await request.formData().catch(() => null);
    const file = form?.get("file");
    if (!(file instanceof Blob) || file.type !== "image/webp")
      return reply({}, 400);
    if (file.size < 16 || file.size > maxBytes) return reply({}, 413);
    const bytes = new Uint8Array(await file.arrayBuffer());
    const riff = String.fromCharCode(...bytes.slice(0, 4));
    const format = String.fromCharCode(...bytes.slice(8, 12));
    if (riff !== "RIFF" || format !== "WEBP") return reply({}, 400);
    const id = "img-" + randomUUID();
    await store().set(id, file, { metadata: { contentType: "image/webp" } });
    return reply({ key: id }, 201);
  }
  if (request.method === "DELETE") {
    if (!keyPattern.test(key)) return reply({}, 400);
    await store().delete(key);
    return reply({});
  }
  return reply({}, 405);
}
