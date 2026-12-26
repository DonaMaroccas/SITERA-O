import { useState } from "react";
import { categories, categoryLabel, normalize, type Catalog } from "./catalog";
import {
  preferences,
  labels,
  days,
  type Feature,
  type Options,
} from "./options";
import { convert } from "./Editor";
export function ShopSettings({
  data,
  busy,
  save,
}: {
  data: Catalog;
  busy: boolean;
  save: (d: Catalog, msg: string) => Promise<boolean>;
}) {
  const [o, set] = useState(() => preferences(data)),
    [working, wait] = useState(false),
    [error, fail] = useState(""),
    [shop, select] = useState(data.stores[0]?.id || ""),
    [query, search] = useState("");
  const update = (v: Partial<Options>) => set((old) => ({ ...old, ...v }));
  const ids = [
    ...Object.keys(categories),
    ...data.customCategories.map((c) => c.id),
  ].filter((id) => !data.hiddenCategories.includes(id));
  const order = [...new Set([...o.categoryOrder, ...ids])].filter((id) =>
    ids.includes(id),
  );
  function move(i: number, j: number) {
    const next = [...order];
    next.splice(j, 0, ...next.splice(i, 1));
    update({ categoryOrder: next });
  }
  const slots = o.hours[shop] || days.map(() => "");
  const times = (list: string[]) =>
    update({ hours: { ...o.hours, [shop]: list } });
  const button = (
    <button className="primary" type="submit" disabled={busy || working}>
      Salvar configurações da vitrine
    </button>
  );
  return (
    <form
      className="panel club form control-center"
      onSubmit={async (e) => {
        e.preventDefault();
        fail("");
        try {
          preferences({ ...data, options: o });
          await save({ ...data, options: o }, "Vitrine atualizada.");
        } catch {
          fail("Confira os horários de abertura e fechamento.");
        }
      }}
    >
      <h2>Central de recursos</h2>
      <p>
        Escolha o que aparece na loja. Desativar um recurso preserva os
        cadastros. A fidelidade permanece desligada.
      </p>
      <div className="switches">
        {(Object.keys(labels) as Feature[]).map((k) => (
          <label key={k} className="remember-customer">
            <input
              type="checkbox"
              checked={o.enabled[k]}
              onChange={(e) =>
                update({ enabled: { ...o.enabled, [k]: e.target.checked } })
              }
            />
            {labels[k]}
          </label>
        ))}
      </div>
      {button}
      <details>
        <summary>Personalizar vitrine</summary>
        <div className="form">
          {(["notice", "title", "description"] as const).map((k) => (
            <label key={k}>
              {
                {
                  title: "Título principal",
                  notice: "Aviso no topo",
                  description: "Texto principal",
                }[k]
              }
              <input
                maxLength={k === "notice" ? 130 : k === "title" ? 75 : 150}
                value={o[k]}
                placeholder="Usar padrão"
                onChange={(e) => update({ [k]: e.target.value })}
              />
            </label>
          ))}
          <label>
            Cor de destaque
            <input
              type="color"
              value={o.accent || "#6631cf"}
              onChange={(e) => update({ accent: e.target.value })}
            />
          </label>
          <button
            type="button"
            className="textlink"
            onClick={() => update({ accent: "" })}
          >
            Restaurar cor original
          </button>
          {(["logo", "image"] as const).map((k) => (
            <div key={k}>
              <label>
                {k === "logo" ? "Logotipo" : "Imagem principal"}
                <input
                  type="file"
                  disabled={working}
                  accept="image/png,image/jpeg,image/webp"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    e.target.value = "";
                    if (!file) return;
                    wait(true);
                    fail("");
                    try {
                      const blob = await convert(file);
                      const url = await new Promise<string>(
                        (resolve, reject) => {
                          const r = new FileReader();
                          r.onload = () => resolve(String(r.result));
                          r.onerror = reject;
                          r.readAsDataURL(blob);
                        },
                      );
                      update({ [k]: url });
                    } catch {
                      fail("Escolha uma imagem JPG, PNG ou WebP menor.");
                    } finally {
                      wait(false);
                    }
                  }}
                />
              </label>
              {o[k] && (
                <button type="button" onClick={() => update({ [k]: "" })}>
                  <img src={o[k]} width="80" alt="Prévia" /> Restaurar original
                </button>
              )}
            </div>
          ))}
          <b>Ordem das categorias</b>
          {order.map((k, i) => (
            <div key={k} className="between">
              <span>
                {categoryLabel(k, data.customCategories, data.categoryNames)}
              </span>
              <div className="clubtabs">
                <button
                  type="button"
                  disabled={!i}
                  onClick={() => move(i, i - 1)}
                >
                  Subir
                </button>
                <button
                  type="button"
                  disabled={i === order.length - 1}
                  onClick={() => move(i, i + 1)}
                >
                  Descer
                </button>
              </div>
            </div>
          ))}
          <label>
            Produtos em destaque
            <input
              type="search"
              placeholder="Buscar por nome ou marca"
              value={query}
              onChange={(e) => search(e.target.value)}
            />
          </label>
          <div className="changes">
            {data.products
              .filter((p) =>
                normalize(p.brand + " " + p.name).includes(normalize(query)),
              )
              .map((p) => (
                <label key={p.id} className="remember-customer">
                  <input
                    type="checkbox"
                    checked={o.featured.includes(p.id)}
                    onChange={(e) =>
                      update({
                        featured: e.target.checked
                          ? [...o.featured, p.id]
                          : o.featured.filter((x) => x !== p.id),
                      })
                    }
                  />
                  {p.brand} {p.name} {p.pack}
                </label>
              ))}
          </div>
          {button}
        </div>
      </details>
      <details>
        <summary>Horário de funcionamento</summary>
        {!shop ? (
          <p>Cadastre uma loja primeiro.</p>
        ) : (
          <div className="form">
            <label>
              Unidade
              <select value={shop} onChange={(e) => select(e.target.value)}>
                {data.stores.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </label>
            <small>
              Horário de Brasília. Marque os dias de atendimento. Os demais
              aparecerão como fechados. A loja continua aceitando pedidos pelo
              site.
            </small>
            {days.map((d, i) => {
              const [from, to] = slots[i].split("-");
              return (
                <div className="hoursline" key={d}>
                  <label className="remember-customer">
                    <input
                      type="checkbox"
                      checked={!!from}
                      onChange={(e) =>
                        times(
                          slots.map((s, j) =>
                            j === i
                              ? e.target.checked
                                ? "09:00-18:00"
                                : ""
                              : s,
                          ),
                        )
                      }
                    />
                    {d}
                  </label>
                  {from && (
                    <div className="pair">
                      <label>
                        Abertura
                        <input
                          type="time"
                          required
                          value={from}
                          onChange={(e) =>
                            times(
                              slots.map((s, j) =>
                                i === j ? e.target.value + "-" + to : s,
                              ),
                            )
                          }
                        />
                      </label>
                      <label>
                        Fechamento
                        <input
                          type="time"
                          required
                          value={to}
                          onChange={(e) =>
                            times(
                              slots.map((s, j) =>
                                i === j ? from + "-" + e.target.value : s,
                              ),
                            )
                          }
                        />
                      </label>
                    </div>
                  )}
                </div>
              );
            })}
            <button
              type="button"
              className="textlink"
              onClick={() => {
                const hours = { ...o.hours };
                delete hours[shop];
                update({ hours });
              }}
            >
              Ocultar horários desta unidade
            </button>
            {button}
          </div>
        )}
      </details>
      {error && <p role="alert">{error}</p>}
    </form>
  );
}
