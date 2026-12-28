import { MAX_PRODUCTS, PRODUCT_LIMIT_LABEL } from "./limits";
import { preferences, type Options } from "./options";
import { salesData, type Kit, type Banner, type Loyalty } from "./sales";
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
export type StoreLocation = {
  id: string;
  name: string;
  address: string;
  embedUrl?: string;
};
export type GeoPoint = { lat: number; lng: number };
export type DeliveryRate = {
  id: string;
  radiusMeters: number;
  feeCents: number;
};
export type Promotion = {
  id: string;
  productId: string;
  name: string;
  start: number;
  end: number;
  units: number;
  type: "percent" | "price";
  value: number;
};
export const medicineFields = {
  group: "Tipo de medicamento",
  ingredient: "Princípio ativo",
  strength: "Concentração",
  form: "Forma farmacêutica",
  weight: "Faixa de peso",
  care: "Cuidados e restrições",
};
export const medicineKeys = Object.keys(medicineFields) as Array<
  keyof typeof medicineFields
>;
export type Medicine = Record<keyof typeof medicineFields, string> & {
  pdf?: string;
  mode: "unidade" | "caixa" | "ambos";
  count: number;
  boxPrice: number;
};
export type Product = {
  composition?: string;
  benefits?: string;
  medicine?: Medicine;
  offer?: Promotion;
  tiers?: Promotion[];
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
  createdAt?: number;
  hidden?: boolean;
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
  options?: Options;
  kits?: Kit[];
  banners?: Banner[];
  club?: Loyalty;
  phone: string;
  products: Product[];

  promotions: Promotion[];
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
export function deliveryZoneFor(
  center: GeoPoint,
  zones: DeliveryRate[],
  point: GeoPoint,
) {
  const rad = (degrees: number) => (degrees * Math.PI) / 180;
  const dLat = rad(point.lat - center.lat);
  const dLng = rad(point.lng - center.lng);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(rad(center.lat)) *
      Math.cos(rad(point.lat)) *
      Math.sin(dLng / 2) ** 2;
  const distance = 6371000 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const zone = [...zones]
    .sort((left, right) => left.radiusMeters - right.radiusMeters)
    .find((item) => distance <= item.radiusMeters);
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
export const categoryLabel = (
  key: string,
  custom: CategoryOption[] = [],
  names: Record<string, string> = {},
) =>
  names[key] ||
  categories[key as keyof typeof categories] ||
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
      p.medicine?.group,
      p.medicine?.ingredient,
      p.medicine?.strength,
      p.medicine?.form,
      kindName,
      p.pet !== "gatos" ? "cães cachorro cão" : "",
      p.pet !== "caes" ? "gatos gato" : "",
    ].join(" "),
  );
  const queryParts = normalize(q).split(/\s+/).filter(Boolean);
  const words = text.split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  const close = (a: string, b: string) => {
    if (Math.abs(a.length - b.length) > 1) return false;
    let i = 0, j = 0, edits = 0;
    while (i < a.length && j < b.length) {
      if (a[i] === b[j]) { i++; j++; continue; }
      if (++edits > 1) return false;
      if (a.length >= b.length) i++;
      if (b.length >= a.length) j++;
    }
    return edits + (i < a.length || j < b.length ? 1 : 0) <= 1;
  };
  return (
    (!cat ||
      p.kind === cat ||
      p.pet === cat ||
      (p.pet === "ambos" && (cat === "caes" || cat === "gatos"))) &&
    queryParts.every((part) => text.includes(part) || (part.length >= 4 && words.some((word) => close(part, word)))) &&
    (!brand || p.brand === brand) &&
    (!pack || p.pack === pack)
  );
};
export const total = (lines: Line[]) =>
  lines.reduce((a, { p, qty }) => a + lineTotal(p, qty), 0);
export const FOREVER = 253402300799999;
export const SACHETS = "saches";
export function overlaps(a: Promotion, b: Promotion) {
  return (
    a.productId === b.productId &&
    a.start < b.end &&
    b.start < a.end &&
    (a.end === FOREVER) === (b.end === FOREVER) &&
    (a.units === b.units || a.type === "percent" || b.type === "percent")
  );
}

export function activeProducts(data: Catalog, now: number): Product[] {
  const active = data.promotions.filter((o) => o.start <= now && now < o.end);
  return data.products.map((p) => {
    let tiers = active.filter(
      (o) => o.productId === p.id && dealPrice(o, p) < lineTotal(p, o.units),
    );
    if (!tiers.length && !isBulk(p) && p.kind === SACHETS)
      tiers = active.filter((o) => o.productId === SACHETS);
    if (tiers.some((o) => o.end !== FOREVER))
      tiers = tiers.filter((o) => o.end !== FOREVER);
    if (!tiers.length) return p;
    tiers.sort((a, b) => a.units - b.units);
    return { ...p, tiers, offer: tiers[0] };
  });
}
export function dealPrice(o: Promotion, p: Product) {
  return o.type === "percent"
    ? Math.max(1, Math.round((p.price * (100 - o.value)) / 100))
    : o.value;
}
export function brTime(ms: number) {
  return new Date(ms).toLocaleString("pt-BR", {
    timeZone: "America/Sao_Paulo",
    dateStyle: "short",
    timeStyle: "short",
  });
}
export function dealLabel(p: Product) {
  return (p.tiers ?? [])
    .map((o) => {
      const price =
        (isBulk(p)
          ? o.units + " g por "
          : o.units > 1
            ? o.units + " por "
            : "") + money(dealPrice(o, p));
      const percent = o.type === "percent" ? o.value + "% OFF · " : "";
      const until = o.end === FOREVER ? "" : " · até " + brTime(o.end);
      return [o.name, percent + price + until].filter(Boolean).join(" · ");
    })
    .join(" / ");
}

// Apply complete bundles to the most expensive units first. The remaining
// units keep their regular prices. Only the last maxBundle costs are needed.
function savings(group: Line[]) {
  const tiers = group[0].p.tiers!;
  const count = group.reduce((sum, l) => sum + l.qty, 0);
  const deals = tiers
    .filter((t) => t.units <= count)
    .map((t) => ({
      units: t.units,
      price: dealPrice(t, group[0].p),
    }));
  if (!deals.length) return 0;
  if (group.length === 1 && deals.length === 1) {
    const { units, price } = deals[0];
    return Math.max(
      0,
      lineTotal(group[0].p, count) -
        lineTotal(group[0].p, count % units) -
        Math.floor(count / units) * price,
    );
  }
  const size = Math.max(...deals.map((t) => t.units)) + 1;
  const costs = new Float64Array(size);
  let units = 0,
    regular = 0,
    best = 0;
  for (const { p, qty } of group.sort((a, b) => b.p.price - a.p.price)) {
    for (let i = 0; i < qty; i++) {
      units++;
      regular = isBulk(p)
        ? lineTotal(p, count) - lineTotal(p, count - units)
        : regular + p.price;
      let cost = Infinity;
      for (const d of deals) {
        if (d.units <= units)
          cost = Math.min(cost, costs[(units - d.units) % size] + d.price);
      }
      costs[units % size] = cost;
      best = Math.max(best, regular - cost);
    }
  }
  return best;
}
function discounts(lines: Line[]) {
  const groups = new Map<string, Line[]>();
  for (const line of lines) {
    const key = line.p.offer?.productId;
    if (!key) continue;
    const group = groups.get(key) ?? [];
    group.push(line);
    groups.set(key, group);
  }
  return new Map([...groups].map(([key, group]) => [key, savings(group)]));
}
export const pricing = (lines: Line[]) => {
  const subtotal = total(lines);
  const discount = [...discounts(lines).values()].reduce(
    (sum, d) => sum + d,
    0,
  );
  return { subtotal, discount, total: subtotal - discount };
};
export const lineTotal = (p: Product, qty: number) =>
  isBulk(p) ? Math.round((p.price * qty) / 1000) : p.price * qty;
export const gramsForBudget = (pricePerKg: number, budgetCents: number) =>
  Math.floor((budgetCents * 1000) / pricePerKg);
export const isBulk = (p: Product) =>
  p.kind === "granel" || p.saleUnit === "kg";
export function presentations(p: Product): Product[] {
  const m = p.medicine;
  if (!m) return [p];
  const pack = (label: string) =>
    [label, m.form, m.strength, p.pack].filter(Boolean).join(" · ");
  const unit = { ...p, pack: pack("Unidade") };
  if (m.mode === "unidade") return [unit];
  const box = {
    ...p,
    pack: pack(
      "Caixa com " + m.count + (m.count === 1 ? " unidade" : " unidades"),
    ),
  };
  if (m.mode === "caixa") return [box];
  return [
    unit,
    {
      ...box,
      id: "b-" + p.id.slice(2),
      price: m.boxPrice,
      before: 0,
      offer: undefined,
      tiers: undefined,
    },
  ];
}
export function linesFor(products: Product[], cart: Cart): Line[] {
  return products
    .flatMap(presentations)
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
  deliveryMessage?: string,
  coupon?: { code: string; discount: number },
  pickup?: StoreLocation,
) {
  const applied = discounts(lines);
  const subtotal = total(lines);
  const discount = [...applied.values()].reduce((sum, d) => sum + d, 0);
  const address = [
    c.street.trim(),
    c.number.trim(),
    c.area.trim(),
    c.city.trim(),
  ]
    .filter(Boolean)
    .join(", ");
  return [
    demo ? "*TESTE — pedido de demonstração*" : "",
    "🐾 CONSULTA DE ESTOQUE — MERCADO 2 PETS",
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
          : money(p.price) + (qty > 1 ? " cada" : "")) +
        (p.kind === "kits" ? " — " + p.description : "") +
        (p.offer && applied.get(p.offer.productId)
          ? " (promoção: " + dealLabel(p) + ")"
          : ""),
    ),
    "",
    "💰 RESUMO DO PEDIDO",
    "Subtotal: " + money(subtotal),
    ...(discount + (coupon?.discount || 0) > 0
      ? ["Desconto/Cupom: " + money(discount + (coupon?.discount || 0))]
      : []),
    ...(coupon?.discount
      ? [`Cupom aplicado (${coupon.code}): -${money(coupon.discount)}`]
      : []),
    "Entrega: " + (c.mode === "Entrega" ? "A confirmar" : money(0)),
    ...(c.mode === "Entrega" && deliveryMessage
      ? ["Pedido mínimo para entrega: " + deliveryMessage]
      : []),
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
      : pickup
        ? [pickup.name, pickup.address]
        : []),
    "",
    "💳 FORMA DE PAGAMENTO:",
    c.payment,
    ...(c.payment === "Dinheiro" && c.changeFor.trim()
      ? [
          "",
          "💵 TROCO:",
          "Troco para " + money(Math.round(Number(c.changeFor) * 100)),
        ]
      : []),
    ...(c.notes.trim() ? ["", "📝 OBSERVAÇÕES:", c.notes.trim()] : []),
    "",
    "📦 DISPONIBILIDADE",
    "Vocês têm esses produtos em estoque nas quantidades acima? Se tiverem, gostaria de confirmar o pedido.",
    "",
    "Aguardo a confirmação do Mercado 2 Pets!",
    "",
    "Obrigado! 🐶🐱",
  ]
    .join("\n")
    .trim();
}
export function couponDiscount(
  coupons: Coupon[],
  enteredCode: string,
  subtotal: number,
): { coupon: Coupon; discount: number } | { error: string } {
  const code = enteredCode.trim().toLocaleUpperCase("pt-BR");
  if (!code) return { error: "Digite o cupom." } as const;
  const coupon = coupons.find(
    (item) => item.code.toLocaleUpperCase("pt-BR") === code,
  );
  if (!coupon || !coupon.enabled)
    return { error: "Cupom não encontrado ou indisponível." } as const;
  const today = new Date().toLocaleDateString("sv-SE", {
    timeZone: "America/Sao_Paulo",
  });
  if (today < coupon.startsAt || today > coupon.expiresAt)
    return { error: "Este cupom está fora do prazo de validade." } as const;
  const discount =
    coupon.type === "percent"
      ? Math.round((subtotal * coupon.value) / 100)
      : Math.min(subtotal, coupon.value);
  if (discount <= 0)
    return {
      error: "Adicione produtos ao carrinho para usar este cupom.",
    } as const;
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
  if (!input || !Array.isArray(input.products)) return err();
  if (input.products.length > MAX_PRODUCTS)
    throw new Error(`O catálogo aceita até ${PRODUCT_LIMIT_LABEL} produtos. Confira quantos itens novos estão sendo adicionados.`);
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
      (id) => typeof id !== "string" || !Object.hasOwn(categories, id),
    )
  )
    return err();
  const categoryPhotos = input.categoryPhotos ?? {};
  const categoryNamesInput = input.categoryNames ?? {};
  if (
    !categoryNamesInput ||
    typeof categoryNamesInput !== "object" ||
    Array.isArray(categoryNamesInput) ||
    Object.keys(categoryNamesInput).some((id) => !Object.hasOwn(categories, id))
  )
    return err();
  const categoryNames: Record<string, string> = {};
  for (const [id, value] of Object.entries(categoryNamesInput)) {
    const name = str(value, 40, true);
    if (
      normalize(name) === normalize(categories[id as keyof typeof categories])
    )
      return err();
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
    throw new Error(
      "O telefone do WhatsApp da loja está inválido. Corrija-o nas configurações antes de salvar o catálogo.",
    );
  const ids = new Set();
  const bulkCategory = (kind: string) =>
    kind === "granel" ||
    customCategories.some(
      (item) =>
        item.id === kind &&
        ["granel", "a granel"].includes(normalize(item.name)),
    );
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
    const m = p.medicine;
    if (
      m != null &&
      (bulkCategory(p.kind) ||
        p.saleUnit === "kg" ||
        !["unidade", "caixa", "ambos"].includes(m.mode))
    )
      return err();
    const medicine = m
      ? {
          group: str(m.group ?? "", 60),
          pdf:
            m.pdf && /^[a-f0-9-]{36}$/.test(m.pdf) ? str(m.pdf, 36) : undefined,
          mode: m.mode,
          ingredient: str(m.ingredient, 180),
          strength: str(m.strength, 180),
          form: str(m.form, 180),
          weight: str(m.weight, 180),
          care: str(m.care, 180),
          count: m.mode === "unidade" ? 0 : num(m.count, 9999, 1),
          boxPrice: m.mode === "ambos" ? num(m.boxPrice, 99999999, 1) : 0,
        }
      : undefined;
    return {
      composition: str(p.composition ?? "", 420),
      benefits: str(p.benefits ?? "", 420),
      ...(medicine ? { medicine } : {}),
      id,
      price,
      before,
      photo,
      pet: p.pet,
      kind: p.kind,
      ...(bulkCategory(p.kind) || p.saleUnit === "kg"
        ? { saleUnit: "kg" as const }
        : {}),
      name: str(p.name, 90, true),
      brand: str(p.brand, 40),
      pack: str(p.pack, 32),
      flavor: str(p.flavor ?? "", 40),
      porte: str(p.porte ?? "", 32),
      age: str(p.age ?? "", 32),
      description: str(p.description, 420, !!medicine),
      ...(Number.isSafeInteger(p.createdAt) && p.createdAt! > 0 ? { createdAt: p.createdAt } : {}),
      ...(typeof p.hidden === "boolean" ? { hidden: p.hidden } : {}),
    };
  });
  const legacy = (input as Catalog & { sachetPromotion?: SachetPromotion })
    .sachetPromotion;
  const promo = legacy ?? {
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
  const offers = input.promotions ?? [];
  if (!Array.isArray(offers) || offers.length > 602) return err();
  const promotions: Promotion[] = [];
  const migrated = [...offers];
  if (legacy) {
    const add = (productId: string, units: number, value: number) =>
      migrated.push({
        id: "pr-" + productId + "-" + units,
        name: "",
        productId,
        units,
        value,
        start: 0,
        end: FOREVER,
        type: "price",
      });
    if (promo.enabled) {
      add(SACHETS, 4, promo.fourPrice);
      add(SACHETS, 5, promo.fivePrice);
    }
    for (const p of products)
      if (
        p.kind === "areias" &&
        !isBulk(p) &&
        /\bmimo\s*cat\b/.test(normalize(p.brand + " " + p.name)) &&
        p.price * 5 > 2750
      )
        add(p.id, 5, 2750);
  }
  if (migrated.length > 602) return err();
  for (const o of migrated) {
    const id = str(o?.id, 90, true);
    const p = products.find((product) => product.id === o.productId);
    if (
      (o.productId === SACHETS
        ? o.type !== "price"
        : !p || (isBulk(p) && o.type !== "price")) ||
      !/^pr-[a-z0-9-]+$/.test(id) ||
      promotions.some((x) => x.id === id)
    )
      return err();
    const start = num(o.start, FOREVER);
    const end = num(o.end, FOREVER);
    if (end <= start) throw new Error("O fim deve ser posterior ao início.");
    if (promotions.some((x) => overlaps(x, o)))
      throw new Error(
        "Já existe uma promoção para esse produto nesse período.",
      );
    if (o.type !== "price" && o.type !== "percent") return err();
    const units = num(o.units, o.type === "percent" ? 1 : MAX_CART_QTY, 1);
    const value = num(o.value, o.type === "percent" ? 99 : 99999999, 1);
    promotions.push({
      id,
      name: str(o.name, 60),
      productId: o.productId,
      start,
      end,
      units,
      type: o.type,
      value,
    });
  }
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
    if (
      !/^cp-[a-z0-9-]+$/.test(id) ||
      couponIds.has(id) ||
      !/^[A-Z0-9_-]{3,24}$/.test(code) ||
      couponCodes.has(code) ||
      !["percent", "fixed"].includes(type) ||
      !/^\d{4}-\d{2}-\d{2}$/.test(startsAt) ||
      !/^\d{4}-\d{2}-\d{2}$/.test(expiresAt) ||
      startsAt > expiresAt ||
      typeof item?.enabled !== "boolean"
    )
      return err();
    couponIds.add(id);
    couponCodes.add(code);
    return {
      id,
      code,
      type: type as Coupon["type"],
      value,
      startsAt,
      expiresAt,
      enabled: item.enabled,
    };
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
  const brands = values(
    input.brands,
    40,
    products.map((p) => p.brand).filter(Boolean),
  );
  const packs = values(
    input.packs,
    32,
    products.map((p) => p.pack).filter(Boolean),
  );
  const flavors = values(
    input.flavors,
    40,
    products.map((p) => p.flavor).filter(Boolean),
  );
  const portes = values(
    input.portes,
    32,
    products.map((p) => p.porte).filter(Boolean),
  );
  const ages = values(
    input.ages,
    32,
    products.map((p) => p.age).filter(Boolean),
  );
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
        if (
          url.protocol !== "https:" ||
          !["google.com", "www.google.com"].includes(url.hostname) ||
          !url.pathname.startsWith("/maps/embed")
        )
          return err();
      } catch {
        return err();
      }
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
    if (
      !centerInput ||
      typeof centerInput !== "object" ||
      !Number.isFinite(centerInput.lat) ||
      !Number.isFinite(centerInput.lng) ||
      centerInput.lat < -90 ||
      centerInput.lat > 90 ||
      centerInput.lng < -180 ||
      centerInput.lng > 180
    )
      return err();
    deliveryCenter = { lat: centerInput.lat, lng: centerInput.lng };
  }
  const zonesInput = input.deliveryRates ?? [];
  if (!Array.isArray(zonesInput) || zonesInput.length > 30) return err();
  const zoneIds = new Set<string>();
  const deliveryRates = zonesInput.map((zone) => {
    const id = str(zone?.id, 64, true);
    if (!/^z-[a-z0-9-]+$/.test(id) || zoneIds.has(id)) return err();
    zoneIds.add(id);
    return {
      id,
      radiusMeters: num(zone.radiusMeters, 100000, 1),
      feeCents: num(zone.feeCents, 99999999),
    };
  });
  const result = {
    ...salesData(input, products),
    options: preferences({ ...input, products, stores }),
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
    promotions,
    coupons,
  };
  if (new TextEncoder().encode(JSON.stringify(result)).length > 5000000)
    throw new Error(
      "O catálogo ultrapassou 5 MB. Reduza textos ou fotos incorporadas antes de salvar.",
    );
  return result;
}
