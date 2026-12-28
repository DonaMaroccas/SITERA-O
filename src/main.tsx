import { Mascot } from "./Mascot";
import { lazy, Suspense } from "react";
import { Ratings, track } from "./Feedback";
import { leafletURL } from "./leaflet";
import { normalize } from "./catalog";
import { Install } from "./Install";
import { Hours, Calculator, Compare, kilo } from "./Shopping";
import { preferences, configured, grams, type Options } from "./options";
import { Theme } from "./Theme";
import { Showcase } from "./Showcase";
import { kitProducts } from "./sales";
import { useAccount } from "./account";
import { AccountPanel, reminders } from "./AccountPanel";
import { UserRound, Tag, Gift, History } from "lucide-react";
import { usePromotionClock } from "./usePromotionClock";
import { createRoot } from "react-dom/client";
import { useMemo, useEffect, useState } from "react";
import {
  ArrowRight,
  Heart,
  ShoppingCart,
  Search,
  X,
  ChevronDown,
  Truck,
  Store,
  ShieldCheck,
  SlidersHorizontal,
  PawPrint,
  MapPin,
} from "lucide-react";
import { Brand, Photo, Quantity, Modal, picture, WhatsApp } from "./ui";
import {
  categories,
  isCategory,
  linesFor,
  matches,
  activeProducts,
  dealLabel,
  dealPrice,
  presentations,
  medicineKeys,
  medicineFields,
  money,
  isBulk,
  pricing,
  lineTotal,
  MAX_CART_QTY,
  gramsForBudget,
  type Category,
  type Cart,
  type Product,
  type Snapshot,
} from "./catalog";
import { demo, load, read, write, prefix } from "./api";
import { CartPanel } from "./Cart";
const Admin = lazy(() => import("./Admin").then((m) => ({ default: m.Admin })));
import hero from "./amigos.webp";
import "./style.css";

const catPics = ["12", "13", "15", "5", "10", "3", "7", "8", "14", "4"];
const defaultCategoryPics = Object.fromEntries(
  Object.keys(categories).map((key, i) => [key, catPics[i % catPics.length]]),
);
const scroll = () =>
  document.getElementById("destaques")?.scrollIntoView({ block: "start" });
function Hero({ o }: { o: Options }) {
  return (
    <section className="hero">
      <div className="copy">
        <h1>
          {o.title || (
            <>
              Tudo para o seu pet,
              <br />
              <em>em um só lugar!</em>
            </>
          )}
        </h1>
        <p>{o.description || "Escolha seus produtos e peça pelo WhatsApp."}</p>
        <button onClick={scroll}>
          Ver produtos <ArrowRight size={19} />
        </button>
      </div>
      <div className="pets" aria-hidden="true">
        <span className="orbit" />
        <img src={o.image || hero} alt="" fetchPriority="high" />
        <svg className="rays" viewBox="0 0 64 58">
          <path d="M48 21Q45 10 42 4M34 32Q23 22 10 18M29 47Q14 45 5 49" />
        </svg>
        <svg className="love" viewBox="0 0 72 72">
          <path d="M17 60C7 48-1 9 17 7Q31 5 34 30C57 1 81 32 49 49Q30 58 17 60Z" />
        </svg>
        <svg className="trail" viewBox="0 0 165 126">
          <path d="M4 125Q40 91 68 72C122 34 49 21 51 57S134 72 164 5" />
        </svg>
        <PawPrint className="hero-paw" />
      </div>
    </section>
  );
}
function Price({ p }: { p: Product }) {
  if (!isBulk(p) && p.offer?.units === 1)
    return (
      <div className="price">
        <del>{money(p.price)}</del>
        <strong>{money(dealPrice(p.offer, p))}</strong>
      </div>
    );
  return (
    <div className="price">
      {p.before > 0 && (
        <del>
          {money(p.before)}
          {isBulk(p) ? "/kg" : ""}
        </del>
      )}
      <strong>
        {money(p.price)}
        {isBulk(p) ? "/kg" : ""}
      </strong>
    </div>
  );
}
function Shop({
  snap,
  update,
}: {
  snap: Snapshot;
  update: (s: Snapshot) => void;
}) {
  const params = new URLSearchParams(location.search),
    initial = params.get("categoria");
  const [cat, category] = useState<Category | undefined>(
    isCategory(initial, snap.data.customCategories, snap.data.hiddenCategories)
      ? initial
      : undefined,
  );
  const [query, search] = useState((params.get("q") || "").slice(0, 80)),
    [sort, order] = useState("");
  const [brand, selectBrand] = useState(params.get("marca") || "");
  const [pack, selectPack] = useState(params.get("tamanho") || "");
  const [flavor, selectFlavor] = useState("");
  const [porte, selectPorte] = useState("");
  const [group, setGroup] = useState("");
  const [age, selectAge] = useState("");
  const [guestFavs, favorite] = useState<string[]>(() => read("likes", [])),
    [liked, showLikes] = useState(false);
  const [bag, set] = useState<Cart>(() => read("cart", {})),
    [open, toggle] = useState(false),
    [selected, view] = useState<Product | null>(null),
    [bulkMode, setBulkMode] = useState<"grams" | "money">("grams"),
    [bulkInput, setBulkInput] = useState("200");
  const o = useMemo(() => preferences(snap.data), [snap.data]);
  const flags = o.enabled;
  const account = useAccount(flags.accounts),
    member = flags.accounts ? account.profile : undefined;
  const [comparing, compare] = useState(false);
  const [compareItems, setCompareItems] = useState<Product[]>([]);
  const [guideOpen, setGuideOpen] = useState(false);
  const [guidePet, setGuidePet] = useState<Product["pet"] | "">("");
  const [guideCategory, setGuideCategory] = useState("");
  useEffect(() => {
    const root = document.body;
    root.style.setProperty("--shop-accent", o.accent);
    root.classList.toggle("branded", !!o.accent);
    return () => {
      root.classList.remove("branded");
      root.style.removeProperty("--shop-accent");
    };
  }, [o.accent]);

  const favs = member?.likes ?? guestFavs;
  const [profile, showProfile] = useState(false),
    [section, choose] = useState("");
  const schedule = useMemo(
    () => [...snap.data.promotions, ...(snap.data.banners || [])],
    [snap.data],
  );
  const [now, refresh] = usePromotionClock(schedule);
  const data = useMemo(() => {
    const cfg = configured(snap.data, o);
    const products = activeProducts(cfg, now);
    return {
      ...cfg,
      products: [...products, ...kitProducts({ ...cfg, products })],
    };
  }, [snap.data, now]);
  const detail = data.products.find((p) => p.id === selected?.id);
  const lines = linesFor(data.products, bag);
  const count = lines.reduce((n, l) => n + (isBulk(l.p) ? 1 : l.qty), 0);
  const qty = (p: Product) => lines.find((l) => l.p.id === p.id)?.qty || 0;
  const [reaction, reactTo] = useState({ id: 0, scene: 1 });
  function respond(scene: number) {
    reactTo((old) => ({ id: old.id + 1, scene }));
  }

  const change = (p: Product, n: number) => {
    if (n > qty(p)) respond(3);
    else if (n <= 0 && qty(p) > 0) respond(9);
    if (n > qty(p)) track("add", p.id);
    const next = { ...bag };
    if (n <= 0) delete next[p.id];
    else next[p.id] = Math.min(n, MAX_CART_QTY);
    write("cart", next);
    set(next);
  };
  const repeat = (items: Cart) => {
    if (linesFor(data.products, items).length) respond(3);
    const next = { ...bag };
    for (const { p, qty } of linesFor(data.products, items)) {
      track("add", p.id);
      next[p.id] = Math.min(MAX_CART_QTY, (next[p.id] || 0) + qty);
    }
    set(next);
    write("cart", next);
    showProfile(false);
    toggle(true);
  };
  const deals = data.products.filter((p) => p.before > p.price || p.offer);
  const kits = deals.filter((p) => p.kind === "kits");
  const [recover] = useState(
    () =>
      demo && new URLSearchParams(location.search).get("mascote") === "voltar",
  );
  const [hiddenPup, hidePup] = useState<boolean>(
    () => !demo && read("hideSnoopy", false),
  );
  const benefits = pricing(lines);
  const savings =
    benefits.discount +
    lines.reduce(
      (n, { p, qty }) =>
        n +
        (p.before > p.price
          ? Math.max(
              0,
              lineTotal({ ...p, price: p.before }, qty) - lineTotal(p, qty),
            )
          : 0),
      0,
    );
  const today = new Date().toLocaleDateString("sv-SE", {
    timeZone: "America/Sao_Paulo",
  });
  const coupon = data.coupons.find(
    (c) => c.enabled && c.startsAt <= today && today <= c.expiresAt,
  );
  const birthdays =
    member?.pets
      .filter((p) => p.birthday && p.birthday.slice(5) === today.slice(5))
      .map((p) => p.name || "seu pet")
      .join(" e ") || "";
  const tips = (flags.offers ? deals : []).filter(
    (p) => !p.medicine && p.kind !== "farmacia" && p.kind !== "kits",
  );
  const picks = [...tips.slice(0, 1), ...kits, ...tips.slice(1)];
  const mascot =
    (recover || flags.mascot) && !hiddenPup ? (
      <Mascot
        reaction={reaction}
        products={picks}
        count={count}
        savings={savings}
        coupon={coupon?.code}
        birthdays={birthdays}
        recover={recover}
      />
    ) : null;
  const [recent, last] = useState<Cart>(() => read("last", {}));
  const localHistory = member
    ? read<typeof member.history>("recent:" + member.email, [])
    : [];
  const previous = member
    ? (localHistory[0] ?? member.history[0])?.items
    : recent;
  const clean = () => {
    choose("");
    category(undefined);
    search("");
    selectBrand("");
    selectPack("");
    selectFlavor("");
    selectPorte("");
    selectAge("");
    setGroup("");
    showLikes(false);
  };
  const filter = Boolean(
    section ||
    cat ||
    query.trim() ||
    liked ||
    brand ||
    pack ||
    flavor ||
    porte ||
    age,
  );
  const categoryEntries = [
    ...Object.entries(categories)
      .filter(([key]) => !snap.data.hiddenCategories.includes(key))
      .map(
        ([key, name]) => [key, snap.data.categoryNames[key] || name] as const,
      ),
    ...snap.data.customCategories.map(({ id, name }) => [id, name] as const),
  ];
  const rank = (ids: string[], id: string) =>
    ids.includes(id) ? ids.indexOf(id) : Infinity;
  categoryEntries.sort(
    ([a], [b]) => rank(o.categoryOrder, a) - rank(o.categoryOrder, b),
  );
  const categoryName = (key: string) =>
    snap.data.categoryNames[key] ||
    categories[key as keyof typeof categories] ||
    snap.data.customCategories.find((item) => item.id === key)?.name ||
    key;
  useEffect(() => {
    const url = new URL(location.href);
    if (recover) url.searchParams.delete("mascote");
    if (cat) url.searchParams.set("categoria", cat);
    else url.searchParams.delete("categoria");
    if (query) url.searchParams.set("q", query);
    else url.searchParams.delete("q");
    if (brand) url.searchParams.set("marca", brand);
    else url.searchParams.delete("marca");
    if (pack) url.searchParams.set("tamanho", pack);
    else url.searchParams.delete("tamanho");
    history.replaceState(null, "", url);
  }, [cat, query, brand, pack]);
  useEffect(() => {
    if (initial || params.has("q")) requestAnimationFrame(scroll);
  }, []);
  useEffect(() => {
    const next = Object.fromEntries(lines.map((l) => [l.p.id, l.qty]));
    if (JSON.stringify(next) !== JSON.stringify(bag)) {
      write("cart", next);
      set(next);
    }
  }, [data]);
  const verify = async () => {
    const next = await load();
    if (next.version === snap.version) return true;
    update({ ...next, admin: demo ? snap.admin : next.admin });
    return false;
  };
  const [shown, showMore] = useState(36);
  useEffect(() => showMore(36), [query, cat, section, brand, pack, flavor, porte, group, age, liked, sort]);
  const visible = data.products.filter(
    (p) =>
      !p.hidden &&
      (!section ||
        (section === "kits"
          ? p.kind === "kits"
          : !!p.offer || p.before > p.price)) &&
      matches(p, query, cat, snap.data.customCategories, brand, pack) &&
      (!flavor || p.flavor === flavor) &&
      (!porte || p.porte === porte) &&
      (cat !== "farmacia" || !group || p.medicine?.group === group) &&
      (!age || p.age === age) &&
      (!liked || favs.includes(p.id)),
  );
  const hasResults = visible.length > 0;
  useEffect(() => {
    if (!query.trim()) return;
    const timer = setTimeout(
      () =>
        reactTo((old) =>
          old.id === reaction.id
            ? { id: old.id + 1, scene: hasResults ? 6 : 17 }
            : old,
        ),
      450,
    );
    return () => clearTimeout(timer);
  }, [query, hasResults]);
  function selectCategory(key: Category | undefined) {
    category(key);
    respond(
      key === "racoes"
        ? 39
        : key === "petiscos"
          ? 13
          : key === "higiene"
            ? 14
            : key === "farmacia"
              ? 15
              : 2,
    );
  }
  useEffect(() => {
    if (detail) track("view", detail.id);
  }, [detail?.id]);
  useEffect(() => {
    if (!query.trim()) return;
    const t = setTimeout(() => {
      track("search", query);
      if (
        !data.products.some((p) =>
          matches(p, query, undefined, data.customCategories),
        )
      )
        track("miss", query);
    }, 1200);
    return () => clearTimeout(t);
  }, [query]);
  if (!sort && o.featured.length)
    visible.sort((a, b) => rank(o.featured, a.id) - rank(o.featured, b.id));
  if (sort)
    visible.sort((a, b) =>
      sort === "az"
        ? a.name.localeCompare(b.name, "pt-BR")
        : (sort === "high" ? -1 : 1) * (a.price - b.price),
    );
  const controls = (p: Product) =>
    isBulk(p) ? (
      <button
        className="add"
        onClick={() => {
          setBulkMode("grams");
          setBulkInput("200");
          view(p);
        }}
      >
        {qty(p) ? "Ajustar gramas" : "Escolher quantidade"}
      </button>
    ) : (
      <Quantity p={p} qty={qty(p)} change={(n) => change(p, n)} />
    );
  const like = (p: Product) => (
    <button
      className="heart icon"
      aria-label={"Favoritar " + p.name}
      aria-pressed={favs.includes(p.id)}
      onClick={() => {
        if (!favs.includes(p.id)) respond(8);
        const next = favs.includes(p.id)
          ? favs.filter((v) => v !== p.id)
          : [...favs, p.id];
        if (member) {
          void account.update((m) => ({
            ...m,
            likes: m.likes.includes(p.id)
              ? m.likes.filter((id) => id !== p.id)
              : [...m.likes, p.id],
          }));
          return;
        }
        favorite(next);
        write("likes", next);
      }}
    >
      <Heart size={20} />
    </button>
  );
  return (
    <>
      {mascot}
      <header className="store-head">
        <div className="wrap mast">
          <Brand logo={o.logo} />
          <form
            className="searchbox"
            role="search"
            onSubmit={(e) => {
              e.preventDefault();
              scroll();
            }}
          >
            <input
              placeholder="O que seu pet precisa hoje?"
              aria-label="Buscar produtos"
              maxLength={80}
              value={query}
              onChange={(e) => {
                search(e.target.value);
                if (e.target.value) scroll();
              }}
            />
            {query && (
              <button
                type="button"
                aria-label="Limpar busca"
                onClick={() => search("")}
              >
                <X size={19} />
              </button>
            )}
            <button aria-label="Pesquisar">
              <Search size={22} />
            </button>
          </form>
          <div className="nav-actions">
            {flags.favorites && (
              <button
                aria-label="Favoritos"
                className="favs"
                aria-pressed={liked}
                onClick={() => {
                  clean();
                  showLikes(!liked);
                  scroll();
                }}
              >
                <Heart />
                <span>Favoritos</span>
              </button>
            )}
            <button
              className="cart"
              aria-label={"Carrinho, " + count + " itens"}
              onClick={() => toggle(true)}
            >
              <ShoppingCart size={21} />
              <span>Carrinho</span>
              <b>{count}</b>
            </button>
          </div>
        </div>
      </header>
      <main className="wrap">
        {o.notice && <div className="shopnotice">{o.notice}</div>}
        <div className="shoptools">
          {flags.offers && (
            <button
              onClick={() => {
                clean();
                choose("offers");
                respond(0);
                scroll();
              }}
            >
              <Tag size={17} />
              Ofertas
            </button>
          )}
          {kits.length > 0 && (
            <button
              onClick={() => {
                clean();
                choose("kits");
                respond(7);
                scroll();
              }}
            >
              <Gift size={17} />
              Kits
            </button>
          )}
          {flags.repeat &&
            previous &&
            linesFor(data.products, previous).length > 0 && (
              <button onClick={() => repeat(previous)}>
                <History size={17} />
                Repetir pedido
              </button>
            )}
          {flags.compare && (
            <button
              onClick={() => {
                compare(true);
                respond(37);
              }}
            >
              Comparar R$/kg
            </button>
          )}
          {flags.install && <Install />}
          {flags.accounts && (
            <button
              className="userbtn"
              disabled={account.busy}
              onClick={() => showProfile(true)}
            >
              <UserRound size={17} />
              {member ? member.name.split(" ")[0] : "Minha conta"}
            </button>
          )}
          <Theme />
        </div>
        {account.error && !profile && <p role="alert">{account.error}</p>}
        {member &&
          reminders(member).map((msg, i) => (
            <button className="mini" key={i} onClick={() => showProfile(true)}>
              {msg}
            </button>
          ))}
        {!filter && (
          <>
            {(data.banners || [])
              .filter((b) => b.start <= now && now < b.end)
              .map((b) => (
                <button
                  key={b.id}
                  className="campaign"
                  onClick={() => {
                    clean();
                    if (b.target.startsWith("category:"))
                      selectCategory(b.target.slice(9));
                    else if (b.target.startsWith("p-"))
                      view(
                        data.products.find((p) => p.id === b.target) || null,
                      );
                    else choose(b.target);
                    if (!b.target.startsWith("p-")) scroll();
                  }}
                >
                  <div>
                    <strong>{b.title}</strong>
                    <span>{b.text}</span>
                    <b>
                      Conferir <ArrowRight size={16} />
                    </b>
                  </div>
                  {b.photo && <img src={b.photo} alt="" />}
                </button>
              ))}
            <Hero o={o} />
            <button className="textlink" onClick={() => setGuideOpen(true)}>Me ajuda a escolher</button>
            {data.products.some((p) => p.createdAt) && <Showcase title="Lançamentos" products={data.products.filter((p) => !p.hidden && p.createdAt).sort((a,b)=>(b.createdAt||0)-(a.createdAt||0)).slice(0,10)} view={view} add={(p,n)=>repeat({[p.id]:n})} />}
            {flags.offers && (
              <Showcase
                title="Ofertas da semana"
                products={[...deals].sort(
                  (a, b) => Number(!!b.offer) - Number(!!a.offer),
                )}
                view={view}
                add={(p, n) => repeat({ [p.id]: n })}
                all={() => {
                  clean();
                  choose("offers");
                  respond(0);
                  scroll();
                }}
              />
            )}
            {flags.recommend && member?.pets.length ? (
              <Showcase
                title={
                  "Para " +
                  (member.pets
                    .map((p) => p.name)
                    .filter(Boolean)
                    .join(" e ") || "seus pets")
                }
                products={data.products.filter(
                  (p) =>
                    !p.medicine &&
                    p.kind !== "farmacia" &&
                    member.pets.some(
                      (pet) =>
                        (!pet.stage ||
                          !p.age ||
                          normalize(p.age).includes(normalize(pet.stage)) ||
                          /todas|todos/i.test(p.age)) &&
                        (!pet.size ||
                          !p.porte ||
                          p.porte
                            .toLowerCase()
                            .includes(pet.size.toLowerCase())) &&
                        (!pet.species ||
                          p.pet === "ambos" ||
                          (p.pet === "caes"
                            ? /cachorr|cão|cao|canin/i
                            : /gat|felin/i
                          ).test(pet.species)),
                    ),
                )}
                view={view}
                add={(p, n) => repeat({ [p.id]: n })}
              />
            ) : null}
          </>
        )}
        <nav className="categories" aria-label="Categorias">
          {categoryEntries.map(([key, name], i) => (
            <button
              aria-pressed={cat === key}
              key={key}
              onClick={() => {
                choose("");
                setGroup("");
                selectCategory(key === cat ? undefined : key);
                scroll();
              }}
            >
              <span>
                <img
                  alt=""
                  src={picture(
                    snap.data.categoryPhotos[key] ||
                      defaultCategoryPics[key] ||
                      catPics[i % catPics.length],
                  )}
                />
              </span>
              {name}
            </button>
          ))}
        </nav>
        <div className="facet-row">
          <label>
            Marca
            <select value={brand} onChange={(e) => selectBrand(e.target.value)}>
              <option value="">Todas as marcas</option>
              {snap.data.brands.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </label>
          <label>
            Peso ou tamanho
            <select value={pack} onChange={(e) => selectPack(e.target.value)}>
              <option value="">Todos os pesos e tamanhos</option>
              {snap.data.packs.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </label>
          <label>
            Sabor
            <select
              value={flavor}
              onChange={(e) => selectFlavor(e.target.value)}
            >
              <option value="">Todos os sabores</option>
              {data.flavors.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </label>
          <label>
            Porte
            <select value={porte} onChange={(e) => selectPorte(e.target.value)}>
              <option value="">Todos os portes</option>
              {data.portes.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </label>
          <label>
            Idade
            <select value={age} onChange={(e) => selectAge(e.target.value)}>
              <option value="">Todas as idades</option>
              {data.ages.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </label>
        </div>
        {cat === "farmacia" && (
          <div className="clubtabs">
            <button aria-pressed={!group} onClick={() => setGroup("")}>
              Todos
            </button>
            {Array.from(
              new Set(
                data.products
                  .filter((p) => p.kind === "farmacia")
                  .map((p) => p.medicine?.group)
                  .filter(Boolean),
              ),
            ).map((g) => (
              <button
                key={g}
                aria-pressed={group === g}
                onClick={() => setGroup(g || "")}
              >
                {g}
              </button>
            ))}
          </div>
        )}
        <section id="destaques">
          <div className="between section-top">
            <h2>
              {section
                ? section === "kits"
                  ? "Kits e combos"
                  : "Ofertas da semana"
                : liked
                  ? "Meus favoritos"
                  : query.trim()
                    ? "Resultados da busca"
                    : cat
                      ? categoryName(cat)
                      : "Produtos em destaque"}
              {!filter && (
                <svg viewBox="0 0 32 32">
                  <path d="M4 12L7 3M11 16L23 6M15 24L28 22" />
                </svg>
              )}
            </h2>
            <label className="sort">
              <SlidersHorizontal size={17} />
              <span>
                {
                  {
                    "": "Ordenar por",
                    low: "Menor preço",
                    high: "Maior preço",
                    az: "Nome A–Z",
                  }[sort]
                }
              </span>
              <ChevronDown size={15} />
              <select
                aria-label="Ordenar por"
                value={sort}
                onChange={(e) => {
                  order(e.target.value);
                  respond(4);
                }}
              >
                <option value="">Destaques</option>
                <option value="low">Menor preço</option>
                <option value="high">Maior preço</option>
                <option value="az">Nome A–Z</option>
              </select>
            </label>
          </div>
          {filter && (
            <div className="filters">
              <span>
                {visible.length} {visible.length === 1 ? "produto" : "produtos"}
                {cat ? " · " + categoryName(cat) : ""}
                {brand ? " · " + brand : ""}
                {pack ? " · " + pack : ""}
                {query.trim() ? " · “" + query.trim() + "”" : ""}
              </span>
              <button className="textlink" onClick={clean}>
                <X size={15} />
                Limpar filtros
              </button>
            </div>
          )}
          <div className="grid">
            {visible.slice(0, shown).map((p) => (
              <article key={p.id} className="card">
                {p.before > 0 && !p.offer && (
                  <span className="badge">
                    {Math.round(100 * (1 - p.price / p.before)) + "% OFF"}
                  </span>
                )}
                {flags.favorites && like(p)}
                <button
                  className="product"
                  onClick={() => {
                    setBulkMode("grams");
                    setBulkInput("200");
                    view(p);
                  }}
                >
                  <div className="product-photo">
                    <Photo item={p} />
                  </div>
                  <div
                    className="product-tags"
                    aria-label="Características do produto"
                  >
                    {[
                      categoryName(p.kind),
                      p.pet === "ambos"
                        ? "Cães e gatos"
                        : p.pet === "caes"
                          ? "Cães"
                          : "Gatos",
                      p.flavor,
                      p.porte,
                      p.age,
                    ]
                      .filter(Boolean)
                      .map((tag, index) => (
                        <span key={`${tag}-${index}`}>{tag}</span>
                      ))}
                  </div>
                  <small>{p.brand || categoryName(p.kind)}</small>
                  <h3>{p.name}</h3>
                  {p.pack && <span>{p.pack}</span>}
                </button>
                <div className="purchase">
                  {p.medicine && (
                    <small>
                      {p.medicine.mode === "caixa"
                        ? "Caixa com " + p.medicine.count
                        : "Unidade"}
                    </small>
                  )}
                  <Price p={p} />
                  <button type="button" className="textlink" onClick={() => { setCompareItems((old) => old.some((x) => x.id === p.id) ? old.filter((x) => x.id !== p.id) : [...old.slice(-2), p]); compare(true); }}>Comparar lado a lado</button>
                  {p.medicine?.mode === "ambos" && (
                    <small>
                      Caixa com {p.medicine.count} ·{" "}
                      {money(p.medicine.boxPrice)}
                    </small>
                  )}
                  {flags.compare && grams(p) > 0 && !isBulk(p) && (
                    <small className="unitprice">{money(kilo(p))}/kg</small>
                  )}
                  {dealLabel(p) && (
                    <small className="promo-note">{dealLabel(p)}</small>
                  )}
                  {p.medicine ? (
                    <button className="add" onClick={() => view(p)}>
                      Ver medicamento
                    </button>
                  ) : (
                    controls(p)
                  )}
                </div>
              </article>
            ))}
          </div>
          {visible.length > shown && (
            <button type="button" className="primary" onClick={() => showMore(n => n + 36)}>
              Ver mais produtos ({shown} de {visible.length})
            </button>
          )}
          {!visible.length && (
            <div className="empty">
              <PawPrint size={43} />
              <h3>
                {liked
                  ? "Nenhum favorito por aqui"
                  : filter
                    ? "Nenhum produto encontrado"
                    : "Em breve, novos produtos"}
              </h3>
              <p>
                {liked
                  ? "Toque no coração de um produto para salvar."
                  : filter
                    ? "Experimente outro nome ou categoria."
                    : "Volte para conferir as novidades."}
              </p>
              {filter && (
                <button className="primary" onClick={clean}>
                  Ver todos os produtos
                </button>
              )}
            </div>
          )}
        </section>
        <section className="services">
          {(
            [
              [
                Truck,
                "Entrega em casa",
                "Combine o frete e o prazo com a loja.",
              ],
              [
                Store,
                "Retirada na loja",
                "Escolha a retirada ao fazer seu pedido.",
              ],
              [
                WhatsApp,
                "Pedido pelo WhatsApp",
                "Revise os itens e envie a mensagem.",
              ],
            ] as const
          ).map(([Icon, title, desc]) => (
            <div key={title}>
              <Icon />
              <div>
                <b>{title}</b>
                <small>{desc}</small>
              </div>
            </div>
          ))}
        </section>
        {data.stores.length > 0 && (
          <section className="stores-section" aria-labelledby="stores-title">
            <div className="stores-heading">
              <div>
                <small>PERTO DE VOCÊ</small>
                <h2 id="stores-title">Nossas lojas</h2>
              </div>
              <p>
                Escolha uma unidade para ver o endereço e abrir a rota no Google
                Maps.
              </p>
            </div>
            <div className="stores-grid">
              {data.stores.map((store) => {
                const query = encodeURIComponent(store.address);
                const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${query}`;
                const embedUrl =
                  store.embedUrl ||
                  (data.googleMapsKey
                    ? `https://www.google.com/maps/embed/v1/place?key=${encodeURIComponent(data.googleMapsKey)}&q=${query}`
                    : "");
                return (
                  <article className="store-card" key={store.id}>
                    <a
                      className="store-map"
                      href={mapsUrl}
                      target="_blank"
                      rel="noreferrer"
                      aria-label={`Abrir ${store.name} no Google Maps`}
                    >
                      {embedUrl ? (
                        <iframe
                          title={`Mapa de ${store.name}`}
                          src={embedUrl}
                          loading="lazy"
                          referrerPolicy="strict-origin-when-cross-origin"
                          allowFullScreen
                        />
                      ) : (
                        <div className="store-map-placeholder">
                          <MapPin size={32} />
                          <span>Ver localização no mapa</span>
                          <small>Toque para abrir no Google Maps</small>
                        </div>
                      )}
                      <span className="map-open-label">
                        <MapPin size={15} /> Abrir no Maps
                      </span>
                    </a>
                    <div className="store-card-info">
                      <h3>{store.name}</h3>
                      {flags.hours && o.hours[store.id] && (
                        <Hours slots={o.hours[store.id]} />
                      )}
                      <p>{store.address}</p>
                      <a href={mapsUrl} target="_blank" rel="noreferrer">
                        Como chegar <ArrowRight size={16} />
                      </a>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        )}
      </main>
      <footer>
        <div className="wrap">
          <Brand />
          <details className="panel club">
            <summary>Perguntas frequentes</summary>
            <details><summary>Como faço um pedido?</summary><p>Monte seu carrinho, revise os dados e finalize pelo WhatsApp. A equipe confirma disponibilidade e combina os detalhes com você.</p></details>
            <details><summary>Posso retirar na loja?</summary><p>Sim. Escolha retirada no carrinho e selecione a unidade desejada.</p></details>
            <details><summary>O preço e a entrega ficam confirmados pelo site?</summary><p>O pedido é uma solicitação. A equipe confirma disponibilidade, valor final e entrega pelo WhatsApp.</p></details>
            <details><summary>Quero sugerir um produto ou melhoria</summary><p>Conte para a equipe:</p><form onSubmit={(e) => { e.preventDefault(); const text = String(new FormData(e.currentTarget).get("suggestion") || "").trim(); const phone = data.phone.replace(/\D/g, ""); if (text) window.open(`https://wa.me/${phone}?text=${encodeURIComponent("Sugestão para o Mercado 2 Pets: " + text)}`, "_blank", "noopener"); }}><textarea name="suggestion" required maxLength={500} placeholder="Sua sugestão"/><button className="secondary">Enviar pelo WhatsApp</button></form></details>
          </details>
          <small>
            {demo
              ? "Loja de demonstração · Produtos, preços e imagens ilustrativos."
              : "© Mercado 2 Pets"}
          </small>
          {flags.mascot && (
            <button
              onClick={() => {
                if (!demo) write("hideSnoopy", !hiddenPup);
                hidePup(!hiddenPup);
              }}
            >
              {hiddenPup ? "Mostrar mascote" : "Ocultar mascote"}
            </button>
          )}
          <a href="#admin">
            <ShieldCheck size={17} />
            Área do administrador
          </a>
        </div>
      </footer>
      {count > 0 && !open && (
        <button className="float-cart" onClick={() => toggle(true)}>
          <ShoppingCart size={19} />
          Ver carrinho ({count})<strong>{money(pricing(lines).total)}</strong>
        </button>
      )}
      {comparing && (
        <Modal title="Comparar produtos" close={() => compare(false)}>
          {compareItems.length ? <div className="compare-table">{["Produto", "Marca", "Peso/tamanho", "Sabor", "Indicado para", "Preço"].map((label, i) => <div key={label}><b>{label}</b>{compareItems.map((p) => <span key={p.id}>{[p.name, p.brand || "—", p.pack || "—", p.flavor || "—", p.pet === "ambos" ? "Cães e gatos" : p.pet === "caes" ? "Cães" : "Gatos", money(p.price)][i]}</span>)}</div>)}</div> : <Compare products={data.products} view={(p) => { compare(false); view(p); }} />}
        </Modal>
      )}
      {guideOpen && <Modal title="Me ajuda a escolher" close={() => setGuideOpen(false)}><div className="form"><p>Escolha para quem e em qual categoria você procura. A loja confirma os produtos pelo WhatsApp.</p><label>Pet<select value={guidePet} onChange={(e) => setGuidePet(e.target.value as Product["pet"] | "")}><option value="">Todos</option><option value="caes">Cães</option><option value="gatos">Gatos</option></select></label><label>Categoria<select value={guideCategory} onChange={(e) => setGuideCategory(e.target.value)}><option value="">Qualquer categoria</option>{Object.entries(categories).map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select></label><div className="mini">{data.products.filter((p) => !p.hidden && (!guidePet || p.pet === guidePet || p.pet === "ambos") && (!guideCategory || p.kind === guideCategory)).slice(0,8).map((p) => <button className="compare-item" key={p.id} onClick={() => { setGuideOpen(false); view(p); }}>{p.brand} {p.name} · {money(p.price)}</button>)}</div></div></Modal>}
      {profile && (
        <AccountPanel
          onRegistered={() => respond(16)}
          key={member?.email || "guest"}
          account={account}
          close={() => showProfile(false)}
          data={data}
          repeat={repeat}
        />
      )}
      {open && (
        <CartPanel
          onMode={(delivery) => respond(delivery ? 40 : 41)}
          onCoupon={() => respond(10)}
          onReview={() => respond(11)}
          catalog={data}
          lines={lines}
          member={member}
          products={data.products}
          checkTime={() => {
            const current = Date.now();
            if (
              data.promotions.some(
                (o) =>
                  (o.start <= now && now < o.end) !==
                  (o.start <= current && current < o.end),
              )
            ) {
              refresh(current);
              return false;
            }
            return true;
          }}
          stores={data.stores}
          complete={() => {
            respond(12);
            if (member) {
              const entry = { at: Date.now(), items: bag };
              write(
                "recent:" + member.email,
                [entry, ...localHistory].slice(0, 12),
              );
            } else {
              last(bag);
              write("last", bag);
            }
            write("cart", {});
            set({});
            toggle(false);
          }}
          dest={data.phone}
          coupons={data.coupons}
          deliveryCenter={data.deliveryCenter}
          deliveryRates={data.deliveryRates}
          change={change}
          close={() => toggle(false)}
          verify={verify}
        />
      )}
      {detail && (
        <Modal title="Detalhes do produto" close={() => view(null)}>
          <div className="details">
            <div className="product-photo">
              <Photo item={detail} />
            </div>
            {flags.favorites && like(detail)}
            <small>{detail.brand}</small>
            <h2>{detail.name}</h2>
            <p>{[detail.pack].filter(Boolean).join(" · ")}</p>
            {detail.description && <p>{detail.description}</p>}
            <a className="textlink" target="_blank" rel="noreferrer" href={`https://wa.me/${data.phone.replace(/\D/g, "")}?text=${encodeURIComponent(`Olá! Tenho uma dúvida sobre ${detail.brand} ${detail.name} (${detail.pack}). Vocês podem confirmar as informações e disponibilidade?` )}`}>Tirar dúvida sobre este produto no WhatsApp</a>
            {data.products.filter((p) => !p.hidden && p.id !== detail.id && (p.kind === detail.kind || p.pet === detail.pet)).slice(0,4).length > 0 && <div className="mini"><h3>Produtos parecidos</h3>{data.products.filter((p) => !p.hidden && p.id !== detail.id && (p.kind === detail.kind || p.pet === detail.pet)).slice(0,4).map((p) => <button className="compare-item" key={p.id} onClick={() => view(p)}>{p.brand} {p.name} · {money(p.price)}</button>)}</div>}
            {detail.medicine ? (
              <>
                <div className="med-info">
                  <div>
                    <strong>Para </strong>
                    {detail.pet === "ambos"
                      ? "cães e gatos"
                      : detail.pet === "caes"
                        ? "cães"
                        : "gatos"}
                  </div>
                  {medicineKeys.map(
                    (k) =>
                      detail.medicine?.[k] && (
                        <div key={k}>
                          <strong>{medicineFields[k]}</strong> ·{" "}
                          {detail.medicine[k]}
                        </div>
                      ),
                  )}
                  {detail.medicine.pdf && (
                    <a
                      className="textlink"
                      download="bula.pdf"
                      href={leafletURL(detail.medicine.pdf)}
                    >
                      Baixar bula em PDF
                    </a>
                  )}
                  <small>
                    Use conforme orientação do médico-veterinário. Confirme a
                    disponibilidade pelo WhatsApp.
                  </small>
                </div>
                {presentations(detail).map((item) => (
                  <div className="med-info" key={item.id}>
                    <strong>{item.pack}</strong>
                    <Price p={item} />
                    {item.id.startsWith("b-") && (
                      <small>
                        {money(Math.round(item.price / detail.medicine!.count))}{" "}
                        por unidade na caixa
                        {pricing([{ p: detail, qty: detail.medicine!.count }])
                          .total > item.price &&
                          " · Economize " +
                            money(
                              pricing([
                                { p: detail, qty: detail.medicine!.count },
                              ]).total - item.price,
                            ) +
                            " por caixa"}
                      </small>
                    )}
                    {dealLabel(item) && <small>{dealLabel(item)}</small>}
                    {controls(item)}
                  </div>
                ))}
              </>
            ) : (
              <Price p={detail} />
            )}
            {detail.composition && <p>Composição · {detail.composition}</p>}
            {detail.benefits && <p>Benefícios · {detail.benefits}</p>}
            {flags.compare && grams(detail) > 0 && !isBulk(detail) && (
              <small>{money(kilo(detail))}/kg</small>
            )}
            {flags.calculator &&
              (detail.kind === "racoes" || isBulk(detail)) && (
                <Calculator p={detail} />
              )}
            {dealLabel(detail) && (
              <small className="promo-note">{dealLabel(detail)}</small>
            )}
            {isBulk(detail)
              ? (() => {
                  const entered = Number(bulkInput.replace(",", "."));
                  const grams =
                    bulkMode === "grams"
                      ? Math.round(entered)
                      : gramsForBudget(detail.price, Math.round(entered * 100));
                  const available = Math.max(0, MAX_CART_QTY - qty(detail));
                  const amount = Math.min(grams, available);
                  return (
                    <div className="form bulk-picker">
                      <fieldset>
                        <legend>Quero escolher por</legend>
                        <div className="choice">
                          <button
                            type="button"
                            aria-pressed={bulkMode === "grams"}
                            onClick={() => {
                              setBulkMode("grams");
                              setBulkInput("200");
                            }}
                          >
                            Gramas
                          </button>
                          <button
                            type="button"
                            aria-pressed={bulkMode === "money"}
                            onClick={() => {
                              setBulkMode("money");
                              setBulkInput("2");
                            }}
                          >
                            Valor em reais
                          </button>
                        </div>
                      </fieldset>
                      <label>
                        {bulkMode === "grams"
                          ? "Quantidade (g)"
                          : "Quanto quer gastar (R$)"}
                        <input
                          type="number"
                          min="0.01"
                          step={bulkMode === "grams" ? "1" : "0.01"}
                          value={bulkInput}
                          onChange={(e) => setBulkInput(e.target.value)}
                        />
                      </label>
                      <p>
                        {amount > 0
                          ? `${amount} g · ${money(pricing([{ p: detail, qty: amount }]).total)}`
                          : "Informe uma quantidade válida."}
                        {grams > available && available > 0
                          ? ` · Disponível: ${available} g`
                          : ""}
                      </p>
                      <button
                        className="primary"
                        disabled={!amount || grams > available}
                        onClick={() => {
                          change(detail, qty(detail) + grams);
                          view(null);
                        }}
                      >
                        Adicionar {grams > 0 ? `${grams} g` : "ao carrinho"}
                      </button>
                      {presentations(detail).some((item) => qty(item) > 0) && (
                        <small>
                          Já no carrinho: {qty(detail)} g ·{" "}
                          {money(
                            pricing([{ p: detail, qty: qty(detail) }]).total,
                          )}
                        </small>
                      )}
                    </div>
                  );
                })()
              : detail.medicine
                ? null
                : controls(detail)}
            {detail.id.startsWith("p-") && (
              <Ratings key={detail.id} product={detail.id} />
            )}
            {presentations(detail).some((item) => qty(item) > 0) && (
              <button
                className="primary"
                onClick={() => {
                  view(null);
                  toggle(true);
                }}
              >
                Ver carrinho
                <ArrowRight size={18} />
              </button>
            )}
          </div>
        </Modal>
      )}
    </>
  );
}
function App() {
  const [snap, update] = useState<Snapshot>(),
    [bad, error] = useState(false),
    [admin, route] = useState(location.hash === "#admin");
  useEffect(() => {
    const refresh = () =>
      load()
        .then(update)
        .catch(() => error(true));
    function hash() {
      route(location.hash === "#admin");
      window.scrollTo(0, 0);
    }
    function sync(e: StorageEvent) {
      if (e.key === prefix + "catalog" && location.hash !== "#admin") refresh();
    }
    refresh();
    window.addEventListener("hashchange", hash);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener("hashchange", hash);
      window.removeEventListener("storage", sync);
    };
  }, []);
  if (!snap)
    return (
      <main className="empty">
        <Brand />
        <h2>{bad ? "Não foi possível carregar a loja" : "Carregando…"}</h2>
        {bad && (
          <button className="primary" onClick={() => location.reload()}>
            Tentar novamente
          </button>
        )}
      </main>
    );
  return admin ? (
    <Suspense fallback={<main className="empty">Carregando painel…</main>}>
      <Admin snap={snap} update={update} />
    </Suspense>
  ) : (
    <Shop snap={snap} update={update} />
  );
}
createRoot(document.getElementById("root")!).render(<App />);
