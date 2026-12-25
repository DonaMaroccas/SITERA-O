import { createRoot } from "react-dom/client";
import { useEffect, useState } from "react";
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
  money,
  lineTotal,
  isBulk,
  pricing,
  MAX_CART_QTY,
  gramsForBudget,
  type Category,
  type Cart,
  type Product,
  type Snapshot,
} from "./catalog";
import { demo, load, read, write, prefix } from "./api";
import { CartPanel } from "./Cart";
import { Admin } from "./Admin";
import hero from "./amigos.webp";
import "./style.css";

const catPics = ["12", "13", "15", "5", "10", "3", "7", "8", "14", "4"];
const defaultCategoryPics = Object.fromEntries(
  Object.keys(categories).map((key, i) => [key, catPics[i % catPics.length]]),
);
const scroll = () =>
  document.getElementById("destaques")?.scrollIntoView({ block: "start" });
function Hero() {
  return (
    <section className="hero">
      <div className="copy">
        <h1>
          Tudo para o seu pet,
          <br />
          <em>em um só lugar!</em>
        </h1>
        <p>Escolha seus produtos e peça pelo WhatsApp.</p>
        <button onClick={scroll}>
          Ver produtos <ArrowRight size={19} />
        </button>
      </div>
      <div className="pets" aria-hidden="true">
        <span className="orbit" />
        <img src={hero} alt="" fetchPriority="high" />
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
  return (
    <div className="price">
      {p.before > 0 && <del>{money(p.before)}{isBulk(p) ? "/kg" : ""}</del>}
      <strong>{money(p.price)}{isBulk(p) ? "/kg" : ""}</strong>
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
  const [age, selectAge] = useState("");
  const [favs, favorite] = useState<string[]>(() => read("likes", [])),
    [liked, showLikes] = useState(false);
  const [bag, set] = useState<Cart>(() => read("cart", {})),
    [open, toggle] = useState(false),
    [detail, view] = useState<Product | null>(null),
    [bulkMode, setBulkMode] = useState<"grams" | "money">("grams"),
    [bulkInput, setBulkInput] = useState("200");
  const { data } = snap;
  const lines = linesFor(data.products, bag);
  const count = lines.reduce((n, l) => n + (isBulk(l.p) ? 1 : l.qty), 0);
  const qty = (p: Product) => lines.find((l) => l.p.id === p.id)?.qty || 0;
  const change = (p: Product, n: number) => {
    const next = { ...bag };
    if (n <= 0) delete next[p.id];
    else next[p.id] = Math.min(n, MAX_CART_QTY);
    write("cart", next);
    set(next);
  };
  const clean = () => {
    category(undefined);
    search("");
    selectBrand("");
    selectPack("");
    selectFlavor("");
    selectPorte("");
    selectAge("");
    showLikes(false);
  };
  const filter = Boolean(cat || query.trim() || liked || brand || pack || flavor || porte || age);
  const categoryEntries = [
    ...Object.entries(categories).filter(
      ([key]) => !snap.data.hiddenCategories.includes(key),
    ).map(([key, name]) => [key, snap.data.categoryNames[key] || name] as const),
    ...snap.data.customCategories.map(({ id, name }) => [id, name] as const),
  ];
  const categoryName = (key: string) =>
    snap.data.categoryNames[key] || categories[key as keyof typeof categories] ||
    snap.data.customCategories.find((item) => item.id === key)?.name ||
    key;
  useEffect(() => {
    const url = new URL(location.href);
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
  const visible = data.products.filter(
    (p) =>
      matches(p, query, cat, snap.data.customCategories, brand, pack) &&
      (!flavor || p.flavor === flavor) &&
      (!porte || p.porte === porte) &&
      (!age || p.age === age) &&
      (!liked || favs.includes(p.id)),
  );
  if (sort)
    visible.sort((a, b) =>
      sort === "az"
        ? a.name.localeCompare(b.name, "pt-BR")
        : (sort === "high" ? -1 : 1) * (a.price - b.price),
    );
  const controls = (p: Product) => isBulk(p) ? (
    <button className="add" onClick={() => { setBulkMode("grams"); setBulkInput("200"); view(p); }}>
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
        const next = favs.includes(p.id)
          ? favs.filter((v) => v !== p.id)
          : [...favs, p.id];
        favorite(next);
        write("likes", next);
      }}
    >
      <Heart size={20} />
    </button>
  );
  return (
    <>
      <header className="store-head">
        <div className="wrap mast">
          <Brand />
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
        <Hero />
        <nav className="categories" aria-label="Categorias">
          {categoryEntries.map(([key, name], i) => (
            <button
              aria-pressed={cat === key}
              key={key}
              onClick={() => {
                category(key === cat ? undefined : key);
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
                <option key={item} value={item}>{item}</option>
              ))}
            </select>
          </label>
          <label>
            Peso ou tamanho
            <select value={pack} onChange={(e) => selectPack(e.target.value)}>
              <option value="">Todos os pesos e tamanhos</option>
              {snap.data.packs.map((item) => (
                <option key={item} value={item}>{item}</option>
              ))}
            </select>
          </label>
          <label>Sabor<select value={flavor} onChange={(e) => selectFlavor(e.target.value)}><option value="">Todos os sabores</option>{data.flavors.map((item) => <option key={item} value={item}>{item}</option>)}</select></label>
          <label>Porte<select value={porte} onChange={(e) => selectPorte(e.target.value)}><option value="">Todos os portes</option>{data.portes.map((item) => <option key={item} value={item}>{item}</option>)}</select></label>
          <label>Idade<select value={age} onChange={(e) => selectAge(e.target.value)}><option value="">Todas as idades</option>{data.ages.map((item) => <option key={item} value={item}>{item}</option>)}</select></label>
        </div>
        <section id="destaques">
          <div className="between section-top">
            <h2>
              {liked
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
                onChange={(e) => order(e.target.value)}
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
            {visible.map((p) => (
              <article key={p.id} className="card">
                {p.before > 0 && (
                  <span className="badge">
                    {Math.round(100 * (1 - p.price / p.before)) + "% OFF"}
                  </span>
                )}
                {like(p)}
                <button className="product" onClick={() => { setBulkMode("grams"); setBulkInput("200"); view(p); }}>
                  <div className="product-photo">
                    <Photo item={p} />
                  </div>
                  <div className="product-tags" aria-label="Características do produto">
                    {[categoryName(p.kind), p.pet === "ambos" ? "Cães e gatos" : p.pet === "caes" ? "Cães" : "Gatos", p.flavor, p.porte, p.age].filter(Boolean).map((tag, index) => <span key={`${tag}-${index}`}>{tag}</span>)}
                  </div>
                  <small>{p.brand || categoryName(p.kind)}</small>
                  <h3>{p.name}</h3>
                  {p.pack && <span>{p.pack}</span>}
                </button>
                <div className="purchase">
                  <Price p={p} />
                  {p.kind === "saches" && data.sachetPromotion.enabled && (
                    <small className="promo-note">
                      4 por {money(data.sachetPromotion.fourPrice)} · 5 por {money(data.sachetPromotion.fivePrice)}
                    </small>
                  )}
                  {controls(p)}
                </div>
              </article>
            ))}
          </div>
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
            <div className="stores-heading"><div><small>PERTO DE VOCÊ</small><h2 id="stores-title">Nossas lojas</h2></div><p>Escolha uma unidade para ver o endereço e abrir a rota no Google Maps.</p></div>
            <div className="stores-grid">
              {data.stores.map((store) => {
                const query = encodeURIComponent(store.address);
                const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${query}`;
                const embedUrl = store.embedUrl || (data.googleMapsKey ? `https://www.google.com/maps/embed/v1/place?key=${encodeURIComponent(data.googleMapsKey)}&q=${query}` : "");
                return <article className="store-card" key={store.id}>
                  <a className="store-map" href={mapsUrl} target="_blank" rel="noreferrer" aria-label={`Abrir ${store.name} no Google Maps`}>
                    {embedUrl ? <iframe title={`Mapa de ${store.name}`} src={embedUrl} loading="lazy" referrerPolicy="strict-origin-when-cross-origin" allowFullScreen /> : <div className="store-map-placeholder"><MapPin size={32} /><span>Ver localização no mapa</span><small>Toque para abrir no Google Maps</small></div>}
                    <span className="map-open-label"><MapPin size={15} /> Abrir no Maps</span>
                  </a>
                  <div className="store-card-info"><h3>{store.name}</h3><p>{store.address}</p><a href={mapsUrl} target="_blank" rel="noreferrer">Como chegar <ArrowRight size={16} /></a></div>
                </article>;
              })}
            </div>
          </section>
        )}
      </main>
      <footer>
        <div className="wrap">
          <Brand />
          <small>
            {demo
              ? "Loja de demonstração · Produtos, preços e imagens ilustrativos."
              : "© Mercado 2 Pets"}
          </small>
          <a href="#admin">
            <ShieldCheck size={17} />
            Área do administrador
          </a>
        </div>
      </footer>
      {count > 0 && !open && (
        <button className="float-cart" onClick={() => toggle(true)}>
          <ShoppingCart size={19} />
          Ver carrinho ({count})<strong>{money(pricing(lines, data.sachetPromotion).total)}</strong>
        </button>
      )}
      {open && (
        <CartPanel
          lines={lines}
          dest={data.phone}
          promo={data.sachetPromotion}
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
            {like(detail)}
            <small>{detail.brand}</small>
            <h2>{detail.name}</h2>
            <p>
              {[
                detail.pack,
              ]
                .filter(Boolean)
                .join(" · ")}
            </p>
            {detail.description && <p>{detail.description}</p>}
            <Price p={detail} />
            {isBulk(detail) ? (() => {
              const entered = Number(bulkInput.replace(",", "."));
              const grams = bulkMode === "grams"
                ? Math.round(entered)
                : gramsForBudget(detail.price, Math.round(entered * 100));
              const available = Math.max(0, MAX_CART_QTY - qty(detail));
              const amount = Math.min(grams, available);
              return <div className="form bulk-picker">
                <fieldset>
                  <legend>Quero escolher por</legend>
                  <div className="choice">
                    <button type="button" aria-pressed={bulkMode === "grams"} onClick={() => { setBulkMode("grams"); setBulkInput("200"); }}>Gramas</button>
                    <button type="button" aria-pressed={bulkMode === "money"} onClick={() => { setBulkMode("money"); setBulkInput("2"); }}>Valor em reais</button>
                  </div>
                </fieldset>
                <label>{bulkMode === "grams" ? "Quantidade (g)" : "Quanto quer gastar (R$)"}
                  <input type="number" min="0.01" step={bulkMode === "grams" ? "1" : "0.01"} value={bulkInput} onChange={(e) => setBulkInput(e.target.value)} />
                </label>
                <p>{amount > 0 ? `${amount} g · ${money(lineTotal(detail, amount))}` : "Informe uma quantidade válida."}{grams > available && available > 0 ? ` · Disponível: ${available} g` : ""}</p>
                <button className="primary" disabled={!amount || grams > available} onClick={() => { change(detail, qty(detail) + grams); view(null); }}>
                  Adicionar {grams > 0 ? `${grams} g` : "ao carrinho"}
                </button>
                {qty(detail) > 0 && <small>Já no carrinho: {qty(detail)} g · {money(lineTotal(detail, qty(detail)))}</small>}
              </div>;
            })() : controls(detail)}
            {qty(detail) > 0 && (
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
    <Admin snap={snap} update={update} />
  ) : (
    <Shop snap={snap} update={update} />
  );
}
createRoot(document.getElementById("root")!).render(<App />);
