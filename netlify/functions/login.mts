import { configured, fromSite, reply, same } from "../session";
export const config = {
  path: "/api/login",
  rateLimit: { windowLimit: 6, windowSize: 60, aggregateBy: ["ip", "domain"] },
};
export default async function login(r: Request) {
  if (!fromSite(r)) return reply({}, 403);
  if (r.method === "DELETE") return reply({}, 200, false);
  if (r.method !== "POST") return reply({}, 405);
  if (!configured()) return reply({}, 503);
  const input = await r.json().catch(() => null);
  if (
    typeof input?.username !== "string" ||
    input.username.length > 100 ||
    typeof input?.password !== "string" ||
    input.password.length > 512 ||
    !same(input.username, process.env.ADMIN_USERNAME!) ||
    !same(input.password, process.env.ADMIN_PASSWORD!)
  )
    return reply({}, 401);
  return reply({}, 200, true);
}
