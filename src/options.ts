import { MAX_PRODUCTS } from "./limits";
import type { Catalog, Product } from "./catalog";
export const labels = {
  accounts: "Cadastro e conta do cliente",
  favorites: "Favoritos",
  offers: "Vitrine de ofertas",
  promotions: "Promoções por quantidade e percentual",
  coupons: "Cupons",
  kits: "Kits e combos",
  banners: "Banners",
  recommend: "Recomendações",
  repeat: "Repetir pedido",
  hours: "Horários das lojas",
  calculator: "Duração da ração",
  compare: "Comparação por quilo",
  mascot: "Snoopy, mascote da loja",
  install: "Botão de instalação",
};
export type Feature = keyof typeof labels;
export type Schedule = string[];
export type Options = {
  enabled: Record<Feature, boolean>;
  accent: string;
  logo: string;
  image: string;
  title: string;
  description: string;
  notice: string;
  hours: Record<string, Schedule>;
  categoryOrder: string[];
  featured: string[];
};
export const days = [
  "Domingo",
  "Segunda",
  "Terça",
  "Quarta",
  "Quinta",
  "Sexta",
  "Sábado",
];
export function preferences(data: Catalog): Options {
  const o = data.options;
  const bad = (): never => {
    throw Error("Confira os horários e a personalização da loja.");
  };
  const string = (s: string | undefined, n: number) =>
    s === undefined ? "" : typeof s === "string" && s.length <= n ? s : bad();
  const img = (s?: string) =>
    !s
      ? ""
      : /^data:image\/webp;base64,[a-zA-Z0-9+/]+=*$/.test(s)
        ? string(s, 165000)
        : bad();
  const accent = string(o?.accent, 7);
  if (accent && !/^#[a-f0-9]{6}$/i.test(accent)) bad();
  const hours: Record<string, Schedule> = {};
  for (const store of data.stores || []) {
    const schedule = o?.hours?.[store.id];
    if (!schedule) continue;
    if (!Array.isArray(schedule) || schedule.length !== 7) bad();
    hours[store.id] = schedule.map((t) => {
      if (
        t === "" ||
        (typeof t === "string" &&
          /^([01]\d|2[0-3]):[0-5]\d-([01]\d|2[0-3]):[0-5]\d$/.test(t) &&
          t.slice(0, 5) < t.slice(6))
      )
        return t;
      return bad();
    });
  }
  const ids = (a?: string[]) =>
    a === undefined
      ? []
      : Array.isArray(a) && a.length <= MAX_PRODUCTS
        ? [...new Set(a.map((x) => string(x, 64)))]
        : bad();
  return {
    enabled: Object.fromEntries(
      Object.keys(labels).map((k) => [k, o?.enabled?.[k as Feature] !== false]),
    ) as Options["enabled"],
    accent,
    logo: img(o?.logo),
    image: img(o?.image),
    title: string(o?.title, 75),
    description: string(o?.description, 150),
    notice: string(o?.notice, 130),
    categoryOrder: ids(o?.categoryOrder),
    featured: ids(o?.featured).filter((id) =>
      data.products.some((p) => p.id === id),
    ),
    hours,
  };
}
export function configured(data: Catalog, o = preferences(data)): Catalog {
  const f = o.enabled;
  return {
    ...data,
    options: o,
    promotions: f.promotions ? data.promotions : [],
    coupons: f.coupons ? data.coupons : [],
    kits: f.kits ? data.kits : [],
    banners: f.banners ? data.banners : [],
  };
}
export function opening(s: Schedule, now = new Date()) {
  const local = now.toLocaleString("sv-SE", {
    timeZone: "America/Sao_Paulo",
    hourCycle: "h23",
  });
  const day = new Date(local.slice(0, 10) + "T12:00:00Z").getUTCDay(),
    time = local.slice(11, 16),
    slot = s[day];
  return {
    open: !!slot && slot.slice(0, 5) <= time && time < slot.slice(6),
    today: slot || "Fechada hoje",
  };
}
export function grams(p: Product) {
  if (p.kind === "granel" || p.saleUnit === "kg") return 1000;
  const match = p.pack
    .trim()
    .match(/^(\d+(?:[.,]\d+)?)\s*(kg|g|gramas?|quilos?)$/i);
  if (!match) return 0;
  return (
    Number(match[1].replace(",", ".")) * (/^(kg|q)/i.test(match[2]) ? 1000 : 1)
  );
}
