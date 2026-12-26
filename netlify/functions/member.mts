import { phone, validPhone } from "../../src/catalog";
import { getStore } from "@netlify/blobs";
import { createHash, randomBytes } from "node:crypto";
import {
  clubEnabled,
  postReward,
  defaultClub,
  type Ledger,
} from "../../src/loyalty";
import { fromSite, reply, same, loggedIn } from "../session";
import { cleanMember, passwordKey, type Member } from "../../src/member";
export const config = {
  path: "/api/member",
  rateLimit: { windowLimit: 40, windowSize: 60, aggregateBy: ["ip", "domain"] },
};
type Row = {
  device?: string;
  ledger?: Ledger;
  profile: Member;
  hash: string;
  salt: string;
  session: string;
  expires: number;
  revision: string;
};
const digest = (s: string) => createHash("sha256").update(s).digest("hex");
const cookie = "__Host-m2p-client";
const ttl = 30 * 86400;
function respond(row?: Row, token?: string) {
  const r = reply(
    row
      ? {
          profile: row.profile,
          revision: row.revision,
          ...(clubEnabled ? { points: row.ledger?.points ?? 0 } : {}),
        }
      : {},
  );
  if (token !== undefined)
    r.headers.set(
      "Set-Cookie",
      cookie +
        "=" +
        token +
        "; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=" +
        (token ? ttl : 0),
    );
  return r;
}
const deviceName = (n: string) =>
  "__Host-m2p-device-" + digest(phone(n)).slice(0, 24);
function deviceCookie(res: Response, n: string, value: string) {
  res.headers.append(
    "Set-Cookie",
    deviceName(n) +
      "=" +
      value +
      "; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=" +
      (value ? 34560000 : 0),
  );
  return res;
}
export default async function member(r: Request) {
  if (r.method !== "GET" && !fromSite(r)) return reply({}, 403);
  const store = getStore("clients", { consistency: "strong" });
  const body = r.method === "GET" ? {} : await r.json().catch(() => null);
  if (!body || JSON.stringify(body).length > 180000) return reply({}, 400);
  const login = r.method === "POST";
  const [user, token] = (
    r.headers
      .get("cookie")
      ?.split(/;\s*/)
      .find((s) => s.startsWith(cookie + "="))
      ?.split("=")[1] || ""
  ).split(".");
  const email =
    typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const reward = r.method === "PATCH";
  if (reward && (!clubEnabled || !loggedIn(r))) return reply({}, 403);
  const byPhone = login && body.phone !== undefined;
  if (
    byPhone &&
    (typeof body.phone !== "string" || !validPhone(phone(body.phone)))
  )
    return reply({}, 400);
  const readDevice = (n: string) =>
    r.headers
      .get("cookie")
      ?.split(/;\s*/)
      .find((v) => v.startsWith(deviceName(n) + "="))
      ?.split("=")[1]
      ?.split(".") ?? [];
  const [deviceKey, proof] = byPhone ? readDevice(body.phone) : [];
  if (byPhone && (!deviceKey || !proof)) return reply({}, 401);
  const key = byPhone ? deviceKey : login || reward ? digest(email) : user;
  if (!key || !/^[0-9a-f]{64}$/.test(key))
    return r.method === "GET" ? respond() : reply({}, 403);
  const entry = await store.getWithMetadata(key, { type: "json" });
  const row = entry?.data as Row | undefined;
  const replace = async (next: Row) =>
    (
      await store.setJSON(
        key,
        next,
        entry ? { onlyIfMatch: entry.etag } : { onlyIfNew: true },
      )
    ).modified;
  if (reward) {
    if (!row || typeof body.ref !== "string") return reply({}, 400);
    const data = await getStore("pets", { consistency: "strong" }).get(
      "catalog",
      { type: "json" },
    );
    try {
      const ledger = postReward(
        data?.club ?? defaultClub,
        row.ledger ?? { points: 0, remainder: 0, entries: [] },
        body.ref,
        body.paid,
      );
      return (await replace({ ...row, ledger }))
        ? reply({
            points: ledger.points,
            benefit: ledger.entries.at(-1)?.benefit,
          })
        : reply({}, 409);
    } catch {
      return reply({}, 400);
    }
  }
  async function signIn(next: Row) {
    const secret = randomBytes(32).toString("hex");
    const device = randomBytes(32).toString("hex");
    const updated = {
      ...next,
      device: digest(device),
      session: digest(secret),
      expires: Date.now() + ttl * 1000,
      revision: crypto.randomUUID(),
    };
    if (!(await replace(updated))) return reply({}, 409);
    return deviceCookie(
      respond(updated, key + "." + secret),
      next.profile.phone,
      key + "." + device,
    );
  }
  if (byPhone) {
    if (
      !row?.device ||
      !same(row.device, digest(proof)) ||
      phone(row.profile.phone) !== phone(body.phone)
    )
      return reply({}, 401);
    return signIn(row);
  }
  if (login) {
    if (
      !email ||
      typeof body.password !== "string" ||
      body.password.length < 10 ||
      body.password.length > 128
    )
      return reply({}, 400);
    const salt = row?.salt ?? randomBytes(24).toString("hex");
    const hash = await passwordKey(body.password, salt);

    let profile: Member;
    if (body.register === true) {
      if (row) return reply({}, 409);
      try {
        profile = cleanMember({ ...body.profile, email, history: [] });
      } catch {
        return reply({}, 400);
      }
    } else {
      if (!row || !same(row.hash, hash)) return reply({}, 401);
      profile = row.profile;
    }
    return signIn({
      ...row,
      profile,
      salt,
      hash,
      session: "",
      expires: 0,
      revision: "",
    });
  }
  if (
    !row ||
    !token ||
    row.expires <= Date.now() ||
    !same(row.session, digest(token))
  )
    return r.method === "GET" ? respond() : reply({}, 403);
  if (r.method === "GET") {
    if (!row.device) return signIn(row);
    return respond(row);
  }
  if (r.method === "DELETE") {
    if (body.erase === true) {
      const [id, device] = readDevice(row.profile.phone);
      const trusted =
        id === key && device && row.device && same(row.device, digest(device));
      if (
        !trusted &&
        (typeof body.password !== "string" ||
          !same(await passwordKey(body.password, row.salt), row.hash))
      )
        return reply({}, 401);
      await store.delete(key);
    } else if (
      !(await replace({
        ...row,
        ...(body.forget ? { device: "" } : {}),
        session: "",
        expires: 0,
      }))
    )
      return reply({}, 409);
    const out = respond(undefined, "");
    return body.erase || body.forget
      ? deviceCookie(out, row.profile.phone, "")
      : out;
  }
  if (r.method !== "PUT") return reply({}, 405);
  if (body.revision !== row.revision) return reply({}, 409);
  let profile: Member;
  try {
    profile = cleanMember({ ...body.profile, email: row.profile.email });
  } catch {
    return reply({}, 400);
  }
  const next = { ...row, profile, revision: crypto.randomUUID() };
  if (phone(row.profile.phone) !== phone(profile.phone)) {
    const out = await signIn(next);
    return out.ok ? deviceCookie(out, row.profile.phone, "") : out;
  }
  return (await replace(next)) ? respond(next) : reply({}, 409);
}
