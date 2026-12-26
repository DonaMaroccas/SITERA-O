import { useEffect, useState } from "react";
import { money, isBulk, pricing, type Product } from "./catalog";
import { grams, opening, days, type Schedule } from "./options";
export function Hours({ slots }: { slots: Schedule }) {
  const [now, tick] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => tick(new Date()), 30000);
    return () => clearInterval(timer);
  }, []);
  const state = opening(slots, now);
  return (
    <details className="hours">
      <summary>
        {state.today === "Fechada hoje"
          ? state.today
          : (state.open ? "🟢 Aberta agora" : "Fechada") + " · " + state.today}
      </summary>
      {days.map((day, i) => (
        <small className="between" key={day}>
          {day}
          <b>{slots[i] || "Fechada"}</b>
        </small>
      ))}
    </details>
  );
}
export function kilo(p: Product) {
  return Math.round(
    (pricing([{ p, qty: isBulk(p) ? 1000 : 1 }]).total * 1000) / grams(p),
  );
}
export function Calculator({ p }: { p: Product }) {
  const [amount, set] = useState(""),
    [weight, change] = useState(String(grams(p) || ""));
  const days = Number(weight) / Number(amount);
  return (
    <section className="mini form">
      <strong>Quanto tempo dura a ração?</strong>
      <div className="pair">
        <label>
          Peso total (g)
          <input
            type="number"
            min="1"
            value={weight}
            onChange={(e) => change(e.target.value)}
          />
        </label>
        <label>
          Consumo diário (g)
          <input
            type="number"
            min="1"
            value={amount}
            placeholder="Ex. 200"
            onChange={(e) => set(e.target.value)}
          />
        </label>
      </div>
      <output>
        {Number(weight) > 0 && Number(amount) > 0
          ? "Duração estimada de " +
            days.toLocaleString("pt-BR", { maximumFractionDigits: 1 }) +
            " dias."
          : "Informe o consumo diário de todos os pets que comem desta ração."}
      </output>
    </section>
  );
}
export function Compare({
  products,
  view,
}: {
  products: Product[];
  view: (p: Product) => void;
}) {
  const [daily, setDaily] = useState("");
  const [pet, filter] = useState(""),
    [kind, category] = useState("racoes");
  const list = products
    .filter(
      (p) =>
        grams(p) > 0 &&
        (!pet || p.pet === pet || p.pet === "ambos") &&
        (!kind ||
          (kind === "racoes" && (p.kind === "racoes" || isBulk(p))) ||
          kind === p.kind),
    )
    .sort((a, b) => kilo(a) - kilo(b));
  return (
    <div className="edit form club">
      <div className="pair">
        <label>
          Categoria
          <select value={kind} onChange={(e) => category(e.target.value)}>
            <option value="racoes">Rações e granel</option>
            <option value="areias">Areias</option>
            <option value="saches">Sachês</option>
            <option value="">Todas</option>
          </select>
        </label>
        <label>
          Pet
          <select value={pet} onChange={(e) => filter(e.target.value)}>
            <option value="">Todos</option>
            <option value="caes">Cães</option>
            <option value="gatos">Gatos</option>
          </select>
        </label>
      </div>
      <small>
        Menor preço por kg primeiro. Cálculo para uma embalagem ou 1 kg a
        granel, sem cupons. Só entram itens com peso conhecido.
      </small>
      <label>
        Consumo diário em gramas
        <input
          type="number"
          min="1"
          placeholder="Ex. 200"
          value={daily}
          onChange={(e) => setDaily(e.target.value)}
        />
      </label>
      {!list.length && <p>Nenhum item com peso em g ou kg.</p>}
      {list.map((p) => (
        <button
          className="mini compare-item"
          key={p.id}
          onClick={() => view(p)}
        >
          <b>
            {p.brand} {p.name}
          </b>
          <span>
            {isBulk(p) ? "Granel" : p.pack} · {money(kilo(p))}/kg
          </span>
          <small>
            {money(p.price)}
            {isBulk(p) ? "/kg" : ""}
            {Number(daily) > 0
              ? " · " +
                (grams(p) / Number(daily)).toFixed(1).replace(".", ",") +
                " dias · " +
                money(Math.round((kilo(p) * Number(daily)) / 1000)) +
                "/dia"
              : ""}
          </small>
          {p.composition && <small>Composição · {p.composition}</small>}
          {p.benefits && <small>Benefícios · {p.benefits}</small>}
        </button>
      ))}
    </div>
  );
}
