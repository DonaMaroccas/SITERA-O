import { fromSite, reply } from "../session";

export const config = { path: "/api/geocode" };

let lastRequestAt = 0;
const cache = new Map<string, { lat: number; lng: number; at: number }>();

export default async function geocode(request: Request) {
  if (request.method !== "POST") return reply({}, 405);
  if (!fromSite(request)) return reply({}, 403);

  const body = await request.json().catch(() => null);
  const address = typeof body?.address === "string" ? body.address.trim() : "";
  if (address.length < 8 || address.length > 300) return reply({ error: "Confira o endereço informado." }, 400);

  const key = address.toLocaleLowerCase("pt-BR");
  const cached = cache.get(key);
  if (cached && Date.now() - cached.at < 24 * 60 * 60 * 1000)
    return reply({ lat: cached.lat, lng: cached.lng });

  const waitMs = 1100 - (Date.now() - lastRequestAt);
  if (waitMs > 0) await new Promise((resolve) => setTimeout(resolve, waitMs));
  lastRequestAt = Date.now();

  const url = new URL("https://nominatim.openstreetmap.org/search");
  url.search = new URLSearchParams({ q: address, format: "jsonv2", limit: "1", countrycodes: "br" }).toString();
  const origin = new URL(request.url).origin;
  try {
    const result = await fetch(url, {
      headers: {
        Accept: "application/json",
        "User-Agent": `Mercado2Pets/1.0 (${origin})`,
        Referer: `${origin}/`,
      },
      signal: AbortSignal.timeout(8000),
    });
    if (!result.ok) return reply({ error: "O serviço de busca de endereço está indisponível agora." }, 503);
    const matches = await result.json();
    const first = Array.isArray(matches) ? matches[0] : null;
    const lat = Number(first?.lat);
    const lng = Number(first?.lon);
    if (!Number.isFinite(lat) || !Number.isFinite(lng))
      return reply({ error: "Não encontramos esse endereço. Confira a rua, o número e o bairro." }, 404);
    const point = { lat, lng, at: Date.now() };
    cache.set(key, point);
    return reply({ lat, lng });
  } catch {
    return reply({ error: "Não foi possível consultar o endereço agora. Tente novamente." }, 503);
  }
}
