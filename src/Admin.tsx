import {Artwork} from "./Artwork"
import {Insights} from "./Feedback"
import { ShopSettings } from "./ShopSettings";
import { Bulk } from "./Bulk";
import { Copy } from "lucide-react";
import { SalesAdmin } from "./SalesAdmin";
import { Theme } from "./Theme";
import { Promotions } from "./Promotions";
import { useState, type FormEvent } from "react";
import {
  ArrowLeft,
  Download,
  Upload,
  LogOut,
  Package,
  Settings2,
  Plus,
  Trash2,
  Pencil,
  Search,
  LockKeyhole,
} from "lucide-react";
import {
  categories,
  categoryLabel,
  phone,
  pretty,
  matches,
  money,
  isBulk,
  normalize,
  validate,
  validPhone,
  type Catalog,
  type Snapshot,
  type Product,
} from "./catalog";
import { Brand, Photo, Modal, picture } from "./ui";
import { demo, request, persist, load, deletePhoto, uploadPhoto } from "./api";
import { convert, empty, Editor } from "./Editor";
import { DeliveryMap } from "./LazyDeliveryMap";
import type { DeliveryRate } from "./catalog";

const errorMessage = (e: unknown) =>
  e instanceof Error ? e.message : "Tente novamente.";
function OptionList({
  title,
  values,
  add,
  remove,
  rename,
  photoFor,
  setPhoto,
  canRemove,
}: {
  title: string;
  values: string[];
  add: (value: string) => Promise<void>;
  remove: (value: string) => Promise<void>;
  rename?: (value: string, next: string) => Promise<void>;
  photoFor?: (value: string) => string;
  setPhoto?: (value: string, file: File) => Promise<void>;
  canRemove?: (value: string) => boolean;
}) {
  const [draft, setDraft] = useState("");
  return (
    <section className="option-editor">
      <h3>{title}</h3>
      <form
        className="option-add"
        onSubmit={async (e) => {
          e.preventDefault();
          if (!draft.trim()) return;
          await add(draft.trim());
          setDraft("");
        }}
      >
        <input
          aria-label={"Nova opção de " + title.toLowerCase()}
          maxLength={40}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder={"Adicionar " + title.toLowerCase()}
        />
        <button className="secondary">Adicionar</button>
      </form>
      <ul>
        {values.map((value) => (
          <li key={value}>
            <span>{value}</span>
            {rename && (
              <button
                className="icon"
                aria-label={"Editar " + value}
                title="Editar nome"
                onClick={() => {
                  const next = window
                    .prompt("Novo nome da categoria", value)
                    ?.trim();
                  if (next && next !== value) void rename(value, next);
                }}
              >
                <Pencil size={17} />
              </button>
            )}
            {photoFor && setPhoto && (
              <label className="secondary option-photo">
                {photoFor(value) ? (
                  <img
                    src={picture(photoFor(value))}
                    alt={"Foto de " + value}
                  />
                ) : (
                  "Foto"
                )}
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  aria-label={"Escolher foto para " + value}
                  onChange={async (event) => {
                    const file = event.target.files?.[0];
                    event.target.value = "";
                    if (file) await setPhoto(value, file);
                  }}
                />
              </label>
            )}
            <button
              className="icon danger"
              aria-label={"Excluir " + value}
              title={
                canRemove && !canRemove(value)
                  ? "Opção fixa do sistema"
                  : undefined
              }
              disabled={canRemove ? !canRemove(value) : false}
              onClick={() => remove(value)}
            >
              <Trash2 size={17} />
            </button>
          </li>
        ))}
        {!values.length && (
          <li>
            <small>Nenhuma opção criada.</small>
          </li>
        )}
      </ul>
    </section>
  );
}
export function Admin({
  snap,
  update,
}: {
  snap: Snapshot;
  update: (v: Snapshot) => void;
}) {
  const { data, version, admin } = snap;
  const [editor, edit] = useState<Product | null>(null),
    [remove, ask] = useState<Product | null>(null),
    [replacement, replace] = useState<Catalog | null>(null);
  const [settings, tab] = useState(false),
    [term, search] = useState("");
  const [dest, change] = useState(pretty(data.phone));
  const [couponCode, setCouponCode] = useState("");
  const [couponType, setCouponType] = useState<"percent" | "fixed">("percent");
  const [couponValue, setCouponValue] = useState("10");
  const [couponStartsAt, setCouponStartsAt] = useState(() =>
    new Date().toLocaleDateString("sv-SE"),
  );
  const [couponExpiresAt, setCouponExpiresAt] = useState(() => {
    const date = new Date();
    date.setDate(date.getDate() + 30);
    return date.toLocaleDateString("sv-SE");
  });
  const [storeName, setStoreName] = useState("");
  const [storeAddress, setStoreAddress] = useState("");
  const [storeEmbed, setStoreEmbed] = useState("");
  const [editingStore, setEditingStore] = useState<string | null>(null);
  const [mapsKey, setMapsKey] = useState(data.googleMapsKey);
  const [deliveryCenterDraft, setDeliveryCenterDraft] = useState(
    data.deliveryCenter,
  );
  const [zoneRadius, setZoneRadius] = useState("2");
  const [zoneFee, setZoneFee] = useState("0");
  const [editingZone, setEditingZone] = useState<string | null>(null);
  const [error, fail] = useState(""),
    [info, note] = useState(""),
    [busy, wait] = useState(false);
  const clear = () => {
    fail("");
    note("");
  };
  async function save(d: Catalog, msg: string) {
    clear();
    wait(true);
    try {
      update(await persist(d, version));
      note(msg);
      return true;
    } catch (e) {
      fail(errorMessage(e));
      return false;
    } finally {
      wait(false);
    }
  }
  async function login(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    clear();
    wait(true);
    try {
      if (!demo)
        await request("login", "POST", {
          username: new FormData(e.currentTarget).get("username"),
          password: new FormData(e.currentTarget).get("password"),
        });
      const next = await load();
      if (!demo && !next.admin)
        throw new Error("Sessão indisponível. Verifique os cookies.");
      change(pretty(next.data.phone));
      update({ ...next, admin: true });
    } catch (err) {
      fail(errorMessage(err));
    } finally {
      wait(false);
    }
  }
  const upsert = async (p: Product, keepAdding = false) => {
    const old = data.products.find((x) => x.id === p.id);
    const next = data.products.some((x) => x.id === p.id)
      ? data.products.map((x) => (x.id === p.id ? p : x))
      : [p, ...data.products];
    const saved = await save({ ...data, products: next }, "Produto salvo.");
    if (saved) {
      edit(keepAdding ? { ...empty, kind: p.kind, brand: p.brand, pet: p.pet } : null);
      search("");
      if (
        old?.photo &&
        old.photo !== p.photo &&
        !next.some((x) => x.photo === old.photo)
      )
        await deletePhoto(old.photo).catch(() => {});
    }
    return saved;
  };
  function download() {
    const a = document.createElement("a");
    a.download = "mercado-2-pets.json";
    a.href = URL.createObjectURL(
      new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }),
    );
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }
  const [shown, showMore] = useState(60);
  const products = data.products.filter((p) =>
    matches(p, term, undefined, data.customCategories),
  );
  const addCategory = async (name: string) => {
    const key = normalize(name);
    const hiddenBuiltin = Object.entries(categories).find(
      ([id, label]) =>
        data.hiddenCategories.includes(id) &&
        normalize(data.categoryNames[id] || label) === key,
    );
    if (hiddenBuiltin) {
      await save(
        {
          ...data,
          hiddenCategories: data.hiddenCategories.filter(
            (id) => id !== hiddenBuiltin[0],
          ),
        },
        "Categoria restaurada.",
      );
      return;
    }
    if (
      Object.entries(categories).some(
        ([id, item]) => normalize(data.categoryNames[id] || item) === key,
      ) ||
      data.customCategories.some((item) => normalize(item.name) === key)
    ) {
      fail("Essa categoria já existe.");
      return;
    }
    await save(
      {
        ...data,
        customCategories: [
          ...data.customCategories,
          { id: "c-" + crypto.randomUUID(), name },
        ],
      },
      "Categoria criada.",
    );
  };
  const categoryId = (name: string) =>
    data.customCategories.find((item) => item.name === name)?.id ||
    Object.entries(categories).find(
      ([id, label]) => (data.categoryNames[id] || label) === name,
    )?.[0] ||
    "";
  const renameCategory = async (name: string, nextName: string) => {
    const key = normalize(nextName);
    if (
      data.customCategories.some((item) => normalize(item.name) === key) ||
      Object.entries(categories).some(
        ([id, label]) =>
          id !== categoryId(name) &&
          normalize(data.categoryNames[id] || label) === key,
      )
    ) {
      fail("Já existe uma categoria com esse nome.");
      return;
    }
    const item = data.customCategories.find((value) => value.name === name);
    if (item) {
      await save(
        {
          ...data,
          customCategories: data.customCategories.map((value) =>
            value.id === item.id ? { ...value, name: nextName } : value,
          ),
        },
        "Categoria renomeada.",
      );
      return;
    }
    const id = categoryId(name);
    const original = categories[id as keyof typeof categories];
    if (!id || !original) return;
    const categoryNames = { ...data.categoryNames };
    if (normalize(nextName) === normalize(original)) delete categoryNames[id];
    else categoryNames[id] = nextName;
    await save({ ...data, categoryNames }, "Categoria renomeada.");
  };
  const saveCategoryPhoto = async (name: string, file: File) => {
    let uploaded = "";
    try {
      const id = categoryId(name);
      if (!id) return;
      uploaded = await uploadPhoto(await convert(file));
      const previous = data.categoryPhotos[id];
      const saved = await save(
        { ...data, categoryPhotos: { ...data.categoryPhotos, [id]: uploaded } },
        "Foto da categoria salva.",
      );
      if (!saved) await deletePhoto(uploaded);
      else if (previous && previous !== uploaded)
        await deletePhoto(previous).catch(() => {});
    } catch (err) {
      if (uploaded) await deletePhoto(uploaded).catch(() => {});
      fail(errorMessage(err));
    }
  };
  const removeCategory = async (name: string) => {
    const item = data.customCategories.find((value) => value.name === name);
    const builtin = Object.entries(categories).find(
      ([, value]) => value === name,
    );
    if (!item && !builtin) return;
    const id = item?.id || builtin?.[0] || "";
    const oldPhoto = data.categoryPhotos[id];
    const categoryPhotos = { ...data.categoryPhotos };
    delete categoryPhotos[id];
    const nextHidden = builtin
      ? [...data.hiddenCategories, builtin[0]]
      : data.hiddenCategories;
    const nextCustom = item
      ? data.customCategories.filter((value) => value.id !== item.id)
      : data.customCategories;
    const useOther = id !== "outros" && !nextHidden.includes("outros");
    let fallback = useOther
      ? "outros"
      : nextCustom.find((value) => value.name === "Sem categoria")?.id || "";
    let customCategories = nextCustom;
    if (!fallback) {
      const semCategoria = {
        id: "c-" + crypto.randomUUID(),
        name: "Sem categoria",
      };
      customCategories = [...nextCustom, semCategoria];
      fallback = semCategoria.id;
    }
    const removed = await save(
      {
        ...data,
        categoryPhotos,
        customCategories,
        categoryNames: builtin
          ? Object.fromEntries(
              Object.entries(data.categoryNames).filter(
                ([key]) => key !== builtin[0],
              ),
            )
          : data.categoryNames,
        hiddenCategories: nextHidden,
        products: data.products.map((product) =>
          product.kind === (item?.id || builtin?.[0])
            ? { ...product, kind: fallback }
            : product,
        ),
      },
      `Categoria excluída. Os produtos dela foram movidos para ${useOther ? "Outros" : "Sem categoria"}.`,
    );
    if (removed && oldPhoto) await deletePhoto(oldPhoto).catch(() => {});
  };
  const addFacet = async (
    key: "brands" | "packs" | "flavors" | "portes" | "ages",
    name: string,
  ) => {
    if (data[key].some((item) => normalize(item) === normalize(name))) {
      fail("Essa opção já existe.");
      return;
    }
    await save({ ...data, [key]: [...data[key], name] }, "Opção criada.");
  };
  const removeFacet = async (
    key: "brands" | "packs" | "flavors" | "portes" | "ages",
    name: string,
  ) => {
    await save(
      {
        ...data,
        [key]: data[key].filter((item) => item !== name),
        products: data.products.map((product) =>
          (key === "brands"
            ? product.brand
            : key === "packs"
              ? product.pack
              : key === "flavors"
                ? product.flavor
                : key === "portes"
                  ? product.porte
                  : product.age) === name
            ? {
                ...product,
                [key === "brands"
                  ? "brand"
                  : key === "packs"
                    ? "pack"
                    : key === "flavors"
                      ? "flavor"
                      : key === "portes"
                        ? "porte"
                        : "age"]: "",
              }
            : product,
        ),
      },
      "Opção excluída dos produtos.",
    );
  };
  return (
    <div className="admin">
      <header>
        <div className="wrap between">
          <Brand />
          <Theme />
          <a href="#" className="textlink">
            <ArrowLeft size={18} />
            Ver loja
          </a>
        </div>
      </header>
      {!admin ? (
        <main className="login panel">
          <div className="lock">
            <LockKeyhole />
          </div>
          <h1>Área do administrador</h1>
          <form className="form" onSubmit={login}>
            {demo ? (
              <p>
                Teste sem senha. As alterações ficam neste navegador e não
                afetam os outros visitantes.
              </p>
            ) : (
              <>
                <label>
                  Usuário
                  <input
                    type="text"
                    name="username"
                    maxLength={100}
                    required
                    autoComplete="username"
                  />
                </label>
                <label>
                  Senha
                  <input
                    type="password"
                    name="password"
                    maxLength={512}
                    required
                    autoComplete="current-password"
                  />
                </label>
              </>
            )}
            {error && <p role="alert">{error}</p>}
            <button className="primary" disabled={busy}>
              {demo ? "Entrar na demonstração" : "Entrar"}
            </button>
          </form>
        </main>
      ) : (
        <main className="wrap manage">
          <div className="between">
            <h1>Administração</h1>
            <button
              className="textlink"
              onClick={async () => {
                try {
                  if (!demo) await request("login", "DELETE", {});
                  update({ ...snap, admin: false });
                  clear();
                } catch {
                  fail("Erro ao sair. Tente novamente.");
                }
              }}
            >
              <LogOut size={17} />
              Sair
            </button>
          </div>
          {demo && (
            <div className="hint">
              Demonstração sem senha. As alterações ficam só neste navegador.
              Exporte o catálogo para levar os cadastros para outro dispositivo.
            </div>
          )}
          <nav>
            <button
              aria-pressed={!settings}
              onClick={() => {
                tab(false);
                clear();
              }}
            >
              <Package />
              Produtos
            </button>
            <button
              aria-pressed={settings}
              onClick={() => {
                tab(true);
                clear();
              }}
            >
              <Settings2 />
              Configurações
            </button>
          </nav>
          {info && <p role="status">{info}</p>}
          {error && !editor && !remove && !replacement && (
            <p role="alert">{error}</p>
          )}
          {settings ? (
            <div className="panels">
              <ShopSettings key={version} data={data} busy={busy} save={save} />
              <section className="panel">
                <h2>WhatsApp da loja</h2>
                <form
                  className="form"
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const number = phone(dest);
                    if (dest.trim() && !validPhone(number)) {
                      clear();
                      fail("Informe um número brasileiro com DDD.");
                      return;
                    }
                    if (
                      await save(
                        { ...data, phone: number },
                        "WhatsApp atualizado.",
                      )
                    )
                      change(pretty(number));
                  }}
                >
                  <label>
                    Telefone com DDD
                    <input
                      type="tel"
                      placeholder="(00) 00000-0000"
                      value={dest}
                      maxLength={20}
                      onChange={(e) => change(e.target.value)}
                    />
                  </label>
                  <small>
                    Deixe em branco para escolher a conversa ao abrir o
                    WhatsApp.
                  </small>
                  <button className="primary" disabled={busy}>
                    Salvar telefone
                  </button>
                </form>
              </section>
              <section className="panel">
                <h2>Cópia do catálogo</h2>
                <p>
                  Salve os produtos, as promoções e o número da loja em um
                  arquivo JSON.
                </p>
                {!demo && (
                  <small>
                    As fotos ficam no Netlify Blobs e não são incluídas nesse
                    arquivo.
                  </small>
                )}
                <div className="actions">
                  <button className="secondary" onClick={download}>
                    <Download size={17} />
                    Exportar
                  </button>
                  <label className="secondary">
                    <Upload size={17} />
                    Importar
                    <input
                      type="file"
                      accept=".json"
                      onChange={async (e) => {
                        const f = e.target.files?.[0];
                        e.target.value = "";
                        if (!f) return;
                        clear();
                        try {
                          if (f.size > 3800000) throw Error();
                          replace(validate(JSON.parse(await f.text())));
                        } catch {
                          fail(
                            "Arquivo inválido. Selecione um catálogo exportado da loja.",
                          );
                        }
                      }}
                    />
                  </label>
                </div>
              </section>
              <Promotions data={data} save={save} busy={busy} />
              <SalesAdmin data={data} save={save} busy={busy} />
              <section className="panel">
                <h2>Cupons de desconto</h2>
                <p>
                  Crie um código promocional, escolha o desconto e defina o
                  período em que o cliente poderá usar.
                </p>
                <form
                  className="form"
                  onSubmit={async (event) => {
                    event.preventDefault();
                    const code = couponCode.trim().toLocaleUpperCase("pt-BR");
                    if (data.coupons.some((item) => item.code === code)) {
                      fail("Esse código de cupom já existe.");
                      return;
                    }
                    const numericValue = Number(couponValue);
                    if (
                      !/^[A-Z0-9_-]{3,24}$/.test(code) ||
                      !Number.isFinite(numericValue) ||
                      numericValue <= 0 ||
                      couponStartsAt > couponExpiresAt
                    ) {
                      fail("Confira o código, o desconto e as datas do cupom.");
                      return;
                    }
                    const coupon = {
                      id: "cp-" + crypto.randomUUID(),
                      code,
                      type: couponType,
                      value:
                        couponType === "percent"
                          ? Math.round(numericValue)
                          : Math.round(numericValue * 100),
                      startsAt: couponStartsAt,
                      expiresAt: couponExpiresAt,
                      enabled: true,
                    } as const;
                    const saved = await save(
                      { ...data, coupons: [...data.coupons, coupon] },
                      "Cupom criado.",
                    );
                    if (saved) setCouponCode("");
                  }}
                >
                  <label>
                    Código do cupom
                    <input
                      required
                      maxLength={24}
                      value={couponCode}
                      onChange={(event) =>
                        setCouponCode(
                          event.target.value.toLocaleUpperCase("pt-BR"),
                        )
                      }
                      placeholder="Ex.: BEMVINDO10"
                    />
                  </label>
                  <div className="pair">
                    <label>
                      Tipo de desconto
                      <select
                        value={couponType}
                        onChange={(event) => {
                          const next = event.target.value as
                            "percent" | "fixed";
                          setCouponType(next);
                          setCouponValue(next === "percent" ? "10" : "5.00");
                        }}
                      >
                        <option value="percent">Porcentagem (%)</option>
                        <option value="fixed">Valor fixo (R$)</option>
                      </select>
                    </label>
                    <label>
                      {couponType === "percent"
                        ? "Desconto (%)"
                        : "Desconto (R$)"}
                      <input
                        type="number"
                        min={couponType === "percent" ? "1" : "0.01"}
                        max={couponType === "percent" ? "100" : "999999.99"}
                        step={couponType === "percent" ? "1" : "0.01"}
                        required
                        value={couponValue}
                        onChange={(event) => setCouponValue(event.target.value)}
                      />
                    </label>
                  </div>
                  <div className="pair">
                    <label>
                      Válido a partir de
                      <input
                        type="date"
                        required
                        value={couponStartsAt}
                        onChange={(event) =>
                          setCouponStartsAt(event.target.value)
                        }
                      />
                    </label>
                    <label>
                      Validade até
                      <input
                        type="date"
                        required
                        value={couponExpiresAt}
                        onChange={(event) =>
                          setCouponExpiresAt(event.target.value)
                        }
                      />
                    </label>
                  </div>
                  <button className="primary" disabled={busy}>
                    Criar cupom
                  </button>
                </form>
                <ul className="store-admin-list">
                  {data.coupons.map((coupon) => (
                    <li key={coupon.id}>
                      <div>
                        <b>
                          {coupon.code} ·{" "}
                          {coupon.type === "percent"
                            ? `${coupon.value}%`
                            : money(coupon.value)}
                        </b>
                        <small>
                          Válido de {coupon.startsAt} até {coupon.expiresAt}
                        </small>
                      </div>
                      <button
                        className="icon danger"
                        aria-label={`Excluir cupom ${coupon.code}`}
                        onClick={() =>
                          save(
                            {
                              ...data,
                              coupons: data.coupons.filter(
                                (item) => item.id !== coupon.id,
                              ),
                            },
                            "Cupom removido.",
                          )
                        }
                      >
                        <Trash2 size={17} />
                      </button>
                    </li>
                  ))}
                  {!data.coupons.length && (
                    <li>
                      <small>Nenhum cupom cadastrado.</small>
                    </li>
                  )}
                </ul>
              </section>
              <section className="panel">
                <h2>Endereços das lojas</h2>
                <p>Cadastre cada unidade para aparecer na página da loja.</p>
                <form
                  className="form"
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const name = storeName.trim();
                    const address = storeAddress.trim();
                    if (!name || !address) return;
                    const pasted = storeEmbed.trim();
                    const embedUrl =
                      pasted.match(/src=["']([^"']+)["']/i)?.[1] || pasted;
                    if (embedUrl) {
                      try {
                        const url = new URL(embedUrl);
                        if (
                          url.protocol !== "https:" ||
                          !["google.com", "www.google.com"].includes(
                            url.hostname,
                          ) ||
                          !url.pathname.startsWith("/maps/embed")
                        )
                          throw Error();
                      } catch {
                        fail(
                          "Cole o link do mapa incorporado pelo Google Maps ou deixe esse campo em branco.",
                        );
                        return;
                      }
                    }
                    const stores = editingStore
                      ? data.stores.map((store) =>
                          store.id === editingStore
                            ? {
                                id: store.id,
                                name,
                                address,
                                ...(embedUrl ? { embedUrl } : {}),
                              }
                            : store,
                        )
                      : [
                          ...data.stores,
                          {
                            id: "s-" + crypto.randomUUID(),
                            name,
                            address,
                            ...(embedUrl ? { embedUrl } : {}),
                          },
                        ];
                    const saved = await save(
                      { ...data, stores },
                      editingStore
                        ? "Loja atualizada."
                        : "Endereço da loja cadastrado.",
                    );
                    if (saved) {
                      setStoreName("");
                      setStoreAddress("");
                      setStoreEmbed("");
                      setEditingStore(null);
                    }
                  }}
                >
                  <label>
                    Nome da loja
                    <input
                      maxLength={60}
                      required
                      value={storeName}
                      onChange={(e) => setStoreName(e.target.value)}
                      placeholder="Ex.: Unidade Gardênia Azul"
                    />
                  </label>
                  <label>
                    Endereço completo
                    <input
                      maxLength={240}
                      required
                      value={storeAddress}
                      onChange={(e) => setStoreAddress(e.target.value)}
                      placeholder="Rua, número, bairro, cidade e estado"
                    />
                  </label>
                  <label>
                    Mapa incorporado do Google (opcional)
                    <input
                      value={storeEmbed}
                      onChange={(e) => setStoreEmbed(e.target.value)}
                      placeholder="Cole aqui o link ou o código iframe do Google Maps"
                    />
                  </label>
                  <small>
                    No Google Maps: busque o endereço, clique em Compartilhar →
                    Incorporar um mapa → Copiar HTML. Cole o código aqui. O mapa
                    aparece sem chave da API.
                  </small>
                  <div className="actions">
                    <button className="primary" disabled={busy}>
                      {editingStore ? "Salvar alterações" : "Adicionar loja"}
                    </button>
                    {editingStore && (
                      <button
                        type="button"
                        className="secondary"
                        onClick={() => {
                          setStoreName("");
                          setStoreAddress("");
                          setStoreEmbed("");
                          setEditingStore(null);
                        }}
                      >
                        Cancelar edição
                      </button>
                    )}
                  </div>
                </form>
                <ul className="store-admin-list">
                  {data.stores.map((store) => (
                    <li key={store.id}>
                      <div>
                        <b>{store.name}</b>
                        <small>{store.address}</small>
                      </div>
                      <div className="actions">
                        <button
                          className="icon"
                          aria-label={"Editar " + store.name}
                          title="Editar loja"
                          onClick={() => {
                            setEditingStore(store.id);
                            setStoreName(store.name);
                            setStoreAddress(store.address);
                            setStoreEmbed(store.embedUrl || "");
                          }}
                        >
                          <Pencil size={17} />
                        </button>
                        <button
                          className="icon danger"
                          aria-label={"Excluir " + store.name}
                          onClick={() =>
                            save(
                              {
                                ...data,
                                stores: data.stores.filter(
                                  (item) => item.id !== store.id,
                                ),
                              },
                              "Endereço removido.",
                            )
                          }
                        >
                          <Trash2 size={17} />
                        </button>
                      </div>
                    </li>
                  ))}
                  {!data.stores.length && (
                    <li>
                      <small>Nenhuma loja cadastrada.</small>
                    </li>
                  )}
                </ul>
                <form
                  className="form maps-key-form"
                  onSubmit={async (e) => {
                    e.preventDefault();
                    await save(
                      { ...data, googleMapsKey: mapsKey.trim() },
                      "Chave do mapa salva.",
                    );
                  }}
                >
                  <label>
                    Chave da API Google Maps
                    <input
                      value={mapsKey}
                      maxLength={200}
                      onChange={(e) => setMapsKey(e.target.value)}
                      placeholder="AIza..."
                    />
                  </label>
                  <small>
                    Opcional. O link para abrir a localização funciona sem a
                    chave; para mostrar o mapa, prefira colar o código
                    “Incorporar um mapa” no cadastro da loja. Se usar a API,
                    restrinja a chave ao domínio do site.{" "}
                    <a
                      href="https://developers.google.com/maps/documentation/embed/get-api-key"
                      target="_blank"
                      rel="noreferrer"
                    >
                      Como criar a chave
                    </a>
                  </small>
                  <button className="secondary" disabled={busy}>
                    Salvar chave do mapa
                  </button>
                </form>
              </section>
              <section className="panel">
                <h2>Pedido mínimo para entrega por distância</h2>
                <p>
                  Marque o depósito no mapa e crie círculos por distância. Para
                  endereços dentro de vários círculos, será usada a taxa do
                  círculo menor que alcançar o endereço.
                </p>
                <DeliveryMap
                  center={deliveryCenterDraft}
                  zones={data.deliveryRates}
                  onCenter={setDeliveryCenterDraft}
                />
                <div className="actions zone-map-actions">
                  <small>
                    {deliveryCenterDraft
                      ? `Depósito: ${deliveryCenterDraft.lat.toFixed(5)}, ${deliveryCenterDraft.lng.toFixed(5)}`
                      : "Clique no mapa para marcar o depósito."}
                  </small>
                  <button
                    className="secondary"
                    disabled={!deliveryCenterDraft || busy}
                    onClick={() =>
                      deliveryCenterDraft &&
                      save(
                        { ...data, deliveryCenter: deliveryCenterDraft },
                        "Local do depósito salvo.",
                      )
                    }
                  >
                    Salvar local do depósito
                  </button>
                </div>
                <form
                  className="form zone-form"
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (!deliveryCenterDraft) {
                      fail("Marque o depósito no mapa primeiro.");
                      return;
                    }
                    const radiusMeters = Math.round(Number(zoneRadius) * 1000);
                    const feeCents = Math.round(Number(zoneFee) * 100);
                    if (
                      !Number.isFinite(radiusMeters) ||
                      radiusMeters < 100 ||
                      radiusMeters > 100000 ||
                      !Number.isFinite(feeCents) ||
                      feeCents < 0
                    ) {
                      fail("Confira o raio e o pedido mínimo.");
                      return;
                    }
                    const zone: DeliveryRate = {
                      id: editingZone || "z-" + crypto.randomUUID(),
                      radiusMeters,
                      feeCents,
                    };
                    const deliveryRates = editingZone
                      ? data.deliveryRates.map((item) =>
                          item.id === editingZone ? zone : item,
                        )
                      : [...data.deliveryRates, zone];
                    const saved = await save(
                      {
                        ...data,
                        deliveryCenter: deliveryCenterDraft,
                        deliveryRates: deliveryRates.sort(
                          (a, b) => a.radiusMeters - b.radiusMeters,
                        ),
                      },
                      editingZone
                        ? "Faixa atualizada."
                        : "Faixa de entrega criada.",
                    );
                    if (saved) {
                      setEditingZone(null);
                      setZoneRadius("2");
                      setZoneFee("0");
                    }
                  }}
                >
                  <div className="pair">
                    <label>
                      Distância até (km)
                      <input
                        type="number"
                        min="0.1"
                        max="100"
                        step="0.1"
                        required
                        value={zoneRadius}
                        onChange={(e) => setZoneRadius(e.target.value)}
                      />
                    </label>
                    <label>
                      Pedido mínimo (R$)
                      <input
                        type="number"
                        min="0"
                        max="999999.99"
                        step="0.01"
                        required
                        value={zoneFee}
                        onChange={(e) => setZoneFee(e.target.value)}
                      />
                    </label>
                  </div>
                  <div className="actions">
                    <button className="primary" disabled={busy}>
                      {editingZone ? "Salvar faixa" : "Adicionar faixa"}
                    </button>
                    {editingZone && (
                      <button
                        type="button"
                        className="secondary"
                        onClick={() => {
                          setEditingZone(null);
                          setZoneRadius("2");
                          setZoneFee("0");
                        }}
                      >
                        Cancelar
                      </button>
                    )}
                  </div>
                </form>
                <ul className="store-admin-list">
                  {data.deliveryRates.map((zone, index) => (
                    <li key={zone.id}>
                      <div>
                        <b>
                          Até{" "}
                          {(zone.radiusMeters / 1000).toLocaleString("pt-BR")}{" "}
                          km
                        </b>
                        <small>Pedido mínimo: {money(zone.feeCents)}</small>
                      </div>
                      <div className="actions">
                        <button
                          className="icon"
                          aria-label={`Editar faixa de ${index + 1}`}
                          onClick={() => {
                            setEditingZone(zone.id);
                            setZoneRadius(String(zone.radiusMeters / 1000));
                            setZoneFee((zone.feeCents / 100).toFixed(2));
                          }}
                        >
                          <Pencil size={17} />
                        </button>
                        <button
                          className="icon danger"
                          aria-label={`Excluir faixa de ${index + 1}`}
                          onClick={() =>
                            save(
                              {
                                ...data,
                                deliveryRates: data.deliveryRates.filter(
                                  (item) => item.id !== zone.id,
                                ),
                              },
                              "Faixa removida.",
                            )
                          }
                        >
                          <Trash2 size={17} />
                        </button>
                      </div>
                    </li>
                  ))}
                  {!data.deliveryRates.length && (
                    <li>
                      <small>Nenhuma faixa cadastrada.</small>
                    </li>
                  )}
                </ul>
                <small>
                  O cliente informa rua, número e bairro. O site busca o
                  endereço em um serviço gratuito baseado no OpenStreetMap e
                  calcula a distância até o depósito, aplicando a menor faixa
                  correspondente.
                </small>
              </section>
              <section className="panel option-catalog">
                <h2>Categorias, marcas e tamanhos</h2>
                <p>
                  Crie opções para os produtos. Elas aparecem nos filtros da
                  loja e podem ser excluídas daqui.
                </p>
                <div className="option-lists">
                  <OptionList
                    title="Categorias"
                    values={[
                      ...Object.entries(categories)
                        .filter(([id]) => !data.hiddenCategories.includes(id))
                        .map(([id, name]) => data.categoryNames[id] || name),
                      ...data.customCategories.map((item) => item.name),
                    ]}
                    add={addCategory}
                    remove={removeCategory}
                    rename={renameCategory}
                    photoFor={(name) =>
                      data.categoryPhotos[categoryId(name)] || ""
                    }
                    setPhoto={saveCategoryPhoto}
                  />
                  <OptionList
                    title="Marcas"
                    values={data.brands}
                    add={(value) => addFacet("brands", value)}
                    remove={(value) => removeFacet("brands", value)}
                  />
                  <OptionList
                    title="Pesos e tamanhos"
                    values={data.packs}
                    add={(value) => addFacet("packs", value)}
                    remove={(value) => removeFacet("packs", value)}
                  />
                  <OptionList
                    title="Sabores"
                    values={data.flavors}
                    add={(value) => addFacet("flavors", value)}
                    remove={(value) => removeFacet("flavors", value)}
                  />
                  <OptionList
                    title="Portes"
                    values={data.portes}
                    add={(value) => addFacet("portes", value)}
                    remove={(value) => removeFacet("portes", value)}
                  />
                  <OptionList
                    title="Idades"
                    values={data.ages}
                    add={(value) => addFacet("ages", value)}
                    remove={(value) => removeFacet("ages", value)}
                  />
                </div>
              </section>
            </div>
          ) : (
            <>
              <Artwork data={data}/><Insights products={data.products}/>
              <Bulk key={version} data={data} save={save} busy={busy} />
              <div className="toolbar">
                <div className="searchbox">
                  <Search size={19} />
                  <input
                    placeholder="Buscar produto"
                    aria-label="Buscar produto"
                    value={term}
                    onChange={(e) => { search(e.target.value); showMore(60); }}
                  />
                </div>
                <button
                  className="primary"
                  onClick={() => {
                    clear();
                    edit(empty);
                  }}
                >
                  <Plus size={18} />
                  Novo produto
                </button>
              </div>
              <section className="panel inventory">
                <div className="row labels">
                  <span>Produto</span>
                  <span>Preço</span>
                  <span>Ações</span>
                </div>
                {products.slice(0, shown).map((p) => (
                  <div key={p.id} className="row">
                    <div className="item">
                      <Photo item={p} />
                      <div>
                        <b>
                          {p.brand} {p.name}
                        </b>
                        <small>
                          {[
                            categoryLabel(
                              p.kind,
                              data.customCategories,
                              data.categoryNames,
                            ),
                            isBulk(p) ? "Venda por peso" : p.pack,
                          ]
                            .filter(Boolean)
                            .join(" · ")}
                        </small>
                      </div>
                    </div>
                    <b>
                      {money(p.price)}{p.medicine && (p.medicine.mode==="caixa" ? " / caixa" : " / un.")}{p.medicine?.mode==="ambos" && <small> · {money(p.medicine.boxPrice)} / caixa</small>}
                      {isBulk(p) ? "/kg" : ""}
                    </b>
                    <div className="actions">
                      <button className="secondary" disabled={busy} onClick={() => save({ ...data, products: data.products.map((item) => item.id === p.id ? { ...item, hidden: !item.hidden } : item) }, p.hidden ? "Produto reativado." : "Produto ocultado.")}>{p.hidden ? "Reativar" : "Ocultar"}</button>
                      <button
                        disabled={busy}
                        className="icon"
                        title="Duplicar produto"
                        aria-label={"Duplicar " + p.name}
                        onClick={() => {
                          clear();
                          edit({
                            ...p,
                            id: "",
                            name: p.name.slice(0, 80) + " (cópia)",
                          });
                        }}
                      >
                        <Copy size={17} />
                      </button>
                      <button
                        className="icon"
                        disabled={busy}
                        aria-label={"Editar " + p.name}
                        onClick={() => {
                          clear();
                          edit(p);
                        }}
                      >
                        <Pencil size={18} />
                      </button>
                      <button
                        className="icon danger"
                        disabled={busy}
                        aria-label={"Remover " + p.name}
                        onClick={() => {
                          clear();
                          ask(p);
                        }}
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                  </div>
                ))}
                {products.length > shown && <button type="button" onClick={() => showMore(n => n + 60)}>Mostrar mais ({shown} de {products.length})</button>}
                {!products.length && <p>Nenhum produto encontrado.</p>}
              </section>
            </>
          )}
          {editor && (
            <Editor
              initial={editor}
              close={() => {
                edit(null);
                clear();
              }}
              save={upsert}
              busy={busy}
              error={error}
              customCategories={data.customCategories}
              hiddenCategories={data.hiddenCategories}
              brands={data.brands}
              packs={data.packs}
              flavors={data.flavors}
              portes={data.portes}
              ages={data.ages}
            />
          )}
          {(remove || replacement) && (
            <Modal
              title={remove ? "Remover produto?" : "Substituir catálogo?"}
              close={() => {
                ask(null);
                replace(null);
                clear();
              }}
            >
              <div className="form edit">
                <p>
                  {remove
                    ? "O produto “" + remove.name + "” sairá da loja."
                    : "A importação substituirá o telefone e todos os produtos por " +
                      replacement!.products.length +
                      " itens. Exporte uma cópia antes de continuar."}
                </p>
                {error && <p role="alert">{error}</p>}
                <button
                  disabled={busy}
                  className="primary red"
                  onClick={async () => {
                    if (remove) {
                      const removed = await save(
                        {
                          ...data,
                          kits: data.kits?.filter((k) => !k.items[remove.id]),
                          banners: data.banners?.filter(
                            (b) => b.target !== remove.id,
                          ),
                          promotions: data.promotions.filter(
                            (o) => o.productId !== remove.id,
                          ),
                          products: data.products.filter(
                            (x) => x.id !== remove.id,
                          ),
                        },
                        "Produto removido.",
                      );
                      if (removed) {
                        if (
                          !Object.values(data.categoryPhotos).includes(
                            remove.photo,
                          ) &&
                          !data.products.some(
                            (x) =>
                              x.id !== remove.id && x.photo === remove.photo,
                          )
                        )
                          await deletePhoto(remove.photo).catch(() => {});
                        ask(null);
                      }
                    }
                    if (replacement) {
                      const imported = await save(
                        replacement,
                        "Catálogo importado.",
                      );
                      if (imported) {
                        const keep = new Set(
                          replacement.products.map((p) => p.photo),
                        );
                        for (const old of data.products)
                          if (old.photo && !keep.has(old.photo))
                            await deletePhoto(old.photo).catch(() => {});
                        change(pretty(replacement.phone));
                        replace(null);
                      }
                    }
                  }}
                >
                  {remove ? "Confirmar remoção" : "Confirmar substituição"}
                </button>
                <button
                  className="secondary"
                  onClick={() => {
                    ask(null);
                    replace(null);
                    clear();
                  }}
                >
                  Cancelar
                </button>
              </div>
            </Modal>
          )}
        </main>
      )}
    </div>
  );
}
