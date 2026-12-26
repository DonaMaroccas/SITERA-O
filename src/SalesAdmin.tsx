import { clubEnabled } from "./loyalty";
import { request } from "./api";
import { useState } from "react";
import {
  money,
  linesFor,
  pricing,
  isBulk,
  FOREVER,
  normalize,
  brTime,
  categories,
  type Catalog,
} from "./catalog";
import { defaultClub, loyaltyBalance, type Kit, type Banner } from "./sales";
import { convert } from "./Editor";
const blankKit: Kit = { id: "", name: "", price: 0, items: {} };
const blankBanner: Banner = {
  id: "",
  title: "",
  text: "",
  target: "offers",
  photo: "",
  start: 0,
  end: FOREVER,
};
const local = (time: number) =>
  new Date(time - 10800000).toISOString().slice(0, 16);
const cents = (v: string) => Math.round(Number(v) * 100);
export function SalesAdmin({
  data,
  save,
  busy,
}: {
  data: Catalog;
  save: (d: Catalog, msg: string) => Promise<boolean>;
  busy: boolean;
}) {
  const { kits = [], banners = [], products } = data;
  const [k, kit] = useState(blankKit),
    [b, banner] = useState(blankBanner),
    [q, search] = useState(""),
    [error, fail] = useState(""),
    [loading, wait] = useState(false);
  const lines = linesFor(products, k.items),
    subtotal = pricing(lines).total;
  const [club, set] = useState(data.club || defaultClub);
  const [demo, simulate] = useState(10000);
  const estimate = loyaltyBalance(club, demo, 0);
  const options = products.filter(
    (p) =>
      !k.items[p.id] &&
      normalize(p.brand + " " + p.name + " " + p.pack).includes(normalize(q)),
  );
  const change = (id: string, n: number) => {
    const items = { ...k.items };
    if (n) items[id] = n;
    else delete items[id];
    kit({ ...k, items });
  };
  function reorder(i: number, n: number) {
    const next = [...banners];
    next.splice(n, 0, ...next.splice(i, 1));
    void save({ ...data, banners: next }, "Ordem atualizada.");
  }
  return (
    <>
      <section className="panel club">
        <h2>Kits e combos</h2>
        <p>
          Selecione pelo menos dois produtos diferentes. Cada kit tem preço
          próprio e não acumula promoções dos itens. Se o preço normal cair
          abaixo do kit, ele sai da vitrine.
        </p>
        <form
          className="form"
          onSubmit={async (e) => {
            e.preventDefault();
            const item = { ...k, id: k.id || "k-" + crypto.randomUUID() };
            if (
              await save(
                {
                  ...data,
                  kits: k.id
                    ? kits.map((x) => (x.id === k.id ? item : x))
                    : [...kits, item],
                },
                "Kit salvo.",
              )
            ) {
              kit(blankKit);
              search("");
            }
          }}
        >
          <label>
            Nome do kit
            <input
              required
              maxLength={80}
              value={k.name}
              onChange={(e) => kit({ ...k, name: e.target.value })}
            />
          </label>
          <label>
            Buscar itens do kit
            <input
              type="search"
              value={q}
              onChange={(e) => search(e.target.value)}
            />
          </label>
          <select
            aria-label="Adicionar ao kit"
            value=""
            disabled={lines.length >= 20}
            onChange={(e) => {
              const p = products.find((p) => p.id === e.target.value);
              if (p) change(p.id, isBulk(p) ? 100 : 1);
              search("");
            }}
          >
            <option value="">Adicionar produto</option>
            {options.map((p) => (
              <option key={p.id} value={p.id}>
                {p.brand} {p.name} {p.pack}
              </option>
            ))}
          </select>
          {lines.map(({ p, qty }) => (
            <div className="kitline" key={p.id}>
              <span>
                {p.name} {p.pack} · {isBulk(p) ? "g" : "un."}
              </span>
              <input
                aria-label={"Quantidade " + p.name}
                type="number"
                min={1}
                max={99999}
                value={qty}
                onChange={(e) => change(p.id, Number(e.target.value))}
              />
              <button
                type="button"
                aria-label={"Remover " + p.name}
                onClick={() => change(p.id, 0)}
              >
                ×
              </button>
            </div>
          ))}
          <small>Comprados à parte · {money(subtotal)}</small>
          <label>
            Preço do kit (R$)
            <input
              type="number"
              step=".01"
              min=".01"
              required
              max={Math.max(1, subtotal - 1) / 100}
              value={k.price ? k.price / 100 : ""}
              onChange={(e) => kit({ ...k, price: cents(e.target.value) })}
            />
          </label>
          <button className="primary" disabled={busy || lines.length < 2}>
            Salvar kit
          </button>
          {k.id && (
            <button type="button" onClick={() => kit(blankKit)}>
              Cancelar edição
            </button>
          )}
        </form>
        {kits.map((x) => (
          <div className="mini" key={x.id}>
            <b>
              {x.name} · {money(x.price)}
            </b>
            <div className="clubtabs">
              <button onClick={() => kit(x)}>Editar kit</button>
              <button
                disabled={busy}
                onClick={async () => {
                  if (
                    confirm("Excluir kit?") &&
                    (await save(
                      { ...data, kits: kits.filter((y) => y.id !== x.id) },
                      "Kit removido.",
                    ))
                  )
                    kit(blankKit);
                }}
              >
                Excluir
              </button>
            </div>
          </div>
        ))}
      </section>
      <section className="panel club">
        <h2>Banners da loja</h2>
        <form
          className="form"
          onSubmit={async (e) => {
            e.preventDefault();
            if (b.end <= b.start) return fail("Confira o período.");
            const item = { ...b, id: b.id || "b-" + crypto.randomUUID() };
            if (
              await save(
                {
                  ...data,
                  banners: b.id
                    ? banners.map((x) => (x.id === b.id ? item : x))
                    : [...banners, item],
                },
                "Banner salvo.",
              )
            ) {
              banner(blankBanner);
              fail("");
            }
          }}
        >
          <label>
            Título do banner
            <input
              required
              maxLength={80}
              value={b.title}
              onChange={(e) => banner({ ...b, title: e.target.value })}
            />
          </label>
          <label>
            Descrição
            <input
              maxLength={180}
              value={b.text}
              onChange={(e) => banner({ ...b, text: e.target.value })}
            />
          </label>
          <label>
            Imagem opcional
            <input
              key={b.id + b.photo.length}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                wait(true);
                try {
                  const blob = await convert(f);
                  const uri = await new Promise<string>((resolve, reject) => {
                    const reader = new FileReader();
                    reader.onload = () => resolve(String(reader.result));
                    reader.onerror = reject;
                    reader.readAsDataURL(blob);
                  });
                  banner((old) => ({ ...old, photo: uri }));
                  fail("");
                } catch {
                  fail("Escolha uma imagem menor, JPG, PNG ou WebP.");
                } finally {
                  wait(false);
                }
              }}
            />
          </label>
          {b.photo && (
            <button type="button" onClick={() => banner({ ...b, photo: "" })}>
              <img width="72" src={b.photo} alt="Prévia" /> Remover imagem
            </button>
          )}
          <label>
            Destino
            <select
              value={b.target}
              onChange={(e) => banner({ ...b, target: e.target.value })}
            >
              <option value="offers">Ofertas</option>
              <option value="kits">Kits</option>
              {[
                ...Object.entries(categories),
                ...data.customCategories.map((c) => [c.id, c.name]),
              ]
                .filter(([id]) => !data.hiddenCategories.includes(id))
                .map(([id, n]) => (
                  <option key={id} value={"category:" + id}>
                    {data.categoryNames[id] || n}
                  </option>
                ))}
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.brand} {p.name} {p.pack}
                </option>
              ))}
            </select>
          </label>
          <small>Período opcional · Brasília</small>
          {(["start", "end"] as const).map((key) => (
            <label key={key}>
              {key === "start" ? "Exibir a partir de" : "Ocultar a partir de"}
              <input
                type="datetime-local"
                value={b[key] === blankBanner[key] ? "" : local(b[key])}
                onChange={(e) =>
                  banner({
                    ...b,
                    [key]: e.target.value
                      ? Date.parse(e.target.value + ":00-03:00")
                      : blankBanner[key],
                  })
                }
              />
            </label>
          ))}
          {error && <p role="alert">{error}</p>}
          <button className="primary" disabled={busy || loading}>
            Salvar banner
          </button>
          {b.id && (
            <button type="button" onClick={() => banner(blankBanner)}>
              Cancelar edição
            </button>
          )}
        </form>
        {banners.map((x, i) => (
          <div key={x.id} className="mini">
            <b>{x.title}</b>
            <small>
              {x.start ? brTime(x.start) : "Imediato"} ·{" "}
              {x.end === FOREVER ? "Sem prazo" : brTime(x.end)}
            </small>
            <div className="clubtabs">
              <button disabled={loading} onClick={() => banner(x)}>
                Editar banner
              </button>
              <button disabled={busy || !i} onClick={() => reorder(i, i - 1)}>
                Subir
              </button>
              <button
                disabled={busy || i === banners.length - 1}
                onClick={() => reorder(i, i + 1)}
              >
                Descer
              </button>
              <button
                disabled={busy}
                onClick={async () => {
                  if (
                    confirm("Excluir banner?") &&
                    (await save(
                      {
                        ...data,
                        banners: banners.filter((y) => y.id !== x.id),
                      },
                      "Banner removido.",
                    ))
                  )
                    banner(blankBanner);
                }}
              >
                Excluir
              </button>
            </div>
          </div>
        ))}
      </section>
      <section className="panel club">
        <h2>Clube Mercado 2 Pets</h2>
        {clubEnabled ? (
          <form
            className="form"
            onSubmit={async (e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              try {
                const result = await request("member", "PATCH", {
                  email: f.get("email"),
                  ref: f.get("ref"),
                  paid: f.get("redeem") ? null : cents(String(f.get("paid"))),
                });
                alert(
                  "Saldo: " +
                    result.points +
                    " pontos. Resgate: " +
                    money(result.benefit),
                );
              } catch {
                alert("Confira o cadastro, a referência e o saldo.");
              }
            }}
          >
            <label>
              E-mail do cliente
              <input type="email" required name="email" />
            </label>
            <label>
              Referência única da operação
              <input name="ref" required pattern="[a-zA-Z0-9_\-]+" />
            </label>
            <label>
              Venda confirmada (R$)
              <input name="paid" type="number" min=".01" step=".01" />
            </label>
            <label className="remember-customer">
              <input name="redeem" type="checkbox" />
              Resgatar uma recompensa
            </label>
            <button className="primary">Registrar operação</button>
          </form>
        ) : (
          <b>Desativado · simulação</b>
        )}
        {!clubEnabled && (
          <p>Nenhum ponto é distribuído. Salvar as regras não ativa o clube.</p>
        )}
        <form
          className="form"
          onSubmit={(e) => {
            e.preventDefault();
            void save({ ...data, club }, "Regras salvas. Clube desativado.");
          }}
        >
          {(["spend", "goal", "reward"] as const).map((key) => (
            <label key={key}>
              {
                {
                  spend: "Valor para ganhar 1 ponto (R$)",
                  goal: "Pontos por recompensa",
                  reward: "Valor do benefício (R$)",
                }[key]
              }
              <input
                required
                type="number"
                min={key === "goal" ? 1 : 0.01}
                step={key === "goal" ? 1 : 0.01}
                value={club[key] / (key === "goal" ? 1 : 100) || ""}
                onChange={(e) =>
                  set({
                    ...club,
                    [key]:
                      key === "goal"
                        ? Number(e.target.value)
                        : cents(e.target.value),
                  })
                }
              />
            </label>
          ))}
          <label>
            Simular compras (R$)
            <input
              type="number"
              min={0}
              step=".01"
              value={demo / 100 || ""}
              onChange={(e) => simulate(cents(e.target.value))}
            />
          </label>
          {club.spend > 0 && club.goal > 0 && (
            <strong>
              {estimate.points} pontos · {money(estimate.credit)} em benefícios
            </strong>
          )}
          <button className="primary" disabled={busy}>
            {clubEnabled ? "Salvar regras" : "Salvar regras inativas"}
          </button>
        </form>
      </section>
    </>
  );
}
