import { useState, useRef, useEffect, type FormEvent } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Copy,
  ShoppingCart,
  Store,
  Truck,
} from "lucide-react";
import { Modal, Photo, Quantity, WhatsApp } from "./ui";
import {
  money,
  lineTotal,
  pricing,
  order,
  whatsapp,
  phone,
  validPhone,
  pretty,
  deliveryZoneFor,
  couponDiscount,
  isBulk,
  type Coupon,
  type Customer,
  type DeliveryRate,
  type GeoPoint,
  type Line,
  type Product,
  type SachetPromotion,
} from "./catalog";
import { demo, geocodeAddress } from "./api";
const blank: Customer = {
  name: "",
  phone: "",
  mode: "Retirada na loja",
  street: "",
  number: "",
  area: "",
  city: "",
  more: "",
  notes: "",
  payment: "A combinar pelo WhatsApp",
  changeFor: "",
};
const customerStorageKey = "m2p-customer-details";
function readSavedCustomer(): Customer {
  try {
    const saved = localStorage.getItem(customerStorageKey);
    if (!saved) return blank;
    const value = JSON.parse(saved) as Partial<Customer>;
    return {
      ...blank,
      ...value,
      name: typeof value.name === "string" ? value.name : "",
      phone: typeof value.phone === "string" ? value.phone : "",
      street: typeof value.street === "string" ? value.street : "",
      number: typeof value.number === "string" ? value.number : "",
      area: typeof value.area === "string" ? value.area : "",
      city: "",
      more: typeof value.more === "string" ? value.more : "",
    };
  } catch {
    return blank;
  }
}
type Props = {
  lines: Line[];
  close: () => void;
  change: (p: Product, n: number) => void;
  dest: string;
  promo: SachetPromotion;
  coupons: Coupon[];
  verify: () => Promise<boolean>;
  deliveryCenter: GeoPoint | null;
  deliveryRates: DeliveryRate[];
};
export function CartPanel({ lines, close, change, dest, promo, coupons, verify, deliveryCenter, deliveryRates }: Props) {
  const [step, go] = useState(0),
    [form, set] = useState(readSavedCustomer),
    [remember, setRemember] = useState(() => {
      try { return localStorage.getItem(customerStorageKey) !== null; } catch { return false; }
    }),
    [error, fail] = useState(""),
    [busy, wait] = useState(false),
    [copied, copy] = useState(false),
    [deliveryMessage, setDeliveryMessage] = useState(""),
    [deliveryNotice, setDeliveryNotice] = useState(""),
    [deliveryMinimumCents, setDeliveryMinimumCents] = useState(0),
    [couponInput, setCouponInput] = useState(""),
    [couponApplied, setCouponApplied] = useState<{ code: string; discount: number } | null>(null),
    [couponMessage, setCouponMessage] = useState(""),
    [resolvedPoint, setResolvedPoint] = useState<GeoPoint | null>(null),
    [resolvedAddress, setResolvedAddress] = useState("");
  const area = useRef<HTMLDivElement>(null);
  useEffect(() => {
    try {
      if (remember) localStorage.setItem(customerStorageKey, JSON.stringify(form));
      else localStorage.removeItem(customerStorageKey);
    } catch {
      // Checkout continues normally when browser storage is unavailable.
    }
  }, [form, remember]);
  const move = (n: number) => {
    fail("");
    copy(false);
    go(n);
    area.current?.scrollTo(0, 0);
  };
  const field = (
    k: keyof Customer,
    title: string,
    hint: string,
    auto = "off",
    max = 90,
    optional = false,
  ) => (
    <label>
      {title}
      <input
        autoComplete={auto}
        maxLength={max}
        required={!optional}
        pattern={optional ? undefined : ".*\\S.*"}
        inputMode={k === "phone" ? "tel" : undefined}
        placeholder={hint}
        value={form[k]}
        onChange={(e) => { set({ ...form, [k]: e.target.value }); if (["street", "number", "area", "city"].includes(k)) { setDeliveryMessage(""); setDeliveryNotice(""); setDeliveryMinimumCents(0); setResolvedPoint(null); setResolvedAddress(""); } }}
      />
    </label>
  );
  const cost = pricing(lines, promo);
  const checkedCoupon = couponApplied ? couponDiscount(coupons, couponApplied.code, cost.total) : null;
  const currentCoupon = checkedCoupon && "coupon" in checkedCoupon
    ? { code: checkedCoupon.coupon.code, discount: checkedCoupon.discount }
    : null;
  const couponAmount = currentCoupon?.discount || 0;
  const total = cost.total - couponAmount;
  const text = order(lines, form, demo, promo, deliveryMessage, currentCoupon || undefined);
  const delivery = form.mode === "Entrega";
  async function review(e: FormEvent) {
    e.preventDefault();
    if (!/^\S+\s+\S+/.test(form.name.trim()))
      return fail("Informe seu nome e sobrenome.");
    if (!validPhone(phone(form.phone)))
      return fail("Confira seu telefone com DDD.");
    wait(true);
    try {
      let nextDeliveryMessage = "";
      let nextDeliveryMinimumCents = 0;
      let nextDeliveryNotice = "";
      if (delivery && deliveryRates.length && deliveryCenter) {
        if (!form.street.trim() || !form.number.trim() || !form.area.trim())
          return fail("Informe rua, número e bairro para calcular o pedido mínimo.");
        const address = [form.street, form.number, form.area, "Rio de Janeiro, RJ, Brasil"]
          .map((part) => part.trim()).filter(Boolean).join(", ");
        let point = resolvedAddress === address ? resolvedPoint : null;
        if (!point) {
          try {
            point = await geocodeAddress(address);
            setResolvedPoint(point);
            setResolvedAddress(address);
          } catch {
            nextDeliveryNotice = "Não conseguimos localizar o endereço automaticamente. A loja confirma a entrega pelo WhatsApp.";
          }
        }
        if (point) {
          const result = deliveryZoneFor(deliveryCenter, deliveryRates, point);
          if (!result.zone) {
            nextDeliveryNotice = "Endereço fora das faixas cadastradas. A entrega será confirmada pelo WhatsApp.";
          } else {
            nextDeliveryMinimumCents = result.zone.feeCents;
            if (total < result.zone.feeCents) return fail(`O pedido mínimo para entrega nessa distância é ${money(result.zone.feeCents)}. Adicione mais ${money(result.zone.feeCents - total)} em produtos para continuar.`);
            nextDeliveryMessage = money(result.zone.feeCents);
            nextDeliveryNotice = `Endereço localizado: até ${(result.zone.radiusMeters / 1000).toLocaleString("pt-BR")} km do depósito.`;
          }
        }
      } else if (delivery) {
        nextDeliveryNotice = "A entrega e o pedido mínimo serão confirmados pelo WhatsApp.";
      }
      if (await verify()) move(2);
      else {
        move(0);
        fail(
          "A loja atualizou os dados. Confira o carrinho antes de continuar.",
        );
      }
      setDeliveryMessage(nextDeliveryMessage);
      setDeliveryMinimumCents(nextDeliveryMinimumCents);
      setDeliveryNotice(nextDeliveryNotice);
    } catch {
      fail("Não foi possível conferir os dados da loja. Tente de novo.");
    } finally {
      wait(false);
    }
  }
  return (
    <Modal
      side
      title={["Meu carrinho", "Dados do pedido", "Revisar pedido"][step]}
      close={close}
      back={
        step > 0 && (
          <button
            className="icon"
            aria-label="Voltar"
            onClick={() => move(step - 1)}
          >
            <ArrowLeft />
          </button>
        )
      }
    >
      {!lines.length ? (
        <div className="empty">
          <ShoppingCart size={42} />
          <h3>Seu carrinho está vazio</h3>
          <p>Escolha produtos para começar seu pedido.</p>
          <button onClick={close} className="primary">
            Ver produtos
          </button>
        </div>
      ) : (
        <>
          <div className="drawer-scroll" ref={area}>
            {step === 0 && (
              <>
                {lines.map(({ p, qty }) => (
                  <article className="line" key={p.id}>
                    <Photo item={p} />
                    <div>
                      <b>
                        {p.brand} {p.name}
                      </b>
                      <small>
                        {isBulk(p) ? `${qty} g · ${money(p.price)}/kg` : `${p.pack} · ${money(p.price)} cada`}
                      </small>
                      <div className="between">
                        <Quantity
                          p={p}
                          qty={qty}
                          compact
                          change={(n) => change(p, n)}
                        />
                        <strong>{money(lineTotal(p, qty))}</strong>
                      </div>
                    </div>
                  </article>
                ))}
                <button className="textlink" onClick={close}>
                  Continuar comprando
                </button>
              </>
            )}
            {step === 1 && (
              <form
                id="checkout"
                className="form"
                onSubmit={review}
                onInput={() => fail("")}
              >
                {demo && (
                  <div className="hint">
                    Loja em teste. Use dados fictícios.
                  </div>
                )}
                {field("name", "Nome completo", "Nome e sobrenome", "name")}
                {field(
                  "phone",
                  "Telefone de contato com DDD",
                  "(00) 00000-0000",
                  "tel",
                  20,
                )}
                <label className="remember-customer">
                  <input
                    type="checkbox"
                    checked={remember}
                    onChange={(event) => setRemember(event.target.checked)}
                  />
                  Lembrar meus dados neste aparelho
                </label>
                <fieldset>
                  <legend>Como quer receber?</legend>
                  <div className="choice">
                    {(["Retirada na loja", "Entrega"] as const).map((v) => (
                      <button
                        key={v}
                        type="button"
                        aria-pressed={form.mode === v}
                        onClick={() => { set({ ...form, mode: v }); setDeliveryMessage(""); setDeliveryMinimumCents(0); }}
                      >
                        {v === "Entrega" ? (
                          <Truck size={19} />
                        ) : (
                          <Store size={19} />
                        )}
                        {v}
                      </button>
                    ))}
                  </div>
                </fieldset>
                {delivery && (
                  <>
                    {field(
                      "street",
                      "Rua ou avenida",
                      "Endereço para entrega",
                      "address-line1",
                    )}
                    <div className="pair">
                      {field("number", "Número", "Nº ou s/n", "off", 15)}
                      {field(
                        "more",
                        "Referência (opcional)",
                        "Próximo a..., portão...",
                        "address-line2",
                        60,
                        true,
                      )}
                    </div>
                    {field(
                      "area",
                      "Bairro",
                      "Bairro de entrega",
                      "address-level3",
                    )}
                    <small>
                      Ao revisar o pedido, o site usa o endereço digitado para calcular a distância e consultar o pedido mínimo. O frete e o prazo são confirmados pelo WhatsApp.
                    </small>
                  </>
                )}
                <label>
                  Forma de pagamento
                  <select
                    value={form.payment}
                    onChange={(e) => set({ ...form, payment: e.target.value })}
                  >
                    {[
                      blank.payment,
                      "Pix",
                      "Cartão de crédito",
                      "Cartão de débito",
                      "Dinheiro",
                    ].map((v) => (
                      <option key={v}>{v}</option>
                    ))}
                  </select>
                </label>
                {form.payment === "Dinheiro" && (
                  <label>
                    Troco para (opcional, R$)
                    <input
                      type="number"
                      min="0.01"
                      step="0.01"
                      inputMode="decimal"
                      placeholder="Ex. 200,00"
                      value={form.changeFor}
                      onChange={(e) => set({ ...form, changeFor: e.target.value })}
                    />
                  </label>
                )}
                <label>
                  Observações (opcional)
                  <textarea
                    rows={3}
                    maxLength={280}
                    placeholder="Algum detalhe para a loja?"
                    value={form.notes}
                    onChange={(e) => set({ ...form, notes: e.target.value })}
                  />
                </label>
                <div className="coupon-entry">
                  <label htmlFor="checkout-coupon">Cupom de desconto (opcional)</label>
                  <div className="coupon-controls">
                    <input
                      id="checkout-coupon"
                      value={couponInput}
                      maxLength={24}
                      placeholder="Digite seu cupom"
                      onChange={(event) => {
                        setCouponInput(event.target.value.toLocaleUpperCase("pt-BR"));
                        setCouponApplied(null);
                        setCouponMessage("");
                      }}
                    />
                    <button type="button" className="secondary" onClick={() => {
                      const result = couponDiscount(coupons, couponInput, cost.total);
                      if ("error" in result) {
                        setCouponApplied(null);
                        setCouponMessage(result.error);
                      } else {
                        setCouponApplied({ code: result.coupon.code, discount: result.discount });
                        setCouponMessage(`Cupom aplicado: -${money(result.discount)}`);
                      }
                    }}>Aplicar</button>
                  </div>
                  {couponMessage && <small role={couponApplied ? "status" : "alert"}>{couponMessage}</small>}
                </div>
                <small>
                  Os dados deste formulário vão na mensagem. O site não guarda
                  seu cadastro.
                </small>
              </form>
            )}
            {step === 2 && (
              <div className="form">
                <div className="hint">
                  {dest
                    ? "WhatsApp da loja · " + pretty(dest)
                    : "A loja ainda não definiu um número. Escolha a conversa no WhatsApp."}
                </div>
                {deliveryNotice && <div className="hint">{deliveryNotice}</div>}
                <pre>{text}</pre>
                <button
                  className="textlink center"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(text);
                      copy(true);
                    } catch {
                      fail("Selecione e copie o texto acima.");
                    }
                  }}
                >
                  {copied ? <Check size={18} /> : <Copy size={18} />}
                  {copied ? "Mensagem copiada" : "Copiar mensagem"}
                </button>
                <small>
                  Você confirma o envio no WhatsApp. A loja confirma a
                  disponibilidade, o pagamento e o frete na conversa.
                </small>
              </div>
            )}
          </div>
          <div className="drawer-bottom">
            {error && <p role="alert">{error}</p>}
            {(cost.discount > 0 || couponAmount > 0) && (
              <div className="between">
                <b>Subtotal</b>
                <span>{money(cost.subtotal)}</span>
              </div>
            )}
            {(cost.discount > 0 || couponAmount > 0) && (
              <div className="between promo-saving">
                <b>Descontos</b>
                <strong>- {money(cost.discount + couponAmount)}</strong>
              </div>
            )}
            {delivery && deliveryMinimumCents > 0 && <div className="between"><b>Pedido mínimo para entrega</b><span>{money(deliveryMinimumCents)}</span></div>}
            <div className="between grand">
              <b>{total < cost.total ? "Total estimado" : "Total dos produtos"}</b>
              <strong>{money(total)}</strong>
            </div>
            {step === 0 && (
              <>
                <small>
                  {demo ? "Produtos e valores de demonstração. " : ""}Frete a
                  combinar, se houver.
                </small>
                <button className="primary" onClick={() => move(1)}>
                  Continuar pedido <ArrowRight size={19} />
                </button>
              </>
            )}
            {step === 1 && (
              <button
                className="primary"
                type="submit"
                form="checkout"
                disabled={busy}
              >
                {busy ? "Conferindo…" : "Revisar pedido"}{" "}
                <ArrowRight size={19} />
              </button>
            )}
            {step === 2 && (
              <a
                className="primary green"
                target="_blank"
                rel="noreferrer noopener"
                href={whatsapp(dest, text)}
              >
                <WhatsApp />
                Finalizar pelo WhatsApp
              </a>
            )}
          </div>
        </>
      )}
    </Modal>
  );
}
