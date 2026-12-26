import { useEffect, useState } from "react";
import { Photo } from "./ui";
import { Tag, Clock3, ArrowRight, Plus } from "lucide-react";
import {
  dealLabel,
  dealPrice,
  money,
  isBulk,
  FOREVER,
  type Product,
} from "./catalog";
function Countdown({ end }: { end: number }) {
  const [now, tick] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => tick(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  const sec = Math.max(0, Math.ceil((end - now) / 1000));
  return (
    <small className="deadline">
      <Clock3 size={13} />{" "}
      {Math.floor(sec / 86400) > 0 ? Math.floor(sec / 86400) + "d " : ""}
      {[Math.floor(sec / 3600) % 24, Math.floor(sec / 60) % 60, sec % 60]
        .map((n) => String(n).padStart(2, "0"))
        .join(":")}
    </small>
  );
}
export function Showcase({
  products,
  view,
  add,
  all,
  title,
}: {
  products: Product[];
  view: (p: Product) => void;
  add: (p: Product, n: number) => void;
  all?: () => void;
  title: string;
}) {
  if (!products.length) return null;
  return (
    <section className="shelf">
      <div className="between">
        <h2>
          <Tag size={20} />
          {title}
        </h2>
        {all && (
          <button onClick={all}>
            Ver todas <ArrowRight size={15} />
          </button>
        )}
      </div>
      <div className="belt">
        {products.slice(0, 10).map((p) => {
          const o = p.offer,
            n = o?.units || 1,
            price = o ? dealPrice(o, p) : p.price;
          const saving = o
            ? Math.round((p.price * n) / (isBulk(p) ? 1000 : 1)) - price
            : p.before - price;
          return (
            <article key={p.id}>
              <button className="tileinfo" onClick={() => view(p)}>
                <div className="tilepic">
                  <Photo item={p} />
                </div>
                <div>
                  <b>
                    {p.brand} {p.name}
                  </b>
                  <small>{p.pack}</small>
                  {o && o.end !== FOREVER && <Countdown end={o.end} />}
                  <strong>
                    {o ? dealLabel({ ...p, tiers: [o] }) : money(price)}
                  </strong>
                  {saving > 0 && (
                    <small>
                      <del>{money(price + saving)}</del> · Economize{" "}
                      {money(saving)}
                    </small>
                  )}
                </div>
              </button>
              <button className="quick" onClick={() => add(p, n)}>
                <Plus size={16} />
                {p.kind === "kits"
                  ? "Adicionar kit"
                  : isBulk(p)
                    ? "Adicionar " + n + " g"
                    : "Adicionar " + n + " un."}
              </button>
            </article>
          );
        })}
      </div>
    </section>
  );
}
