import { useState } from "react";
import {
  activeProducts,
  dealPrice,
  isBulk,
  money,
  type Catalog,
} from "./catalog";
import { preferences, configured } from "./options";
import { picture } from "./ui";
export function Artwork({ data }: { data: Catalog }) {
  const [id, select] = useState(""),
    [story, tall] = useState(false),
    [error, fail] = useState("");
  const opts = preferences(data);
  async function generate() {
    try {
      fail("");
      const p = activeProducts(configured(data, opts), Date.now()).find(
        (x) => x.id === id,
      )!;
      const c = document.createElement("canvas"),
        g = c.getContext("2d")!;
      c.width = 1080;
      c.height = story ? 1920 : 1080;
      const top = (c.height - 1080) / 2;
      g.fillStyle = opts.accent || "#51289c";
      g.fillRect(0, 0, 1080, c.height);
      g.translate(0, top);
      function panel(
        x: number,
        y: number,
        w: number,
        h: number,
        color: string,
      ) {
        g.fillStyle = color;
        g.beginPath();
        g.roundRect(x, y, w, h, 50);
        g.fill();
      }
      async function image(
        url: string,
        x: number,
        y: number,
        w: number,
        h: number,
      ) {
        const img = new Image();
        img.src = url;
        await img.decode();
        const scale = Math.min(w / img.width, h / img.height);
        g.drawImage(
          img,
          x + (w - img.width * scale) / 2,
          y + (h - img.height * scale) / 2,
          img.width * scale,
          img.height * scale,
        );
      }
      function label(s: string, y: number, size: number, color = "#21143c") {
        g.fillStyle = color;
        g.textAlign = "center";
        g.font = "bold " + size + "px sans-serif";
        while (g.measureText(s).width > 880 && size > 22)
          g.font = "bold " + --size + "px sans-serif";
        g.fillText(s, 540, y, 880);
      }
      panel(48, 32, 984, 921, "white");
      if (opts.logo) await image(opts.logo, 220, 47, 640, 100);
      else label("Mercado 2 Pets", 115, 55);
      await image(
        p.photo ? picture(p.photo) : import.meta.env.BASE_URL + "patinha.svg",
        110,
        168,
        860,
        390,
      );
      label([p.brand, p.name].filter(Boolean).join(" "), 636, 56);
      const pack =
        p.medicine?.mode === "caixa"
          ? "Caixa com " + p.medicine.count
          : p.medicine
            ? "Unidade"
            : isBulk(p)
              ? "Por kg"
              : p.pack;
      const offer = p.offer;
      label(
        [
          pack,
          p.medicine?.strength,
          offer
            ? (isBulk(p) ? offer.units + " g" : offer.units + " un.") + " por"
            : "",
        ]
          .filter(Boolean)
          .join(" · "),
        705,
        39,
      );
      panel(110, 745, 860, 170, "#ffdb65");
      label(money(offer ? dealPrice(offer, p) : p.price), 863, 102);
      label(
        "Consulte o estoque pelo WhatsApp " + data.phone,
        1030,
        38,
        "white",
      );
      const a = document.createElement("a");
      a.download = "mercado2pets-" + p.id + ".png";
      a.href = c.toDataURL();
      a.click();
    } catch {
      fail(
        "Não foi possível gerar a arte. Confira as imagens do produto e da loja.",
      );
    }
  }
  return (
    <details className="panel club">
      <summary>Artes promocionais</summary>
      <div className="form">
        <label>
          Produto da arte
          <select value={id} onChange={(e) => select(e.target.value)}>
            <option value="">Escolha um produto</option>
            {data.products.map((p) => (
              <option key={p.id} value={p.id}>
                {p.brand} {p.name} {p.pack}
              </option>
            ))}
          </select>
        </label>
        <label>
          Formato
          <select
            value={Number(story)}
            onChange={(e) => tall(e.target.value === "1")}
          >
            <option value="0">Instagram · quadrado</option>
            <option value="1">Stories e Status · vertical</option>
          </select>
        </label>
        <button disabled={!id} className="primary" onClick={generate}>
          Baixar arte em PNG
        </button>
        {error}
      </div>
    </details>
  );
}
