import {
  isBulk,
  money,
  pricing,
  dealPrice,
  MAX_CART_QTY,
  linesFor,
  type Catalog,
  type Product,
  type Line,
  type Cart,
} from "./catalog";
export type Kit = { id: string; name: string; price: number; items: Cart };
export type Banner = {
  id: string;
  title: string;
  text: string;
  photo: string;
  target: string;
  start: number;
  end: number;
};
import { defaultClub } from "./loyalty";
export {
  defaultClub,
  clubEnabled,
  loyaltyBalance,
  type Loyalty,
} from "./loyalty";
export function salesData(data: Catalog, products: Product[]) {
  const fail = () => {
    throw Error("Confira os kits, banners e regras de fidelidade.");
  };
  const str = (s: string, n: number) => {
    if (typeof s !== "string" || s.length > n) fail();
    return s.trim();
  };
  const num = (x: number, max = 99999999, min = 1) => {
    if (!Number.isSafeInteger(x) || x < min || x > max) fail();
    return x;
  };
  const keys = new Set<string>();
  const key = (s: string, prefix: string) => {
    if (!new RegExp("^" + prefix + "-[a-z0-9-]{1,60}$").test(s) || keys.has(s))
      fail();
    keys.add(s);
    return s;
  };
  const kits = data.kits ?? [],
    banners = data.banners ?? [],
    club = data.club ?? defaultClub;
  if (
    !Array.isArray(kits) ||
    !Array.isArray(banners) ||
    kits.length > 80 ||
    banners.length > 20
  )
    fail();
  return {
    club: {
      spend: num(club.spend),
      goal: num(club.goal),
      reward: num(club.reward),
    },
    kits: kits.map((k) => {
      const id = key(k.id, "k"),
        name = str(k.name, 80),
        price = num(k.price);
      const pairs = Object.entries(k.items);
      if (!name || pairs.length < 2 || pairs.length > 20) fail();
      const items = Object.fromEntries(
        pairs.map(([id, n]) => {
          if (!products.some((p) => p.id === id)) fail();
          return [id, num(n, MAX_CART_QTY)];
        }),
      );
      return { id, name, price, items };
    }),
    banners: banners.map((b) => {
      const id = key(b.id, "b"),
        title = str(b.title, 80),
        text = str(b.text, 180),
        target = str(b.target, 90),
        photo = str(b.photo, 165000);
      const start = num(b.start, 253402300799999, 0),
        end = num(b.end, 253402300799999);
      if (
        !title ||
        start >= end ||
        (photo && !/^data:image\/webp;base64,[A-Za-z0-9+/]+=*$/.test(photo))
      )
        fail();
      if (
        !["offers", "kits"].includes(target) &&
        !products.some((p) => p.id === target) &&
        !target.startsWith("category:")
      )
        fail();
      return { id, title, text, target, photo, start, end };
    }),
  };
}
export function kitProducts(data: Catalog): Product[] {
  return (data.kits ?? []).flatMap((k) => {
    const lines = linesFor(data.products, k.items);
    if (!lines.length || lines.length !== Object.keys(k.items).length)
      return [];
    const first = lines[0].p;
    const description = lines
      .map(
        ({ p, qty }) =>
          qty +
          (isBulk(p) ? " g " : "× ") +
          [p.brand, p.name, p.pack].filter(Boolean).join(" "),
      )
      .join(" + ");
    const before = pricing(lines).total;
    if (k.price >= before) return [];
    return [
      {
        ...first,
        medicine: undefined,
        id: k.id,
        brand: "Kit",
        name: k.name,
        pack: lines.length + " produtos",
        flavor: "",
        age: "",
        porte: "",
        saleUnit: undefined,
        kind: "kits",
        pet: lines.every((l) => l.p.pet === first.pet) ? first.pet : "ambos",
        price: k.price,
        before,
        description,
        photo: lines.find((l) => l.p.photo)?.p.photo || "",
        offer: undefined,
        tiers: undefined,
      },
    ];
  });
}
export function suggestions(lines: Line[]) {
  const seen = new Set<string>();
  return lines.flatMap(({ p, qty }) => {
    if (!p.offer || seen.has(p.offer.productId)) return [];
    seen.add(p.offer.productId);
    const group = lines.filter(
      (l) => l.p.offer?.productId === p.offer!.productId,
    );
    const count = group.reduce((a, l) => a + l.qty, 0);
    const current = pricing(group);
    const targets = p
      .tiers!.map((t) => ({ t, add: t.units - (count % t.units) }))
      .filter((x) => x.add < x.t.units && x.add + qty <= MAX_CART_QTY)
      .sort((a, b) => a.add - b.add);
    return targets
      .flatMap(({ t, add }) => {
        const after = pricing(
          group.map((l) => (l.p.id === p.id ? { p, qty: qty + add } : l)),
        );
        if (after.discount <= current.discount) return [];
        return [
          {
            p,
            add,
            label:
              t.units +
              (isBulk(p) ? " g" : "") +
              " por " +
              money(dealPrice(t, p)),
            saving: after.discount - current.discount,
          },
        ];
      })
      .slice(0, 1);
  });
}
export function related(products: Product[], p: Product, bag: Cart) {
  const pair: Record<string, string[]> = {
    areias: ["acessorios", "saches"],
    racoes: ["petiscos", "saches"],
    saches: ["racoes", "areias"],
    higiene: ["higiene", "acessorios"],
  };
  const rank = (q: Product) =>
    (pair[p.kind]?.includes(q.kind) ? 4 : 0) +
    (p.pet === q.pet ? 2 : 0) +
    (q.offer ? 1 : 0);
  return products
    .filter(
      (q) =>
        !bag[q.id] &&
        q.id !== p.id &&
        !isBulk(q) &&
        !q.medicine &&
        (p.pet === "ambos" || q.pet === "ambos" || q.pet === p.pet),
    )
    .sort((a, b) => rank(b) - rank(a))
    .slice(0, 3);
}
