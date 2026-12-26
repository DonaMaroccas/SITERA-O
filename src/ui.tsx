import { useEffect, useRef, type ReactNode } from "react";
import { X, Minus, Plus, Trash2, PawPrint, ShoppingCart } from "lucide-react";
import { MAX_CART_QTY, isBulk, type Product } from "./catalog";
const pictures = import.meta.glob("./photos/*.webp", {
  eager: true,
  import: "default",
}) as Record<string, string>;
export const picture = (key: string) =>
  key.startsWith("data:")
    ? key
    : pictures["./photos/" + key + ".webp"] ||
      "/api/image?key=" + encodeURIComponent(key);
export function Photo({ item }: { item: Product }) {
  return item.photo ? (
    <img alt={item.name} src={picture(item.photo)} loading="lazy" />
  ) : (
    <PawPrint size={64} color="#c3a9ea" />
  );
}
export function Brand({ logo }: { logo?: string }) {
  if (logo)
    return (
      <a className="brand" href={import.meta.env.BASE_URL}>
        <img className="shoplogo" src={logo} alt="Mercado 2 Pets" />
      </a>
    );
  return (
    <a
      className="brand"
      href={import.meta.env.BASE_URL}
      aria-label="Mercado 2 Pets, página inicial"
    >
      <img src={import.meta.env.BASE_URL + "patinha.svg"} alt="" />
      <span>
        mercado
        <b>
          2<span>pets</span>
        </b>
      </span>
    </a>
  );
}
export function Modal({
  title,
  close,
  children,
  side = false,
  back,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
  side?: boolean;
  back?: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const box = ref.current!;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    box.showModal();
    return () => {
      box.close();
      document.body.style.overflow = prev;
    };
  }, []);
  return (
    <dialog
      ref={ref}
      className={side ? "drawer" : ""}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
    >
      <div className="modal-inner">
        <div className="modal-title">
          {back}
          <h2>{title}</h2>
          <button className="icon" aria-label="Fechar" onClick={close}>
            <X />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
export function Quantity({
  p,
  qty,
  change,
  compact = false,
}: {
  p: Product;
  qty: number;
  change: (n: number) => void;
  compact?: boolean;
}) {
  const bulk = isBulk(p);
  if (!qty && !compact)
    return (
      <button className="add" onClick={() => change(1)}>
        <ShoppingCart size={18} /> Adicionar
      </button>
    );
  return (
    <div className={"counter " + (compact ? "compact" : "")}>
      <button
        aria-label={
          qty <= (bulk ? 10 : 1) ? "Remover " + p.name : "Diminuir " + p.name
        }
        onClick={() => change(qty - (bulk ? 10 : 1))}
      >
        {qty <= (bulk ? 10 : 1) ? <Trash2 size={16} /> : <Minus size={18} />}
      </button>
      <strong>{bulk ? qty + " g" : qty}</strong>
      <button
        title={qty >= MAX_CART_QTY ? "Limite de quantidade" : "Adicionar mais"}
        aria-label={"Aumentar " + p.name}
        disabled={qty >= MAX_CART_QTY}
        onClick={() => change(qty + (bulk ? 10 : 1))}
      >
        <Plus size={18} />
      </button>
    </div>
  );
}
export function WhatsApp() {
  return (
    <svg
      aria-hidden="true"
      width="21"
      height="21"
      fill="currentColor"
      viewBox="0 0 24 24"
    >
      <path
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
        d="M3.4 16.8a9.9 9.9 0 1 1 3.8 3.8L2 22z"
      />
      <path d="M8.6 6.5c-.7 0-2 1.3-2 2.8 0 2.1 2.7 5.4 5.3 6.7 2.5 1.2 3.8 1.1 4.9.1.5-.5.9-1.8.6-2.1l-2.6-1.3c-.4-.2-.6 0-.8.3l-1 1.1c-1.3-.5-3.1-2.1-3.4-3.1.8-.9 1.3-1.2 1-1.9L9.7 7c-.2-.5-.6-.5-1.1-.5Z" />
    </svg>
  );
}
