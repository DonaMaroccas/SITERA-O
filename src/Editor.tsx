import { useState, type FormEvent } from "react";
import { Upload, Trash2, Save } from "lucide-react";
import { categories, isBulk, type CategoryOption, type Product } from "./catalog";
import { Photo, Modal } from "./ui";
import { deletePhoto, uploadPhoto } from "./api";
export const empty: Product = {
  id: "",
  name: "",
  brand: "",
  pack: "",
  flavor: "",
  porte: "",
  age: "",
  kind: "racoes",
  pet: "caes",
  price: 0,
  before: 0,
  photo: "",
  description: "",
};
export async function convert(file: File): Promise<Blob> {
  if (
    !["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
    file.size > 8000000
  )
    throw new Error("Use uma foto JPG, PNG ou WebP de até 8 MB.");
  const bitmap = await createImageBitmap(file);
  const canvas = document.createElement("canvas");
  const scale = Math.min(1, 520 / Math.max(bitmap.height, bitmap.width));
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const blob = await new Promise<Blob>((resolve, reject) =>
    canvas.toBlob(
      (result) =>
        result ? resolve(result) : reject(new Error("Não foi possível converter a foto.")),
      "image/webp",
      0.78,
    ),
  );
  if (blob.type !== "image/webp" || blob.size > 120000)
    throw new Error("Escolha uma foto menor ou com fundo mais simples.");
  return blob;
}
const preview = (blob: Blob) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Não foi possível abrir a prévia da foto."));
    reader.readAsDataURL(blob);
  });
export function Editor({
  initial,
  close,
  save,
  busy,
  error,
  customCategories,
  hiddenCategories,
  brands,
  packs,
  flavors,
  portes,
  ages,
}: {
  initial: Product;
  close: () => void;
  save: (p: Product) => Promise<boolean>;
  busy: boolean;
  error: string;
  customCategories: CategoryOption[];
  hiddenCategories: string[];
  brands: string[];
  packs: string[];
  flavors: string[];
  portes: string[];
  ages: string[];
}) {
  const [p, set] = useState(initial),
    [selectedPhoto, selectPhoto] = useState<Blob | null>(null),
    [loading, wait] = useState(false),
    [warning, warn] = useState("");
  const input = (
    key: "name" | "brand" | "pack",
    title: string,
    placeholder: string,
    length: number,
  ) => (
    <label>
      {title}
      <input
        list={key === "brand" ? "brand-options" : key === "pack" ? "pack-options" : undefined}
        maxLength={length}
        required={key === "name"}
        value={p[key]}
        placeholder={placeholder}
        onChange={(e) => set({ ...p, [key]: e.target.value })}
      />
      {key === "brand" && <datalist id="brand-options">{brands.map((item) => <option key={item} value={item} />)}</datalist>}
      {key === "pack" && <datalist id="pack-options">{packs.map((item) => <option key={item} value={item} />)}</datalist>}
    </label>
  );
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const values = new FormData(e.currentTarget);
    const cents = (k: string) => Math.round(Number(values.get(k)) * 100);
    const before = cents("before"),
      price = cents("price");
    if (before && before <= price)
      return warn("O preço anterior precisa ser maior que o preço de venda.");
    warn("");
    wait(true);
    let uploaded = "";
    try {
      const photo = selectedPhoto ? await uploadPhoto(selectedPhoto) : p.photo;
      if (selectedPhoto) uploaded = photo;
      const saved = await save({
        ...p,
        photo,
        price,
        before,
        id: p.id || "p-" + crypto.randomUUID(),
      });
      if (!saved && uploaded) await deletePhoto(uploaded);
    } catch (err) {
      if (uploaded) await deletePhoto(uploaded).catch(() => {});
      warn(err instanceof Error ? err.message : "Não foi possível salvar a foto.");
    } finally {
      wait(false);
    }
  }
  return (
    <Modal title={p.id ? "Editar produto" : "Novo produto"} close={close}>
      <form className="form edit" onSubmit={submit}>
        <div className="upload">
          <Photo item={p} />
          <label className="secondary">
            <Upload size={16} />
            {loading ? "Preparando…" : "Escolher foto"}
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              disabled={loading}
              onChange={async (e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                wait(true);
                warn("");
                try {
                  const photo = await convert(f);
                  const uri = await preview(photo);
                  set((v) => ({ ...v, photo: uri }));
                  selectPhoto(photo);
                } catch (err) {
                  warn(err instanceof Error ? err.message : "Foto inválida.");
                } finally {
                  wait(false);
                }
              }}
            />
          </label>
          {p.photo && (
            <button
              type="button"
              aria-label="Remover foto"
              className="icon"
              onClick={() => {
                selectPhoto(null);
                set({ ...p, photo: "" });
              }}
            >
              <Trash2 size={18} />
            </button>
          )}
        </div>
        {input("name", "Nome do produto", "Ex. Ração para cães adultos", 90)}
        {isBulk(p) ? (
          <div className="bulk-product-meta">
            {input("brand", "Marca", "Opcional", 40)}
            <small>O cliente escolhe as gramas ou o valor no pedido. Informe abaixo o preço por quilo.</small>
          </div>
        ) : (
          <div className="pair">
            {input("brand", "Marca", "Opcional", 40)}
            {input("pack", "Peso ou tamanho", "Ex. 10 kg", 32)}
          </div>
        )}
        <div className="pair">
          <label>Sabor<input list="flavor-options" maxLength={40} value={p.flavor} onChange={(e) => set({ ...p, flavor: e.target.value })} placeholder="Ex. Frango" /><datalist id="flavor-options">{flavors.map((item) => <option key={item} value={item} />)}</datalist></label>
          <label>Porte<input list="porte-options" maxLength={32} value={p.porte} onChange={(e) => set({ ...p, porte: e.target.value })} placeholder="Ex. Pequeno" /><datalist id="porte-options">{portes.map((item) => <option key={item} value={item} />)}</datalist></label>
          <label>Idade<input list="age-options" maxLength={32} value={p.age} onChange={(e) => set({ ...p, age: e.target.value })} placeholder="Ex. Filhote" /><datalist id="age-options">{ages.map((item) => <option key={item} value={item} />)}</datalist></label>
        </div>
        <div className="pair">
          <label>
            Categoria
            <select
              value={p.kind}
              onChange={(e) => {
                const kind = e.target.value as Product["kind"];
                const bulk = kind === "granel" || customCategories.some((item) => item.id === kind && ["granel", "a granel"].includes(item.name.trim().normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()));
                set({ ...p, kind, saleUnit: bulk ? "kg" : undefined, ...(bulk ? { pack: "" } : {}) });
              }}
            >
              {[
                ...Object.entries(categories).filter(([k]) =>
                  k !== "caes" && k !== "gatos" && !hiddenCategories.includes(k),
                ),
                ...customCategories.map(({ id, name }) => [id, name]),
              ].map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
            </select>
          </label>
          <label>
            Indicado para
            <select
              value={p.pet}
              onChange={(e) =>
                set({ ...p, pet: e.target.value as Product["pet"] })
              }
            >
              <option value="caes">Cães</option>
              <option value="gatos">Gatos</option>
              <option value="ambos">Cães e gatos</option>
            </select>
          </label>
        </div>
        <div className="pair">
          <label>
            {isBulk(p) ? "Preço por quilo (R$)" : "Preço de venda (R$)"}
            <input
              type="number"
              min=".01"
              step=".01"
              max="999999.99"
              required
              name="price"
              placeholder="0,00"
              defaultValue={p.price ? p.price / 100 : ""}
            />
          </label>
          <label>
            Preço anterior (R$)
            <input
              type="number"
              min=".01"
              max="999999.99"
              step=".01"
              name="before"
              placeholder="Opcional"
              defaultValue={p.before ? p.before / 100 : ""}
            />
          </label>
        </div>
        <label>
          Descrição (opcional)
          <textarea
            rows={2}
            maxLength={420}
            value={p.description}
            onChange={(e) => set({ ...p, description: e.target.value })}
          />
        </label>
        {(warning || error) && <p role="alert">{warning || error}</p>}
        <button className="primary" disabled={busy || loading}>
          <Save size={18} />
          Salvar produto
        </button>
      </form>
    </Modal>
  );
}
