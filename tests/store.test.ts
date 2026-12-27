import feedback from "../netlify/functions/feedback.mts"
import leaflet from "../netlify/functions/leaflet.mts"
import {grams,opening,preferences,configured} from "../src/options";
import {accessId,cleanMember} from "../src/member";
import {postReward} from "../src/loyalty";
import memberApi from "../netlify/functions/member.mts";
import {emptyMember,emptyPet} from "../src/member";
import {kitProducts,suggestions,defaultClub,loyaltyBalance,clubEnabled} from "../src/sales";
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
  activeProducts,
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
test("Mimocat por produto, com sobras e sachês", () => {
  const p = activeProducts(example,0).find(p => p.id === "p-mimocat")!;
  for (const [qty, expected] of [[4, 2600], [5, 2750], [6, 3400], [10, 5500]]) {
    assert.equal(pricing([{ p, qty }]).total, expected);
  }
  const renamed = activeProducts({...example,products:[{...example.products.find(x=>x.id===p.id)!,brand:"Outra"}]},0);
  assert.equal(pricing(linesFor(renamed,{"p-mimocat":5})).total,2750);
  const removed = activeProducts({...example,promotions:[]},0);
  assert.equal(pricing(linesFor(removed,{"p-mimocat":5})).total,3250);
  const mixed = linesFor(activeProducts(example,0), { "p-mimocat": 5, "p-4": 4 });
  assert.equal(pricing(mixed).total, 3750);
});
test("catálogo, centavos e validação", () => {
  const list = activeProducts(validate(example),0);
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
  assert.deepEqual(pricing(mixedSachets), {
    subtotal: 1376,
    discount: 376,
    total: 1000,
  });
  const fiveSachets = linesFor(list, { "p-4": 2, "p-5": 3 });
  assert.equal(pricing(fiveSachets).total, 1200);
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
  assert.deepEqual(validate({phone:"",products:[]}).promotions,[]);
  const custom = validate({
    ...example,
    kits: [],
    promotions: [],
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
  const medText = order(linesFor(example.products, {"p-8":2, "b-8":1}), c, true);
  assert.match(medText, /2x .*Unidade · Comprimido/);
  assert.match(medText, /1x .*Caixa com 3 unidades/);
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
  const store = { id: "s-centro", name: "Unidade Centro", address: "Rua Modelo, 10" };
  const pickup = order(items, { ...c, mode: "Retirada na loja" }, false, "", undefined, store);
  assert.ok(pickup.includes(store.name) && pickup.includes(store.address));
  assert.ok(!order(items, c, false, "", undefined, store).includes(store.name));
  const cash = order(items, { ...c, payment: "Dinheiro", changeFor: "200" }, false);
  assert.ok(cash.includes("💵 TROCO:\nTroco para R$ 200,00"));
  assert.ok(cash.includes("Vocês têm esses produtos em estoque"));
  const promoText = order(
    linesFor(activeProducts(example,0), { "p-4": 2, "p-5": 2 }),
    c,
    false,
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
    const profile={...emptyMember,email:"teste@example.com",phone:"21999999999",name:"Cliente Teste"};
    const auth={email:profile.email,password:"Senha fictícia de teste"};
    assert.equal((await memberApi(request("PATCH",{email:profile.email,ref:"1",paid:100}))).status,403);
    const deviceProfile={...profile,email:"outro@example.com"};
    const created=await memberApi(request("POST",{...auth,email:deviceProfile.email,profile:deviceProfile,register:true}));
    const cookies=created.headers.getSetCookie().map(c=>c.split(";")[0]).join("; ");
    const phoneOnly={phone:"+55 (21) 99999-9999"};
    assert.equal((await memberApi(request("DELETE",{},cookies))).status,200);
    assert.equal((await memberApi(request("POST",phoneOnly))).status,401);
    assert.equal((await memberApi(request("POST",{phone:"11999999999"},cookies))).status,401);
    const trusted=await memberApi(request("POST",phoneOnly,cookies));
    assert.equal(trusted.status,200);
    assert.equal((await trusted.json()).profile.name,profile.name);
    const refreshed=trusted.headers.getSetCookie().map(c=>c.split(";")[0]).join("; ");
    assert.equal((await memberApi(request("DELETE",{forget:true},refreshed))).status,200);
    assert.equal((await memberApi(request("POST",phoneOnly,refreshed))).status,401);
    const registered=await memberApi(request("POST",{...auth,register:true,profile}));
    assert.equal(registered.status,200);
    const client=registered.headers.get("set-cookie")!.split(";")[0];
    const {revision}=await registered.json();
    assert.deepEqual(await (await memberApi(request("GET"))).json(),{});
    assert.equal((await memberApi(request("POST",{...auth,password:"Senha errada"}))).status,401);
    const edited={...profile,pets:[{...emptyPet,name:"Bento"}],likes:["p-0"]};
    assert.equal((await memberApi(request("PUT",{profile:edited,revision},client))).status,200);
    assert.equal((await memberApi(request("PUT",{profile,revision},client))).status,409);
    const loginAgain=await memberApi(request("POST",auth));
    assert.deepEqual((await loginAgain.json()).profile,edited);
    assert.deepEqual(await (await memberApi(request("GET",undefined,client))).json(),{});
    const second=loginAgain.headers.get("set-cookie")!.split(";")[0];
    assert.equal((await memberApi(request("DELETE",{erase:true,password:auth.password},second))).status,200);
    assert.equal((await memberApi(request("POST",auth))).status,401);
    delete process.env.ADMIN_PASSWORD;
    assert.equal((await login(request("POST", {}))).status, 503);
    const password = randomBytes(20).toString("hex");
    process.env.ADMIN_PASSWORD = password;
    const username = "admin-test";
    process.env.ADMIN_USERNAME = username;
    process.env.SESSION_SECRET = randomBytes(40).toString("hex");
    assert.equal((await login(request("POST", { username, password: "" }))).status, 401);
    const res = await login(request("POST", { username, password }));
    assert.equal(res.status, 200);
    const raw = res.headers.get("set-cookie")!;
    assert.ok(
      raw.includes("HttpOnly") &&
        raw.includes("Secure") &&
        raw.includes("SameSite=Strict"),
    );
    const cookie = raw.split(";")[0];
    const review={action:"review",product:"p-8",stars:4,text:"Produto teste"};
    assert.equal((await feedback(request("POST",review))).status,200);
    const reviews=async()=> (await (await feedback(new Request(site+"/api/feedback?product=p-8"))).json()).reviews;
    assert.equal((await reviews()).length,0);
    assert.equal((await feedback(request("GET"))).status,403);
    const report=async()=> (await feedback(request("GET",undefined,cookie))).json();
    const approval={action:"approve",id:(await report()).reviews[0].id};
    assert.equal((await feedback(request("POST",approval))).status,400);
    assert.equal((await feedback(request("POST",approval,cookie))).status,200);
    assert.equal((await reviews()).length,1);
    await feedback(request("POST",{action:"metrics",events:["view:p-8","miss:11999999999","miss:areia"]}));
    assert.deepEqual((await report()).counts,{"view:p-8":1,"miss:areia":1});
    const pdf=(key:string)=>leaflet(new Request(site+"/api/leaflet",{method:"POST",headers:{cookie:key,origin:site,"Content-Type":"application/pdf"},body:"%PDF-1.4 teste"}));
    assert.equal((await pdf("")).status,403);
    const file=await (await pdf(cookie)).json();
    assert.equal(await (await leaflet(new Request(site+"/api/leaflet?id="+file.id))).text(),"%PDF-1.4 teste");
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
    assert.equal(view.data.products.length, example.products.length);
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
    const medicine = example.products.find(p => p.medicine)!;
    const products = Array.from({length: 5000}, (_, i) => ({
      ...medicine, id: "p-med-" + i, name: "Medicamento " + i, photo: "",
    }));
    const version = (await newer.json()).version;
    const large = {version, data: {phone: "", products}};
    assert.equal((await catalog(request("PUT", large, cookie))).status, 200);
    const stored = await (await catalog(request("GET"))).json();
    assert.equal(stored.data.products.length, 5000);
    assert.equal(stored.data.products[4999].medicine.mode, medicine.medicine!.mode);
    products.push({...medicine, id: "p-extra"});
    assert.equal((await catalog(request("PUT", {...large, version:stored.version}, cookie))).status, 400);
    const logout = await login(request("DELETE", {}, cookie));
    assert.ok(logout.headers.get("set-cookie")?.includes("Max-Age=0"));
    delete process.env.SESSION_SECRET;
    assert.equal((await catalog(request("PUT", change, cookie))).status, 403);
  } finally {
    await server.stop();
    await rm(dir, { recursive: true, force: true });
  }
});

test("promoções programadas respeitam limites, quantidade e descontos anteriores", () => {
  const offer = {
    id: "pr-teste", name: "Semana do gato", productId: "p-mimocat",
    type: "price" as const, units: 5, value: 2500, start: 1000, end: 2000,
  };
  const catalog = validate({ ...example, promotions: [...example.promotions,offer] });
  const cost = (time: number) => pricing(linesFor(activeProducts(catalog, time), { "p-mimocat": 6 })).total;
  assert.equal(cost(999), 3400);
  assert.equal(cost(1000), 3150);
  assert.equal(cost(1999), 3150);
  assert.equal(cost(2000), 3400);
  const percent = { ...offer, type: "percent", units: 1, value: 20, id: "pr-percent" };
  assert.throws(() => validate({ ...example, promotions: [offer, percent] }), /período/);
  assert.throws(() => validate({ ...example, promotions: [{ ...offer, end: 999 }] }));
  const next = validate({ ...example, promotions: [offer, { ...percent, start: 2000, end: 3000 }] });
  assert.equal(pricing(linesFor(activeProducts(next, 2000), { "p-mimocat": 1 })).total, 520);
  assert.deepEqual(validate({ ...example, promotions: undefined }).promotions, []);
});

test("mistura sachês, combina faixas e mantém o preço da sobra a granel", () => {
  const rule = { ...example.promotions[0], id: "pr-extra", units: 3, value: 750 };
  const bulk = { ...rule, id: "pr-peso", productId: "p-12", units: 500, value: 800 };
  const data = validate({...example, promotions:[...example.promotions,rule,bulk]});
  const products = activeProducts(data, Date.now());
  assert.equal(pricing(linesFor(products, {"p-4":2,"p-5":5})).total,1750);
  assert.equal(pricing(linesFor(products, {"p-12":1200})).total,1998);
  assert.equal(pricing(linesFor(products, {"p-12":499})).total,993);
  assert.throws(()=>validate({...data,promotions:[...data.promotions,{...rule,id:"pr-other"}]}));
});
test("migra regras antigas sem recriar promoções excluídas", () => {
  const data = validate({...example, promotions:[], sachetPromotion:{enabled:true,fourPrice:920,fivePrice:1100}});
  assert.equal(data.promotions.length,3);
  assert.equal(pricing(linesFor(activeProducts(data,0),{"p-4":4})).total,920);
  assert.deepEqual(validate({...data,promotions:[]}).promotions,[]);
});

test("kits, avisos de oferta e simulação do clube inativo",()=>{
 const data=validate(example);
 const kit=kitProducts(data)[0];
 assert.equal(kit.price,7200);
 const reduced={...data,products:data.products.map(p=>p.id==="p-1"?{...p,price:6000}:p)};
 assert.equal(kitProducts(reduced).length,0);
 assert.match(kit.description,/2× Whiskas/);
 assert.equal(kitProducts({...data,kits:[]}).length,0);
 const hint=suggestions(linesFor(activeProducts(data,0),{"p-4":2,"p-5":1}))[0];
 assert.equal(hint.add,1);
 assert.ok(hint.saving>0);
 assert.equal(clubEnabled,false);
 assert.deepEqual(loyaltyBalance(defaultClub,30000,0),{points:300,credit:1000});
 assert.deepEqual(loyaltyBalance(defaultClub,30000,1),{points:0,credit:0});
});

test("fidelidade não duplica vendas e impede resgate sem saldo",()=>{
 const base={points:0,remainder:0,entries:[]};
 const paid=postReward(defaultClub,base,"123",30050);
 assert.equal(paid.points,300);
 assert.throws(()=>postReward(defaultClub,paid,"123",30050));
 const used=postReward(defaultClub,paid,"124",null);
 assert.equal(used.points,0);
 assert.equal(used.entries[1].benefit,1000);
 assert.throws(()=>postReward(defaultClub,used,"125",null));
});

test("cadastro rápido aceita nome simples e pet opcional com porte", async () => {
  const profile = {...emptyMember, name:"Ana", phone:"21999999999", email:await accessId(crypto.randomUUID())};
  assert.deepEqual(cleanMember(profile).pets, []);
  const pet = {...emptyPet,name:"Thor",size:"Médio",breed:"SRD"};
  assert.deepEqual(cleanMember({...profile,pets:[pet]}).pets, [pet]);
  assert.throws(()=>cleanMember({...profile,phone:"123"}));
});

test("vitrine, comparação e horários de Brasília",()=>{
 const o=preferences(example);
 o.enabled.kits=false;
 o.enabled.promotions=false;
 const data=configured(example,o);
 assert.equal(data.kits?.length,0);
 assert.equal(data.promotions.length,0);
 assert.ok(example.promotions.length);
 const week=["","09:00-18:00","","","","",""];
 assert.equal(opening(week,new Date("2026-01-05T12:00Z")).open,true);
 assert.equal(opening(week,new Date("2026-01-05T21:00Z")).open,false);
 assert.equal(grams({...example.products[1],pack:"1,5 kg"}),1500);
 assert.equal(grams({...example.products[1],pack:"85g"}),85);
 assert.equal(grams({...example.products[1],pack:"200 ml"}),0);
});
test("medicamento por unidade, caixa ou ambas", () => {
  const p = validate(example).products.find(p=>p.medicine)!;
  const m = p.medicine!;
  const cart = {[p.id]:2, ["b-"+p.id.slice(2)]:1};
  const lines = linesFor([p],cart);
  assert.equal(pricing(lines).total, 30970);
  assert.match(lines[0].p.pack,/Unidade/);
  assert.match(lines[1].p.pack,/Caixa com 3 unidades/);
  for (const mode of ["caixa","unidade"] as const) {
    const single = linesFor([{...p,medicine:{...m,mode}}],cart);
    assert.equal(single.length,1);
    assert.equal(single[0].p.price,p.price);
  }
  for (const change of [{count:0},{count:1.5},{boxPrice:0}])
    assert.throws(()=>validate({...example,products:[{...p,medicine:{...m,...change}}]}));
});
test("período de banner e dados adicionais do catálogo",()=>{
 const b={id:"b-inverno",title:"Inverno",text:"",photo:"",target:"offers",start:123,end:456};
 const data=validate({...example,banners:[b]});
 assert.equal(data.banners?.[0].end,456);
 assert.throws(()=>validate({...example,banners:[{...b,start:456}]}));
 assert.equal(data.products.find(p=>p.medicine)?.medicine?.group,"Antiparasitários");
});

import {occasion,mood} from "../src/mascotLife"
test("Figurinos por data e humor do mascote",()=>{
  for(const [day,outfit] of [["2026-02-17",10],["2027-02-09",10],["2026-06-24",9],["2026-10-31",8],["2026-12-25",3],["2026-09-07",-1]] as const)
    assert.equal(occasion(day),outfit)
  assert.equal(mood(1,4),"Empolgado")
  assert.equal(mood(9,0),"Triste")
  assert.equal(mood(12,0),"Radiante")
  assert.equal(mood(5,1),"Sonolento")
})
