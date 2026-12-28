import { getStore } from "@netlify/blobs";
import { loggedIn, fromSite, reply } from "../session";
import { validate } from "../../src/catalog";
import { example } from "../../src/demo";
export const config = { path: "/api/catalog" };
export default async function catalog(r: Request) {
  const admin = loggedIn(r);
  if (r.method === "GET") {
    const entry = await getStore("pets", {
      consistency: "strong",
    }).getWithMetadata("catalog", { type: "json" });
    if (entry?.etag && entry.data?.products?.length && new URL(r.url).searchParams.get("known") === entry.etag)
      return reply({ admin, version: entry.etag, unchanged: true });
    const stored = entry ? validate(entry.data) : null;
    const seed = validate({
      ...example,
      phone: "",
      products: example.products.map((p) => ({ ...p, createdAt: Date.now() })),
      options: {
        ...example.options,
        notice: "Catálogo de apresentação: produtos e preços demonstrativos.",
      },
    });
    return reply({
      admin,
      data: stored?.products.length ? stored : seed,
      version: entry?.etag || "",
    });
  }
  if (r.method !== "PUT") return reply({}, 405);
  if (!fromSite(r) || !admin) return reply({}, 403);
  const input = await r.json().catch(() => null);
  if (typeof input?.version !== "string" || input.version.length > 256)
    return reply({}, 400);
  let data;
  try {
    data = validate(input.data);
  } catch {
    return reply({}, 400);
  }
  const store = getStore("pets", { consistency: "strong" });
  const result = await store.setJSON(
    "catalog",
    data,
    input.version ? { onlyIfMatch: input.version } : { onlyIfNew: true },
  );
  return result.modified
    ? reply({ data, version: result.etag, admin })
    : reply({}, 409);
}
