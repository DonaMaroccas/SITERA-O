import { useState } from "react";
import {
  brTime,
  FOREVER,
  SACHETS,
  normalize,
  overlaps,
  money,
  isBulk,
  lineTotal,
  MAX_CART_QTY,
  type Catalog,
  type Promotion,
} from "./catalog";
import { usePromotionClock } from "./usePromotionClock";

const localTime = (ms: number) =>
  new Date(ms - 3 * 3600000).toISOString().slice(0, 16);
const timestamp = (s: string) => Date.parse(s + ":00-03:00");
const fresh = () => ({
  id: "",
  name: "",
  productId: "",
  type: "price" as Promotion["type"],
  units: "1",
  timed: false,
  value: "",
  start: localTime(Date.now()),
  end: localTime(Date.now() + 86400000),
});
export function Promotions({
  data,
  save,
  busy,
}: {
  data: Catalog;
  save: (data: Catalog, msg: string) => Promise<boolean>;
  busy: boolean;
}) {
  const [draft, set] = useState(fresh);
  const [error, fail] = useState("");
  const [now] = usePromotionClock(data.promotions);
  const products = data.products;
  const product = products.find((p) => p.id === draft.productId);
  const [query, search] = useState("");
  const all = draft.productId === SACHETS;
  const title = (p: (typeof products)[number]) =>
    [p.brand, p.name, p.pack].filter(Boolean).join(" ");
  const matches = products.filter((p) =>
    normalize(query)
      .split(/\s+/)
      .every((word) => normalize(title(p)).includes(word)),
  );
  const bulk = product && isBulk(product);
  const percent = !bulk && draft.type === "percent";
  const units = percent ? 1 : Number(draft.units);
  const value = Math.round(Number(draft.value) * (percent ? 1 : 100));
  const field = (key: Exclude<keyof typeof draft, "timed">) => ({
    value: draft[key],
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
      fail("");
      set({ ...draft, [key]: e.target.value });
    },
  });
  function reset() {
    set(fresh());
    search("");
    fail("");
  }
  return (
    <section className="panel timed-offers">
      <h2>Promoções por quantidade</h2>
      <p>
        Escolha o produto e informe o preço do grupo inteiro. Para oferecer 5
        por R$ 27,50, use quantidade 5 e preço total 27,50.
      </p>
      <form
        className="form"
        onSubmit={async (e) => {
          e.preventDefault();
          if (!product && !all) return fail("Escolha um produto.");
          const start = draft.timed ? timestamp(draft.start) : 0,
            end = draft.timed ? timestamp(draft.end) : FOREVER;
          if (!(end > start))
            return fail("O fim deve ser posterior ao início.");
          if (end <= Date.now())
            return fail("Escolha uma data de término futura.");
          if (
            product &&
            (percent
              ? Math.max(1, Math.round((product.price * (100 - value)) / 100))
              : value) >= lineTotal(product, units)
          )
            return fail(
              "O preço promocional precisa ser menor que o preço normal.",
            );
          const others = data.promotions.filter((o) => o.id !== draft.id);
          const offer: Promotion = {
            id: draft.id || "pr-" + crypto.randomUUID(),
            name: draft.name.trim(),
            productId: draft.productId,
            type: percent ? "percent" : "price",
            units,
            value,
            start,
            end,
          };
          if (others.some((o) => overlaps(o, offer)))
            return fail(
              "Essa quantidade já tem uma promoção no período escolhido. Edite a existente ou use outra quantidade. Descontos percentuais não podem ser combinados.",
            );
          if (
            await save(
              { ...data, promotions: [...others, offer] },
              "Promoção salva.",
            )
          )
            reset();
        }}
      >
        <div className="choice">
          <button
            type="button"
            aria-pressed={!all}
            onClick={() => {
              if (all) set({ ...draft, productId: "" });
              fail("");
            }}
          >
            Produto específico
          </button>
          <button
            type="button"
            aria-pressed={all}
            onClick={() => {
              set({ ...draft, productId: SACHETS, type: "price" });
              search("");
              fail("");
            }}
          >
            Todos os sachês
          </button>
        </div>
        {all ? (
          <small>
            O cliente pode misturar marcas e sabores. Cadastre uma regra para
            cada quantidade desejada.
          </small>
        ) : (
          <>
            <label>
              Buscar produto
              <input
                type="search"
                placeholder="Nome, marca ou embalagem"
                value={query}
                onChange={(e) => {
                  search(e.target.value);
                  set({ ...draft, productId: "" });
                  fail("");
                }}
              />
            </label>
            {query.trim() && !product && matches.length > 0 && (
              <div className="offer-results" aria-label="Resultados da busca">
                {matches.slice(0, 6).map((p) => (
                  <button
                    type="button"
                    key={p.id}
                    onClick={() => {
                      set({ ...draft, productId: p.id });
                      search("");
                      fail("");
                    }}
                  >
                    {title(p)} · {money(p.price)}
                    {isBulk(p) ? "/kg" : ""}
                  </button>
                ))}
              </div>
            )}
            <label>
              Produto
              <select required {...field("productId")}>
                <option value="">
                  {matches.length
                    ? "Selecione um produto"
                    : "Nenhum produto encontrado"}
                </option>
                {matches.map((p) => (
                  <option key={p.id} value={p.id}>
                    {title(p)} · {money(p.price)}
                    {isBulk(p) ? "/kg" : ""}
                  </option>
                ))}
              </select>
            </label>
          </>
        )}
        {!all && !bulk && (
          <label>
            Tipo de promoção
            <select
              value={draft.type}
              onChange={(e) => {
                fail("");
                set({
                  ...draft,
                  type: e.target.value as Promotion["type"],
                  value: "",
                  units: "1",
                });
              }}
            >
              <option value="price">Preço por quantidade</option>
              <option value="percent">Desconto percentual</option>
            </select>
          </label>
        )}
        <div className={percent ? "" : "pair"}>
          {!percent && (
            <label>
              {bulk ? "Quantidade (g)" : "Quantidade"}
              <input
                type="number"
                min="1"
                max={MAX_CART_QTY}
                required
                {...field("units")}
              />
            </label>
          )}
          <label>
            {percent ? "Desconto (%)" : "Preço total (R$)"}
            <input
              type="number"
              min={percent ? 1 : 0.01}
              max={percent ? 99 : 999999.99}
              step={percent ? 1 : 0.01}
              required
              {...field("value")}
            />
          </label>
        </div>
        <label>
          Nome da promoção (opcional)
          <input
            maxLength={60}
            placeholder="Ex. Semana do gato"
            {...field("name")}
          />
        </label>
        <label className="remember-customer">
          <input
            type="checkbox"
            checked={draft.timed}
            onChange={(e) => set({ ...draft, timed: e.target.checked })}
          />
          Definir início e término
        </label>
        {draft.timed && (
          <div className="offer-times">
            <label>
              Início
              <input type="datetime-local" required {...field("start")} />
            </label>
            <label>
              Término
              <input type="datetime-local" required {...field("end")} />
            </label>
          </div>
        )}
        <small>
          {draft.timed
            ? "Horário de Brasília. Durante o período, as ofertas agendadas substituem as contínuas do mesmo grupo."
            : "A oferta vale até você editá-la ou excluí-la."}{" "}
          Uma regra específica de produto tem prioridade sobre a de todos os
          sachês. Cupons continuam disponíveis.
        </small>
        {error && <p role="alert">{error}</p>}
        <button className="primary" disabled={busy}>
          {draft.id ? "Salvar alterações" : "Criar promoção"}
        </button>
        {draft.id && (
          <button type="button" className="textlink" onClick={reset}>
            Cancelar edição
          </button>
        )}
      </form>
      <ul className="store-admin-list">
        {!data.promotions.length && (
          <li>
            <small>Nenhuma promoção cadastrada.</small>
          </li>
        )}
        {[...data.promotions]
          .sort((a, b) => b.end - a.end)
          .map((o) => {
            const p = products.find((x) => x.id === o.productId);
            const status =
              o.end === FOREVER
                ? "Contínua"
                : now < o.start
                  ? "Agendada"
                  : now >= o.end
                    ? "Encerrada"
                    : "Ativa";
            return (
              <li key={o.id}>
                <div>
                  <b>
                    {o.name ||
                      (o.productId === SACHETS
                        ? "Todos os sachês"
                        : p && title(p))}{" "}
                    · {status}
                  </b>
                  <small>
                    {o.name && (p ? title(p) : "Todos os sachês") + " · "}
                    {o.type === "percent"
                      ? o.value + "% OFF"
                      : o.units +
                        (p && isBulk(p) ? " g por " : " por ") +
                        money(o.value)}
                  </small>
                  {o.end !== FOREVER && (
                    <small>
                      {brTime(o.start)} até {brTime(o.end)}
                    </small>
                  )}
                  <div className="actions">
                    <button
                      className="textlink"
                      disabled={busy}
                      onClick={(e) => {
                        fail("");
                        search("");
                        set({
                          ...o,
                          timed: o.end !== FOREVER,
                          value: String(
                            o.type === "percent" ? o.value : o.value / 100,
                          ),
                          units: String(o.units),
                          start: localTime(o.start || Date.now()),
                          end: localTime(
                            o.end === FOREVER ? Date.now() + 86400000 : o.end,
                          ),
                        });
                        e.currentTarget.closest("section")?.scrollIntoView();
                      }}
                    >
                      Editar
                    </button>
                    <button
                      className="textlink"
                      disabled={busy}
                      onClick={async () => {
                        if (
                          window.confirm(
                            "Excluir a promoção de " +
                              (p ? title(p) : "todos os sachês") +
                              "?",
                          ) &&
                          (await save(
                            {
                              ...data,
                              promotions: data.promotions.filter(
                                (x) => x.id !== o.id,
                              ),
                            },
                            "Promoção excluída.",
                          )) &&
                          draft.id === o.id
                        )
                          reset();
                      }}
                    >
                      Excluir
                    </button>
                  </div>
                </div>
              </li>
            );
          })}
      </ul>
    </section>
  );
}
