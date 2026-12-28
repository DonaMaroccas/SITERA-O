import { MAX_PRODUCTS, PRODUCT_LIMIT_LABEL } from "./limits";
import { useState } from "react";
import {
  categories,
  medicineFields,
  medicineKeys,
  type Medicine,
  normalize,
  categoryLabel,
  validate,
  money,
  type Catalog,
  type Product,
} from "./catalog";
import { empty, convert } from "./Editor";
import { uploadPhoto } from "./api";
const headers = [
  "ID",
  "Nome",
  "Marca",
  "Categoria",
  "Animal",
  "Peso ou tamanho",
  "Preço",
  "Preço anterior",
  "Sabor",
  "Porte",
  "Idade",
  "Descrição",
  "Venda de medicamento",
  "Unidades por caixa",
  "Preço da caixa",
  ...medicineKeys.map((k) => medicineFields[k]),
];
type Props = {
  data: Catalog;
  busy: boolean;
  save: (d: Catalog, msg: string) => Promise<boolean>;
};
const raw = (x: unknown) => String(x ?? "").trim();
function price(x: unknown) {
  const v = raw(x)
    .replace(/^R\$\s*/, "")
    .replace(",", ".");
  return /^\d+(\.\d{1,2})?$/.test(v) ? Math.round(Number(v) * 100) : NaN;
}
export function parseTable(rows: unknown[][], data: Catalog) {
  if (rows.length < 2 || rows.length > MAX_PRODUCTS + 1)
    throw Error(`Use de 1 a ${PRODUCT_LIMIT_LABEL} linhas de produtos.`);
  const names = rows[0].map((x) => normalize(raw(x)));
  const keys = headers.map((h) => names.indexOf(normalize(h)));
  if (keys[1] < 0 || keys[6] < 0)
    throw Error(
      "Inclua as colunas Nome e Preço. Use o modelo para conferir os títulos.",
    );
  const byId = new Map(data.products.map(p => [p.id, p]));
  const signature = (p: Product) =>
    JSON.stringify([p.name, p.brand, p.pack, p.flavor, p.porte, p.age].map(normalize));
  const known = new Set(data.products.map(signature));
  const seen = new Set<string>();
  const cats = [
    ...Object.keys(categories),
    ...data.customCategories.map((c) => c.id),
  ];
  const result: Product[] = [];
  rows.slice(1).forEach((r, i) => {
    if (!r.some((x) => raw(x))) return;
    const get = (n: number, initial = "") =>
      keys[n] < 0 ? initial : raw(r[keys[n]]);
    const id = get(0),
      old = byId.get(id);
    const bad = (s: string): never => {
      throw Error("Linha " + (i + 2) + " · " + s);
    };
    if (id && (!old || seen.has(id))) bad("ID desconhecido ou repetido.");
    if (id) seen.add(id);
    const base = old || empty;
    const category = normalize(get(3, base.kind));
    const kind = cats.find(
      (k) =>
        normalize(k) === category ||
        normalize(
          categoryLabel(k, data.customCategories, data.categoryNames),
        ) === category,
    );
    if (!kind || ["caes", "gatos"].includes(kind)) bad("Confira a categoria.");
    const pet = normalize(get(4, old?.pet || "ambos"));
    if (!["caes", "gatos", "ambos"].includes(pet))
      bad("Use cães, gatos ou ambos.");
    const value = price(get(6)),
      before = keys[7] < 0 ? base.before : get(7) ? price(get(7)) : 0;
    if (
      !get(1) ||
      !(value > 0) ||
      !Number.isFinite(before) ||
      (before && before <= value)
    )
      bad("Confira nome, preço e preço anterior.");
    const p: Product = {
      ...base,
      id: id || "p-" + crypto.randomUUID(),
      name: get(1),
      brand: get(2, base.brand),
      kind: kind!,
      pet: pet as Product["pet"],
      pack: get(5, base.pack),
      price: value,
      before,
      flavor: get(8, base.flavor),
      porte: get(9, base.porte),
      age: get(10, base.age),
      description: get(11, base.description),
    };
    const m = base.medicine;
    const mode = normalize(get(12, m?.mode));
    if (mode) {
      if (!["unidade", "caixa", "ambos"].includes(mode))
        bad("Venda de medicamento deve ser unidade, caixa ou ambos.");
      const count =
        mode === "unidade" ? 0 : Number(get(13, String(m?.count ?? "")));
      const boxPrice =
        mode === "ambos" ? price(get(14, String((m?.boxPrice ?? 0) / 100))) : 0;
      if (
        !p.description ||
        (mode !== "unidade" && (!Number.isInteger(count) || count < 1)) ||
        (mode === "ambos" && !(boxPrice > 0))
      )
        bad("Confira descrição, unidades e preço da caixa.");
      const fields = Object.fromEntries(
        medicineKeys.map((k, i) => [k, get(15 + i, m?.[k])]),
      ) as Pick<Medicine, keyof typeof medicineFields>;
      p.medicine = {
        pdf: m?.pdf,
        ...fields,
        mode: mode as Medicine["mode"],
        count,
        boxPrice,
      };
    } else delete p.medicine;
    if (base.kind !== kind) delete p.saleUnit;
    const key = signature(p);
    if (!old && known.has(key))
      bad("Produto já cadastrado. Use o ID para atualizar.");
    known.add(key);
    result.push(p);
  });
  if (!result.length) throw Error("Planilha vazia.");
  return result;
}
export function Bulk({ data, busy, save }: Props) {
  const [items, set] = useState<Product[]>([]),
    [error, fail] = useState(""),
    [working, wait] = useState(false),
    [photoFiles, setPhotoFiles] = useState<File[]>([]);
  const base = new Map(data.products.map((p) => [p.id, p]));
  const merge = (ps: Product[]) => {
    const byId = new Map(ps.map((p) => [p.id, p]));
    return validate({
      ...data,
      products: [
        ...data.products.map((p) => byId.get(p.id) ?? p),
        ...ps.filter((p) => !base.has(p.id)),
      ],
    });
  };
  function preview(ps: Product[]) {
    set([]);
    fail("");
    try {
      if (!ps.length) throw Error("Nenhum produto selecionado.");
      merge(ps);
      set(ps);
    } catch (e) {
      fail((e as Error).message);
    }
  }
  async function download(all: boolean) {
    wait(true);
    fail("");
    try {
      const write = (await import("write-excel-file")).default;
      const rows = all
        ? data.products.map((p) => [
            p.id,
            p.name,
            p.brand,
            p.kind,
            p.pet,
            p.pack,
            p.price / 100,
            p.before ? p.before / 100 : "",
            p.flavor,
            p.porte,
            p.age,
            p.description,
            p.medicine?.mode ?? "",
            p.medicine?.count || "",
            p.medicine?.boxPrice ? p.medicine.boxPrice / 100 : "",
            ...medicineKeys.map((k) => p.medicine?.[k] ?? ""),
          ])
        : [];
      await write(
        [headers, ...rows].map((row) => row.map((value) => ({ value }))),
        {
          fileName: all ? "produtos.xlsx" : "modelo-produtos.xlsx",
          columns: headers.map(() => ({ width: 22 })),
        },
      );
    } catch {
      fail("Falha ao baixar planilha.");
    } finally {
      wait(false);
    }
  }
  return (
    <details className="panel club batch">
      <summary>Importar e exportar Excel</summary>
      <p>
        Até {PRODUCT_LIMIT_LABEL} produtos no total. Vagas disponíveis para novos produtos: {MAX_PRODUCTS - data.products.length}. Atualizações por ID não ocupam vagas.
        Use a primeira aba da planilha .xlsx. Preencha Nome e Preço em reais.
        Para Animal use cães, gatos ou ambos. ID vazio cria um produto. Com ID,
        a linha atualiza o cadastro e mantém a foto. Produtos ausentes
        permanecem na loja. Para medicamentos, preencha a descrição e use
        “unidade”, “caixa” ou “ambos” em Venda de medicamento. Em “ambos”,
        informe o valor unitário em Preço e o da caixa em Preço da caixa.
      </p>
      <div className="clubtabs">
        <button disabled={working} onClick={() => download(false)}>
          Baixar modelo
        </button>
        <button disabled={working} onClick={() => download(true)}>
          Exportar produtos
        </button>
      </div>
      <div className="form">
        <label>Fotos em lote — nomeie cada arquivo com o ID do produto (ex.: p-123.jpg).<input type="file" multiple accept="image/png,image/jpeg,image/webp" disabled={working || busy} onChange={(e) => { setPhotoFiles(Array.from(e.target.files || [])); e.target.value = ""; }} /></label>
        {photoFiles.length > 0 && <div className="mini"><b>Prévia: {photoFiles.length} arquivo(s)</b>{photoFiles.map((file) => { const id = file.name.replace(/\.[^.]+$/, ""); const product = data.products.find((p) => p.id.toLocaleLowerCase() === id.toLocaleLowerCase()); return <p key={file.name}>{file.name} → {product ? product.name : "ID não encontrado"}</p>; })}<button className="primary" disabled={working || busy} onClick={async () => { wait(true); fail(""); try { const updates: Product[] = []; for (const file of photoFiles) { const id = file.name.replace(/\.[^.]+$/, ""); const product = data.products.find((p) => p.id.toLocaleLowerCase() === id.toLocaleLowerCase()); if (product) updates.push({ ...product, photo: await uploadPhoto(await convert(file)) }); } if (!updates.length) throw Error("Nenhum ID de produto corresponde aos nomes dos arquivos."); if (await save({ ...data, products: data.products.map((p) => updates.find((u) => u.id === p.id) || p) }, `${updates.length} foto(s) adicionada(s).`)) setPhotoFiles([]); } catch (e) { fail(e instanceof Error ? e.message : "Não foi possível enviar as fotos."); } finally { wait(false); } }}>Aplicar fotos correspondentes</button></div>}
        <label>
          Importar Excel (.xlsx)
          <input
            disabled={working || busy}
            type="file"
            accept=".xlsx"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (!file) return;
              set([]);
              wait(true);
              try {
                if (file.size > 5000000) throw Error("Limite de 5 MB.");
                const read = (await import("read-excel-file")).default;
                preview(parseTable(await read(file), data));
              } catch (e) {
                fail((e as Error).message);
              } finally {
                wait(false);
              }
            }}
          />
        </label>
      </div>
      {working && <p>Processando…</p>}
      {error && <p role="alert">{error}</p>}
      {!!items.length && (
        <div className="mini">
          <b>Confira {items.length} produtos antes de salvar</b>
          <div className="changes">
            {items.map((p) => (
              <p key={p.id}>
                {p.brand} {p.name} {p.pack} ·{" "}
                {base.has(p.id) ? money(base.get(p.id)!.price) : "Novo"} →{" "}
                <strong>{money(p.price)}</strong>
              </p>
            ))}
          </div>
          <button
            className="primary"
            disabled={working || busy}
            onClick={async () => {
              if (await save(merge(items), "Produtos atualizados.")) set([]);
            }}
          >
            Confirmar alterações
          </button>
          <button onClick={() => set([])}>Cancelar</button>
        </div>
      )}
    </details>
  );
}
