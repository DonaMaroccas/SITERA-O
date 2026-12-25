export const categories = {
  caes: "Cães",
  gatos: "Gatos",
  racoes: "Rações",
  granel: "A granel",
  saches: "Sachês",
  petiscos: "Petiscos",
  areias: "Areias",
  higiene: "Higiene",
  farmacia: "Farmácia",
  acessorios: "Acessórios",
  outros: "Outros",
} as const;
export type Category = keyof typeof categories | string;
export type Type = string;
export type CategoryOption = { id: string; name: string };
export type StoreLocation = { id: string; name: string; address: string; embedUrl?: string };
export type GeoPoint = { lat: number; lng: number };
export type DeliveryRate = { id: string; radiusMeters: number; feeCents: number };
export type Product = {
  id: string;
  name: string;
  brand: string;
  pack: string;
  flavor: string;
  porte: string;
  age: string;
  kind: Type;
  saleUnit?: "kg";
  pet: "caes" | "gatos" | "ambos";
  price: number;
  before: number;
  photo: string;
  description: string;
};
export type SachetPromotion = {
  enabled: boolean;
  fourPrice: number;
  fivePrice: number;
};
export type Coupon = {
  id: string;
  code: string;
  type: "percent" | "fixed";
  value: number;
  startsAt: string;
  expiresAt: string;
  enabled: boolean;
};
export type Catalog = {
  phone: string;
  products: Product[];
  sachetPromotion: SachetPromotion;
  coupons: Coupon[];
  customCategories: CategoryOption[];
  hiddenCategories: string[];
  categoryNames: Record<string, string>;
  categoryPhotos: Record<string, string>;
  brands: string[];
  packs: string[];
  flavors: string[];
  portes: string[];
  ages: string[];
  stores: StoreLocation[];
  googleMapsKey: string;
  deliveryCenter: GeoPoint | null;
  deliveryRates: DeliveryRate[];
};
export type Snapshot = { data: Catalog; version: string; admin: boolean };
export type Cart = Record<string, number>;
export const MAX_CART_QTY = 99999;
export type Line = { p: Product; qty: number };
export type Customer = {
  name: string;
  phone: string;
  mode: "Entrega" | "Retirada na loja";
  street: string;
  number: string;
  area: string;
  city: string;
  more: string;
  notes: string;
  payment: string;
  changeFor: string;
};
export const digits = (s: string) => s.replace(/\D/g, "");
export function deliveryZoneFor(center: GeoPoint, zones: DeliveryRate[], point: GeoPoint) {
  const rad = (degrees: number) => degrees * Math.PI / 180;
  const dLat = rad(point.lat - center.lat);
  const dLng = rad(point.lng - center.lng);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(rad(center.lat)) * Math.cos(rad(point.lat)) * Math.sin(dLng / 2) ** 2;
  const distance = 6371000 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const zone = [...zones].sort((left, right) => left.radiusMeters - right.radiusMeters).find((item) => distance <= item.radiusMeters);
  return { zone, distanceMeters: Math.round(distance) };
}
export function phone(s: string) {
  const n = digits(s);
  return n.startsWith("55") && n.length > 11 ? n.slice(2) : n;
}
export function pretty(s: string) {
  const n = phone(s),
    t = n.slice(2);
  return n.length < 3
    ? n
    : "(" +
        n.slice(0, 2) +
        ") " +
        (t.length < 5 ? t : t.slice(0, -4) + "-" + t.slice(-4));
}
export const validPhone = (s: string) =>
  /^[1-9]\d(?:[2-5]\d{7}|9\d{8})$/.test(s);
export const money = (cents: number) =>
  (cents / 100)
    .toLocaleString("pt-BR", { style: "currency", currency: "BRL" })
    .replace(/\u00a0/g, " ");
export const normalize = (s: string) =>
  s
    .trim()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
export const isCategory = (
  s: unknown,
  custom: CategoryOption[] = [],
  hidden: string[] = [],
): s is Category =>
  typeof s === "string" &&
  ((!hidden.includes(s) && Object.hasOwn(categories, s)) ||
    custom.some((item) => item.id === s));
export const categoryLabel = (key: string, custom: CategoryOption[] = [], names: Record<string, string> = {}) =>
  names[key] || categories[key as keyof typeof categories] ||
  custom.find((item) => item.id === key)?.name ||
  key;
export const matches = (
  p: Product,
  q: string,
  cat?: Category,
  custom: CategoryOption[] = [],
  brand?: string,
  pack?: string,
) => {
  const kindName = categoryLabel(p.kind, custom);
  const text = normalize(
    [
      p.name,
      p.pack,
      p.brand,
      kindName,
      p.pet !== "gatos" ? "cães cachorro cão" : "",
      p.pet !== "caes" ? "gatos gato" : "",
    ].join(" "),
  );
  return (
    (!cat ||
      p.kind === cat ||
      p.pet === cat ||
      (p.pet === "ambos" && (cat === "caes" || cat === "gatos"))) &&
    normalize(q)
      .split(/\s+/)
      .every((part) => text.includes(part)) &&
    (!brand || p.brand === brand) &&
    (!pack || p.pack === pack)
  );
};
export const total = (lines: Line[]) =>
  lines.reduce((a, { p, qty }) => a + lineTotal(p, qty), 0);
export function sachetDiscount(
  lines: Line[],
  promo?: SachetPromotion,
): number {
  if (!promo?.enabled) return 0;
  const sachets = lines
    .filter(({ p, qty }) => p.kind === "saches" && qty > 0)
    .sort((a, b) => b.p.price - a.p.price);
  const segments: { end: number; value: number; price: number }[] = [];
  let count = 0;
  let value = 0;
  for (const { p, qty } of sachets) {
    count += qty;
    value += p.price * qty;
    segments.push({ end: count, value, price: p.price });
  }
  if (count < 4) return 0;
  const valueOf = (units: number) => {
    let low = 0;
    let high = segments.length - 1;
    while (low < high) {
      const mid = (low + high) >> 1;
      if (segments[mid].end >= units) high = mid;
      else low = mid + 1;
    }
    const segment = segments[low];
    const beforeCount = low ? segments[low - 1].end : 0;
    const beforeValue = low ? segments[low - 1].value : 0;
    return beforeValue + (units - beforeCount) * segment.price;
  };
  const dealCost = (units: number) => {
    const minFives = units % 4;
    let maxFives = Math.floor(units / 5);
    maxFives -= (maxFives - minFives + 4) % 4;
    if (maxFives < minFives) return Infinity;
    const useFives = promo.fivePrice * 4 < promo.fourPrice * 5;
    const fives = useFives ? maxFives : minFives;
    const fours = (units - fives * 5) / 4;
    return fours * promo.fourPrice + fives * promo.fivePrice;
  };
  let best = 0;
  for (let i = 0; i < segments.length; i++) {
    const start = i ? segments[i - 1].end + 1 : 1;
    const end = segments[i].end;
    for (let remainder = 0; remainder < 20; remainder++) {
      const first = start + ((remainder - (start % 20) + 20) % 20);
      const last = end - ((end - remainder + 20) % 20);
      for (const units of first === last ? [first] : [first, last]) {
        if (units < 4 || units > end) continue;
        const cost = dealCost(units);
        if (Number.isFinite(cost))
          best = Math.max(best, valueOf(units) - cost);
      }
    }
  }
  return Math.max(0, Math.round(best));
}
export const pricing = (lines: Line[], promo?: SachetPromotion) => {
  const subtotal = total(lines);
  const discount = Math.min(subtotal, sachetDiscount(lines, promo));
  return { subtotal, discount, total: subtotal - discount };
};
export const lineTotal = (p: Product, qty: number) =>
  isBulk(p) ? Math.round((p.price * qty) / 1000) : p.price * qty;
export const gramsForBudget = (pricePerKg: number, budgetCents: number) =>
  Math.floor((budgetCents * 1000) / pricePerKg);
export const isBulk = (p: Product) => p.kind === "granel" || p.saleUnit === "kg";
export function linesFor(products: Product[], cart: Cart): Line[] {
  return products
    .map((p) => ({
      p,
      qty: Math.min(
        MAX_CART_QTY,
        Number.isSafeInteger(cart[p.id]) && cart[p.id] > 0 ? cart[p.id] : 0,
      ),
    }))
    .filter((l) => l.qty > 0);
}
export function order(
  lines: Line[],
  c: Customer,
  demo: boolean,
  promo?: SachetPromotion,
  deliveryMessage?: string,
  coupon?: { code: string; discount: number },
) {
  const { subtotal, discount } = pricing(lines, promo);
  const address = [
    c.street.trim(),
    c.number.trim(),
    c.area.trim(),
    c.city.trim(),
  ].filter(Boolean).join(", ");
  return [
    demo ? "*TESTE — pedido de demonstração*" : "",
    "🐾 NOVO PEDIDO — MERCADO 2 PETS",
    "",
    "👤 DADOS DO CLIENTE",
    "Nome: " + c.name.trim(),
    "Telefone: " + pretty(c.phone),
    "",
    "📦 PRODUTOS SOLICITADOS",
    ...lines.map(
      ({ p, qty }) =>
        "* " +
        (isBulk(p) ? qty + " g de " : qty + "x ") +
        [p.brand, p.name, p.pack].filter(Boolean).join(" ") +
        " — " +
        (isBulk(p)
          ? money(lineTotal(p, qty))
          : money(p.price) + (qty > 1 ? " cada" : "")),
    ),
    "",
    "💰 RESUMO DO PEDIDO",
    "Subtotal: " + money(subtotal),
    ...(discount + (coupon?.discount || 0) > 0
      ? ["Desconto/Cupom: " + money(discount + (coupon?.discount || 0))]
      : []),
    ...(coupon?.discount ? [`Cupom aplicado (${coupon.code}): -${money(coupon.discount)}`] : []),
    "Entrega: " + (c.mode === "Entrega" ? "A confirmar" : money(0)),
    ...(c.mode === "Entrega" && deliveryMessage ? ["Pedido mínimo para entrega: " + deliveryMessage] : []),
    "Total estimado: " + money(subtotal - discount - (coupon?.discount || 0)),
    "",
    "🚚 FORMA DE RECEBIMENTO:",
    c.mode === "Entrega" ? "Entrega em casa" : "Retirada na loja",
    ...(c.mode === "Entrega"
      ? [
          "",
          "📍 ENDEREÇO:",
          address,
          ...(c.more.trim() ? ["Referência: " + c.more.trim()] : []),
        ]
      : []),
    "",
    "💳 FORMA DE PAGAMENTO:",
    c.payment,
    ...(c.payment === "Dinheiro" && c.changeFor.trim()
      ? ["", "💵 TROCO:", "Troco para " + money(Math.round(Number(c.changeFor) * 100))]
      : []),
    ...(c.notes.trim() ? ["", "📝 OBSERVAÇÕES:", c.notes.trim()] : []),
    "",
    "⚠️ ATENÇÃO — CONFIRMAÇÃO DO PEDIDO",
    "Por favor, confirme a disponibilidade dos produtos e me ajude a finalizar o pedido.",
    "",
    "Aguardo a confirmação do Mercado 2 Pets!",
    "",
    "Obrigado! 🐶🐱",
  ]
    .join("\n")
    .trim();
}
export function couponDiscount(coupons: Coupon[], enteredCode: string, subtotal: number): { coupon: Coupon; discount: number } | { error: string } {
  const code = enteredCode.trim().toLocaleUpperCase("pt-BR");
  if (!code) return { error: "Digite o cupom." } as const;
  const coupon = coupons.find((item) => item.code.toLocaleUpperCase("pt-BR") === code);
  if (!coupon || !coupon.enabled) return { error: "Cupom não encontrado ou indisponível." } as const;
  const today = new Date().toLocaleDateString("sv-SE");
  if (today < coupon.startsAt || today > coupon.expiresAt)
    return { error: "Este cupom está fora do prazo de validade." } as const;
  const discount = coupon.type === "percent"
    ? Math.round((subtotal * coupon.value) / 100)
    : Math.min(subtotal, coupon.value);
  if (discount <= 0) return { error: "Adicione produtos ao carrinho para usar este cupom." } as const;
  return { coupon, discount } as const;
}
export const whatsapp = (dest: string, message: string) => {
  const params = new URLSearchParams({ text: message });
  if (dest) params.set("phone", "55" + dest);
  return "https://web.whatsapp.com/send?" + params.toString();
};
export function validate(value: unknown): Catalog {
  const err = () => {
    throw new Error(
      "Confira os dados do catálogo, incluindo produtos, categorias e preços.",
    );
  };
  const str = (s: unknown, max: number, required = false) => {
    if (typeof s !== "string" || s.length > max || (required && !s.trim()))
      return err();
    return s.trim();
  };
  const num = (s: unknown, max: number, min = 0) => {
    if (typeof s !== "number" || !Number.isSafeInteger(s) || s < min || s > max)
      return err();
    return s;
  };
  const input = value as Catalog;
  const phone = str(input?.phone, 11);
  if (!input || !Array.isArray(input.products) || input.products.length > 500)
    return err();
  const customInput = input.customCategories ?? [];
  if (!Array.isArray(customInput) || customInput.length > 100) return err();
  const categoryIds = new Set<string>();
  const categoryNameSet = new Set(Object.values(categories).map(normalize));
  const customCategories = customInput.map((item) => {
    const id = str(item?.id, 64, true);
    const name = str(item?.name, 40, true);
    const key = normalize(name);
    if (
      !/^c-[a-z0-9-]+$/.test(id) ||
      Object.hasOwn(categories, id) ||
      categoryIds.has(id) ||
      categoryNameSet.has(key)
    )
      return err();
    categoryIds.add(id);
    categoryNameSet.add(key);
    return { id, name };
  });
  const hiddenCategories = input.hiddenCategories ?? [];
  if (
    !Array.isArray(hiddenCategories) ||
    new Set(hiddenCategories).size !== hiddenCategories.length ||
    hiddenCategories.some(
      (id) =>
        typeof id !== "string" ||
        !Object.hasOwn(categories, id),
    )
  )
    return err();
  const categoryPhotos = input.categoryPhotos ?? {};
  const categoryNamesInput = input.categoryNames ?? {};
  if (!categoryNamesInput || typeof categoryNamesInput !== "object" || Array.isArray(categoryNamesInput) || Object.keys(categoryNamesInput).some((id) => !Object.hasOwn(categories, id))) return err();
  const categoryNames: Record<string, string> = {};
  for (const [id, value] of Object.entries(categoryNamesInput)) {
    const name = str(value, 40, true);
    if (normalize(name) === normalize(categories[id as keyof typeof categories])) return err();
    categoryNames[id] = name;
  }
  if (
    !categoryPhotos ||
    typeof categoryPhotos !== "object" ||
    Array.isArray(categoryPhotos) ||
    Object.keys(categoryPhotos).length > 120
  )
    return err();
  const cleanCategoryPhotos: Record<string, string> = {};
  for (const [id, value] of Object.entries(categoryPhotos)) {
    if (!isCategory(id, customCategories, hiddenCategories)) return err();
    const photo = str(value, 160000);
    if (
      photo &&
      !/^(?:[0-9]|1[0-5])$/.test(photo) &&
      !/^data:image\/webp;base64,[\w+/]+=*$/.test(photo) &&
      !/^img-[0-9a-f-]{36}$/i.test(photo)
    )
      return err();
    if (photo) cleanCategoryPhotos[id] = photo;
  }
  if (phone && !validPhone(phone))
    throw new Error("O telefone do WhatsApp da loja está inválido. Corrija-o nas configurações antes de salvar o catálogo.");
  const ids = new Set();
  const bulkCategory = (kind: string) => kind === "granel" || customCategories.some((item) => item.id === kind && ["granel", "a granel"].includes(normalize(item.name)));
  const products = input.products.map((p) => {
    const id = str(p?.id, 64, true);
    if (!/^p-[a-z0-9-]+$/.test(id) || ids.has(id)) return err();
    ids.add(id);
    const price = num(p.price, 99999999, 1),
      before = num(p.before, 99999999);
    const photo = str(p.photo, 160000);
    if (
      (before && before <= price) ||
      !isCategory(p.kind, customCategories, hiddenCategories) ||
      !["ambos", "gatos", "caes"].includes(p.pet) ||
      ["caes", "gatos"].includes(p.kind)
    )
      return err();
    if (
      photo &&
      !/^(?:[0-9]|1[0-5])$/.test(photo) &&
      !/^data:image\/webp;base64,[\w+/]+=*$/.test(photo) &&
      !/^img-[0-9a-f-]{36}$/i.test(photo)
    )
      return err();
    return {
      id,
    price,
      before,
      photo,
      pet: p.pet,
      kind: p.kind,
      ...(bulkCategory(p.kind) || p.saleUnit === "kg" ? { saleUnit: "kg" as const } : {}),
      name: str(p.name, 90, true),
      brand: str(p.brand, 40),
      pack: str(p.pack, 32),
      flavor: str(p.flavor ?? "", 40),
      porte: str(p.porte ?? "", 32),
      age: str(p.age ?? "", 32),
      description: str(p.description, 420),
    };
  });
  const promo = input?.sachetPromotion ?? {
    enabled: false,
    fourPrice: 1000,
    fivePrice: 1200,
  };
  if (
    typeof promo.enabled !== "boolean" ||
    !Number.isSafeInteger(promo.fourPrice) ||
    promo.fourPrice < 1 ||
    promo.fourPrice > 99999999 ||
    !Number.isSafeInteger(promo.fivePrice) ||
    promo.fivePrice < 1 ||
    promo.fivePrice > 99999999
  )
    return err();
  const couponsInput = input?.coupons ?? [];
  if (!Array.isArray(couponsInput) || couponsInput.length > 100) return err();
  const couponIds = new Set<string>();
  const couponCodes = new Set<string>();
  const coupons = couponsInput.map((item) => {
    const id = str(item?.id, 64, true);
    const code = str(item?.code, 24, true).toLocaleUpperCase("pt-BR");
    const type = item?.type;
    const value = num(item?.value, type === "percent" ? 100 : 99999999, 1);
    const startsAt = str(item?.startsAt, 10, true);
    const expiresAt = str(item?.expiresAt, 10, true);
    if (!/^cp-[a-z0-9-]+$/.test(id) || couponIds.has(id) || !/^[A-Z0-9_-]{3,24}$/.test(code) || couponCodes.has(code) || !["percent", "fixed"].includes(type) || !/^\d{4}-\d{2}-\d{2}$/.test(startsAt) || !/^\d{4}-\d{2}-\d{2}$/.test(expiresAt) || startsAt > expiresAt || typeof item?.enabled !== "boolean") return err();
    couponIds.add(id);
    couponCodes.add(code);
    return { id, code, type: type as Coupon["type"], value, startsAt, expiresAt, enabled: item.enabled };
  });
  const values = (saved: unknown, max: number, current: string[]) => {
    if (saved !== undefined && (!Array.isArray(saved) || saved.length > 100))
      return err();
    const result: string[] = [];
    const seen = new Set<string>();
    for (const value of [...(Array.isArray(saved) ? saved : []), ...current]) {
      const name = str(value, max, true);
      const key = normalize(name);
      if (!seen.has(key)) {
        seen.add(key);
        result.push(name);
      }
    }
    return result;
  };
  const brands = values(input.brands, 40, products.map((p) => p.brand).filter(Boolean));
  const packs = values(input.packs, 32, products.map((p) => p.pack).filter(Boolean));
  const flavors = values(input.flavors, 40, products.map((p) => p.flavor).filter(Boolean));
  const portes = values(input.portes, 32, products.map((p) => p.porte).filter(Boolean));
  const ages = values(input.ages, 32, products.map((p) => p.age).filter(Boolean));
  const storesInput = input.stores ?? [];
  if (!Array.isArray(storesInput) || storesInput.length > 100) return err();
  const storeIds = new Set<string>();
  const stores = storesInput.map((store) => {
    const id = str(store?.id, 64, true);
    if (!/^s-[a-z0-9-]+$/.test(id) || storeIds.has(id)) return err();
    storeIds.add(id);
    const embedUrl = str(store?.embedUrl ?? "", 2000);
    if (embedUrl) {
      try {
        const url = new URL(embedUrl);
        if (url.protocol !== "https:" || !["google.com", "www.google.com"].includes(url.hostname) || !url.pathname.startsWith("/maps/embed")) return err();
      } catch { return err(); }
    }
    return {
      id,
      name: str(store?.name, 60, true),
      address: str(store?.address, 240, true),
      ...(embedUrl ? { embedUrl } : {}),
    };
  });
  const googleMapsKey = str(input.googleMapsKey ?? "", 200);
  const centerInput = input.deliveryCenter ?? null;
  let deliveryCenter: GeoPoint | null = null;
  if (centerInput !== null) {
    if (!centerInput || typeof centerInput !== "object" || !Number.isFinite(centerInput.lat) || !Number.isFinite(centerInput.lng) || centerInput.lat < -90 || centerInput.lat > 90 || centerInput.lng < -180 || centerInput.lng > 180) return err();
    deliveryCenter = { lat: centerInput.lat, lng: centerInput.lng };
  }
  const zonesInput = input.deliveryRates ?? [];
  if (!Array.isArray(zonesInput) || zonesInput.length > 30) return err();
  const zoneIds = new Set<string>();
  const deliveryRates = zonesInput.map((zone) => {
    const id = str(zone?.id, 64, true);
    if (!/^z-[a-z0-9-]+$/.test(id) || zoneIds.has(id)) return err();
    zoneIds.add(id);
    return { id, radiusMeters: num(zone.radiusMeters, 100000, 1), feeCents: num(zone.feeCents, 99999999) };
  });
  const result = {
    phone,
    products,
    customCategories,
    hiddenCategories,
    categoryNames,
    categoryPhotos: cleanCategoryPhotos,
    brands,
    packs,
    flavors,
    portes,
    ages,
    stores,
    googleMapsKey,
    deliveryCenter,
    deliveryRates,
    sachetPromotion: {
      enabled: promo.enabled,
      fourPrice: promo.fourPrice,
      fivePrice: promo.fivePrice,
    },
    coupons,
  };
  if (new TextEncoder().encode(JSON.stringify(result)).length > 3000000)
    throw new Error(
      "Catálogo cheio. Reduza a quantidade de fotos para salvar.",
    );
  return result;
}
