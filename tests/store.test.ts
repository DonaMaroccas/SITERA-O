import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { randomBytes } from "node:crypto";
import { BlobsServer } from "@netlify/blobs/server";
import { setEnvironmentContext } from "@netlify/blobs";
import { example } from "../src/demo";
import {
  validate,
  linesFor,
  total,
  lineTotal,
  gramsForBudget,
  pricing,
  matches,
  whatsapp,
  order,
  type Customer,
} from "../src/catalog";
import login from "../netlify/functions/login.mts";
import catalog from "../netlify/functions/catalog.mts";
import image from "../netlify/functions/image.mts";
test("catálogo, centavos e validação", () => {
  const list = validate(example).products;
  const lines = linesFor(list, {
    "p-0": 2,
    "p-1": 1,
    "p-deleted": 4,
  });
  assert.equal(lines.length, 2);
  assert.equal(total(lines), 37270);
  assert.equal(linesFor(list, { "p-6": 60 })[0].qty, 60);
  const bulk = list.find((p) => p.kind === "granel")!;
  assert.equal(lineTotal(bulk, 200), 398);
  assert.equal(lineTotal(bulk, 290), 577);
  assert.equal(lineTotal(bulk, 1005), 2000);
  assert.equal(gramsForBudget(bulk.price, 200), 100);
  assert.ok(lineTotal(bulk, gramsForBudget(bulk.price, 200)) <= 200);
  const mixedSachets = linesFor(list, { "p-4": 2, "p-5": 2 });
  assert.deepEqual(pricing(mixedSachets, example.sachetPromotion), {
    subtotal: 1376,
    discount: 376,
    total: 1000,
  });
  const fiveSachets = linesFor(list, { "p-4": 2, "p-5": 3 });
  assert.equal(pricing(fiveSachets, example.sachetPromotion).total, 1200);
  for (const update of [
    { price: -1 },
    { photo: "file:" },
    { before: 5 },
  ]) {
    assert.throws(() =>
      validate({ phone: "", products: [{ ...list[0], ...update }] }),
    );
  }
  assert.throws(() => validate({ ...example, phone: "000" }));
  assert.deepEqual(validate({ phone: "", products: [] }).sachetPromotion, {
    enabled: false,
    fourPrice: 1000,
    fivePrice: 1200,
  });
  const custom = validate({
    ...example,
    customCategories: [{ id: "c-premium", name: "Premium" }],
    brands: [],
    packs: [],
    products: [{ ...list[0], kind: "c-premium", brand: "Golden", pack: "15 kg" }],
  });
  assert.equal(custom.brands.includes("Golden"), true);
  assert.equal(custom.packs.includes("15 kg"), true);
  assert.equal(
    matches(custom.products[0], "golden", "c-premium", custom.customCategories, "Golden", "15 kg"),
    true,
  );
  assert.equal(validate({ ...example, categoryPhotos: { saches: "12" } }).categoryPhotos.saches, "12");
  assert.throws(() => validate({ ...example, categoryPhotos: { missing: "12" } }));
});
test("mensagem, entrega e retirada", () => {
  const c: Customer = {
    name: "Teste Cliente",
    phone: "11900000000",
    mode: "Entrega",
    street: "Rua A & B",
    number: "20",
    area: "Centro",
    city: "Niterói",
    more: "Ap 4",
    payment: "Pix",
    notes: "Olá + teste",
    changeFor: "",
  };
  const items = linesFor(example.products, { "p-0": 2 });
  const text = order(items, c, true);
  for (const part of [
    c.street,
    c.more,
    c.notes,
    "299,80",
    "2x",
    "Pix",
    "Teste Cliente",
  ])
    assert.ok(text.includes(part));
  assert.equal(new URL(whatsapp("", text)).searchParams.get("text"), text);
  assert.equal(new URL(whatsapp(c.phone, text)).searchParams.get("phone"), "55" + c.phone);
  assert.equal(new URL(whatsapp(c.phone, text)).searchParams.get("text"), text);
  assert.ok(
    !order(items, { ...c, mode: "Retirada na loja" }, false).includes(c.street),
  );
  const cash = order(items, { ...c, payment: "Dinheiro", changeFor: "200" }, false);
  assert.ok(cash.includes("💵 TROCO:\nTroco para R$ 200,00"));
  assert.ok(cash.includes("⚠️ ATENÇÃO — CONFIRMAÇÃO DO PEDIDO"));
  const promoText = order(
    linesFor(example.products, { "p-4": 2, "p-5": 2 }),
    c,
    false,
    example.sachetPromotion,
  );
  assert.ok(promoText.includes("Desconto/Cupom: R$ 3,76"));
  assert.ok(promoText.includes("Total estimado: R$ 10,00"));
});
test("Netlify local — login, sessão, alterações compartilhadas e concorrência", async () => {
  const dir = await mkdtemp(join(tmpdir(), "pets-test-"));
  const token = randomBytes(32).toString("hex");
  const server = new BlobsServer({ directory: dir, token });
  const { port } = await server.start();
  try {
    const url = "http://127.0.0.1:" + port;
    setEnvironmentContext({
      siteID: "shop",
      token,
      apiURL: url,
      edgeURL: url,
      uncachedEdgeURL: url,
    });
    const site = "https://loja.example";
    const request = (
      method: string,
      data?: unknown,
      cookie = "",
      origin = site,
    ) =>
      new Request(site + "/api/test", {
        method,
        body: data ? JSON.stringify(data) : undefined,
        headers: { origin, cookie, "content-type": "application/json" },
      });
    delete process.env.ADMIN_PASSWORD;
    assert.equal((await login(request("POST", {}))).status, 503);
    const password = randomBytes(20).toString("hex");
    process.env.ADMIN_PASSWORD = password;
    process.env.SESSION_SECRET = randomBytes(40).toString("hex");
    assert.equal((await login(request("POST", { password: "" }))).status, 401);
    const res = await login(request("POST", { password }));
    assert.equal(res.status, 200);
    const raw = res.headers.get("set-cookie")!;
    assert.ok(
      raw.includes("HttpOnly") &&
        raw.includes("Secure") &&
        raw.includes("SameSite=Strict"),
    );
    const cookie = raw.split(";")[0];
    const bytes = Uint8Array.from([
      82, 73, 70, 70, 8, 0, 0, 0, 87, 69, 66, 80, 118, 112, 56, 32,
    ]);
    const form = new FormData();
    form.set("file", new Blob([bytes], { type: "image/webp" }), "pet.webp");
    const uploaded = await image(
      new Request(site + "/api/image", {
        method: "POST",
        body: form,
        headers: { origin: site, cookie },
      }),
    );
    assert.equal(uploaded.status, 201);
    const imageKey = (await uploaded.json()).key;
    assert.match(imageKey, /^img-[0-9a-f-]{36}$/i);
    const served = await image(
      new Request(site + "/api/image?key=" + imageKey),
    );
    assert.equal(served.headers.get("content-type"), "image/webp");
    assert.deepEqual(new Uint8Array(await served.arrayBuffer()), bytes);
    const removedImage = await image(
      new Request(site + "/api/image?key=" + imageKey, {
        method: "DELETE",
        headers: { origin: site, cookie },
      }),
    );
    assert.equal(removedImage.status, 200);
    const change = { version: "", data: example };
    assert.equal((await catalog(request("PUT", change))).status, 403);
    assert.equal(
      (await catalog(request("PUT", change, cookie, "https://outra.example")))
        .status,
      403,
    );
    assert.equal(
      (
        await catalog(
          request("PUT", { version: "", data: { phone: "x" } }, cookie),
        )
      ).status,
      400,
    );
    const saved = await catalog(request("PUT", change, cookie));
    assert.equal(saved.status, 200);
    const view = await (await catalog(request("GET"))).json();
    assert.equal(view.admin, false);
    assert.ok(view.version);
    assert.equal(view.data.products.length, 13);
    assert.equal((await catalog(request("PUT", change, cookie))).status, 409);
    const newer = await catalog(
      request(
        "PUT",
        { version: view.version, data: { ...example, phone: "11900000000" } },
        cookie,
      ),
    );
    assert.equal(newer.status, 200);
    assert.equal(
      (await (await catalog(request("GET"))).json()).data.phone,
      "11900000000",
    );
    const logout = await login(request("DELETE", {}, cookie));
    assert.ok(logout.headers.get("set-cookie")?.includes("Max-Age=0"));
    delete process.env.SESSION_SECRET;
    assert.equal((await catalog(request("PUT", change, cookie))).status, 403);
  } finally {
    await server.stop();
    await rm(dir, { recursive: true, force: true });
  }
});
