import {
  createHash,
  createHmac,
  randomBytes,
  timingSafeEqual,
} from "node:crypto";
const cookieName = "__Host-m2p";
const duration = 4 * 60 * 60;
const digest = (s: string) => createHash("sha256").update(s).digest();
export const same = (a: string, b: string) =>
  timingSafeEqual(digest(a), digest(b));
export const configured = () =>
  Boolean(
    process.env.ADMIN_USERNAME &&
    process.env.ADMIN_USERNAME.trim().length >= 3 &&
    process.env.ADMIN_PASSWORD &&
    process.env.ADMIN_PASSWORD.length >= 8 &&
    (process.env.SESSION_SECRET?.length ?? 0) >= 32,
  );
const sign = (s: string) =>
  createHmac("sha256", process.env.SESSION_SECRET!)
    .update(process.env.ADMIN_PASSWORD!)
    .update("\0" + process.env.ADMIN_USERNAME!)
    .update("\0" + s)
    .digest("base64url");
export function cookie(login: boolean) {
  const id =
    String(Date.now() + duration * 1000) +
    "." +
    randomBytes(24).toString("hex");
  return (
    cookieName +
    "=" +
    (login ? id + "." + sign(id) : "") +
    "; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=" +
    (login ? duration : 0)
  );
}
export function loggedIn(r: Request) {
  const value = r.headers
    .get("cookie")
    ?.split(/;\s*/)
    .find((s) => s.startsWith(cookieName + "="))
    ?.split("=")[1];
  if (!configured() || !value) return false;
  const [expires, nonce, sig, ...extra] = value.split(".");
  return Boolean(
    nonce &&
    sig &&
    !extra.length &&
    Number(expires) > Date.now() &&
    same(sign(expires + "." + nonce), sig),
  );
}
export const fromSite = (r: Request) =>
  r.headers.get("origin") === new URL(r.url).origin &&
  r.headers.get("content-type")?.split(";")[0] === "application/json";
export const reply = (body: unknown, status = 200, session?: boolean) =>
  Response.json(body, {
    status,
    headers: {
      "Cache-Control": "private, no-store",
      ...(session !== undefined ? { "Set-Cookie": cookie(session) } : {}),
    },
  });
