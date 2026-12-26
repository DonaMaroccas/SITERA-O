import { useState, useEffect } from "react";
import { demo, request, read, write } from "./api";
import { updateReport, type Report, type Review } from "./reportData";
import { normalize, type Product } from "./catalog";
async function feedback(body?: object, product?: string) {
  if (!demo)
    return request(
      "feedback" + (product ? "?product=" + product : ""),
      body ? "POST" : "GET",
      body,
    );
  const data = read<Report>("feedback", { counts: {}, reviews: [] });
  if (body)
    write("feedback", updateReport(data, body, true, crypto.randomUUID()));
  return product
    ? {
        reviews: data.reviews.filter(
          (x) => x.product === product && x.approved,
        ),
      }
    : data;
}
let events: string[] = [];
function flush() {
  if (!events.length) return;
  const body = { action: "metrics", events: events.splice(0, 30) };
  if (demo) void feedback(body);
  else
    void fetch("/api/feedback", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      keepalive: true,
    }).catch(() => {});
}
window.addEventListener("pagehide", flush);
export function track(type: string, value: string) {
  if (navigator.doNotTrack === "1") return;
  if (type === "miss" || type === "search") {
    value = normalize(value).trim();
    if (!/^[a-z0-9 .-]{3,48}$/.test(value) || /(?:\D*\d){6}/.test(value))
      return;
  }
  if (!events.length) setTimeout(flush, 5000);
  events.push(type + ":" + value.replace(/^b-/, "p-"));
  if (events.length >= 30) flush();
}
export function Ratings({ product }: { product: string }) {
  const [list, set] = useState<Review[]>([]),
    [msg, status] = useState("");
  useEffect(() => {
    feedback(undefined, product)
      .then((x) => set(x.reviews))
      .catch(() => status("Avaliações indisponíveis."));
  }, [product]);
  return (
    <details className="med-info">
      <summary>
        Avaliações{" "}
        {list.length
          ? "★ " +
            (list.reduce((a, b) => a + b.stars, 0) / list.length).toFixed(1) +
            " (" +
            list.length +
            ")"
          : "· Seja o primeiro"}
      </summary>
      {list.map((r) => (
        <p key={r.id}>
          {"★".repeat(r.stars)} · {r.text}
        </p>
      ))}
      <form
        className="form"
        onSubmit={async (e) => {
          e.preventDefault();
          const f = e.currentTarget,
            d = new FormData(f);
          status("Enviando…");
          try {
            await feedback({
              action: "review",
              product,
              text: d.get("text"),
              stars: Number(d.get("stars")),
            });
            f.reset();
            status("Enviado para aprovação.");
          } catch {
            status("Confira os dados e tente novamente.");
          }
        }}
      >
        <label>
          Nota
          <select name="stars">
            {[5, 4, 3, 2, 1].map((x) => (
              <option key={x} value={x}>
                {"★".repeat(x)}
              </option>
            ))}
          </select>
        </label>
        <label>
          Comentário público, sem dados pessoais
          <textarea maxLength={350} name="text" required />
        </label>
        <button disabled={msg === "Enviando…"} className="primary">
          Enviar avaliação
        </button>
        <small role="status">{msg}</small>
      </form>
    </details>
  );
}
export function Insights({ products }: { products: Product[] }) {
  const [report, set] = useState<Report>(),
    [error, fail] = useState("");
  const name = (id: string) => products.find((p) => p.id === id)?.name || id;
  async function load(body?: object) {
    try {
      flush();
      if (body) await feedback(body);
      set(await feedback());
      fail("");
    } catch {
      fail("Não foi possível atualizar. Tente novamente.");
    }
  }
  return (
    <details
      className="panel club"
      onToggle={(e) => {
        if (e.currentTarget.open) void load();
      }}
    >
      <summary>Interesse e avaliações</summary>
      <button onClick={() => load()}>Atualizar relatório</button>
      {error}
      {report && (
        <>
          <p>
            Interações acumuladas, sem identificação do cliente. Até 20
            resultados por lista.
          </p>
          {Object.entries({
            view: "Produtos vistos",
            add: "Adições ao carrinho",
            search: "Buscas",
            miss: "Buscas sem resultado",
          }).map(([key, title]) => {
            const rows = Object.entries(report.counts)
              .filter(([k]) => k.startsWith(key + ":"))
              .sort((a, b) => b[1] - a[1])
              .slice(0, 20);
            return (
              <section className="mini" key={key}>
                <h3>{title}</h3>
                {!rows.length && "Sem registros"}
                {rows.map(([k, n]) => (
                  <p key={k}>
                    {name(k.split(":")[1])} · {n}
                  </p>
                ))}
              </section>
            );
          })}
          <h3>Avaliações ({report.reviews.length})</h3>
          {report.reviews.map((r) => (
            <div className="mini" key={r.id}>
              <b>
                {name(r.product)} · {r.stars} ★
              </b>
              <p>{r.text}</p>
              {r.approved ? (
                "Publicada"
              ) : (
                <button onClick={() => load({ action: "approve", id: r.id })}>
                  Aprovar
                </button>
              )}{" "}
              <button onClick={() => load({ action: "remove", id: r.id })}>
                Excluir
              </button>
            </div>
          ))}
        </>
      )}
    </details>
  );
}
