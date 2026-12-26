import { getStore } from "@netlify/blobs";
import { randomUUID } from "node:crypto";
import { loggedIn, fromSite, reply } from "../session";
import { updateReport, type Report } from "../../src/reportData";
export const config = {
  path: "/api/feedback",
  rateLimit: { windowLimit: 60, windowSize: 60, aggregateBy: ["ip", "domain"] },
};
export default async function feedback(r: Request) {
  const admin = loggedIn(r),
    store = getStore("pets", { consistency: "strong" });
  const product = new URL(r.url).searchParams.get("product");
  if (r.method !== "GET" && (!fromSite(r) || r.method !== "POST"))
    return reply({}, 403);
  const body = r.method === "POST" ? await r.json().catch(() => null) : null;
  for (let i = 0; i < 4; i++) {
    const row = await store.getWithMetadata("feedback", { type: "json" });
    const data: Report = row?.data ?? { reviews: [], counts: {} };
    if (r.method === "GET")
      return product
        ? reply({
            reviews: data.reviews.filter(
              (x) => x.approved && x.product === product,
            ),
          })
        : admin
          ? reply(data)
          : reply({}, 403);
    try {
      updateReport(data, body, admin, randomUUID());
    } catch {
      return reply({}, 400);
    }
    if (
      (
        await store.setJSON(
          "feedback",
          data,
          row ? { onlyIfMatch: row.etag } : { onlyIfNew: true },
        )
      ).modified
    )
      return reply({ ok: true });
  }
  return reply({}, 409);
}
