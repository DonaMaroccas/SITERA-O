import { validate, type Catalog, type Snapshot } from "./catalog";
import { example } from "./demo";
export const demo = import.meta.env.MODE === "demo" || import.meta.env.DEV;
export const prefix = demo ? "m2p:demo:1:" : "m2p:1:";
export function read<T>(key: string, initial: T): T {
  try {
    return JSON.parse(localStorage.getItem(prefix + key) ?? "null") ?? initial;
  } catch {
    return initial;
  }
}
export function write(key: string, value: unknown) {
  try {
    localStorage.setItem(prefix + key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}
const conflict =
  "O catálogo foi alterado em outra aba. Recarregue a página antes de editar.";
export async function request(path: string, method = "GET", body?: unknown) {
  const res = await fetch("/api/" + path, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    cache: "no-store",
    credentials: "same-origin",
  });
  if (res.status === 409) throw new Error(conflict);
  if (res.status === 401) throw new Error("Usuário ou senha inválidos.");
  if (res.status === 403) throw new Error("A sessão expirou. Entre novamente.");
  if (res.status === 429)
    throw new Error("Muitas tentativas. Aguarde um minuto.");
  if (res.status === 503)
    throw new Error("Configure o acesso do administrador no servidor.");
  if (!res.ok) throw new Error("Não foi possível concluir. Tente novamente.");
  return res.json();
}
let lastDevGeocodeAt = 0;
const devGeocodeCache = new Map<string, { lat: number; lng: number }>();
export async function geocodeAddress(
  address: string,
): Promise<{ lat: number; lng: number }> {
  let response: Response;
  if (import.meta.env.DEV) {
    const key = address.trim().toLocaleLowerCase("pt-BR");
    const cached = devGeocodeCache.get(key);
    if (cached) return cached;
    const waitMs = 1100 - (Date.now() - lastDevGeocodeAt);
    if (waitMs > 0) await new Promise((resolve) => setTimeout(resolve, waitMs));
    lastDevGeocodeAt = Date.now();
    const url = new URL("https://nominatim.openstreetmap.org/search");
    url.search = new URLSearchParams({
      q: address,
      format: "jsonv2",
      limit: "1",
      countrycodes: "br",
    }).toString();
    response = await fetch(url, {
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(8000),
    });
    if (response.ok) {
      const results = await response.json();
      const first = Array.isArray(results) ? results[0] : null;
      const point = { lat: Number(first?.lat), lng: Number(first?.lon) };
      if (Number.isFinite(point.lat) && Number.isFinite(point.lng)) {
        devGeocodeCache.set(key, point);
        return point;
      }
      throw new Error(
        "Não encontramos esse endereço. Confira a rua, o número e o bairro.",
      );
    }
    throw new Error("O serviço de busca de endereço está indisponível agora.");
  }
  response = await fetch("/api/geocode", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ address }),
    cache: "no-store",
    credentials: "same-origin",
    signal: AbortSignal.timeout(10000),
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok)
    throw new Error(
      result.error || "Não foi possível localizar esse endereço.",
    );
  return { lat: result.lat, lng: result.lng };
}
function local(): Snapshot {
  const item = read("catalog", { data: example, version: "" });
  const data = item.data;
  return { data: validate(data), version: item.version, admin: false };
}
export async function load(): Promise<Snapshot> {
  if (demo) return local();
  const key = "cached-catalog-v2";
  const cached = read<Pick<Snapshot, "data" | "version"> | null>(key, null);
  const result = await request(
    "catalog" +
      (cached?.version ? "?known=" + encodeURIComponent(cached.version) : ""),
  );
  if (cached && result.unchanged) {
    try {
      return { ...result, data: validate(cached.data) };
    } catch {
      return request("catalog");
    }
  }
  if (result.version)
    write(key, { data: result.data, version: result.version });
  return result;
}
export async function persist(
  data: Catalog,
  version: string,
): Promise<Snapshot> {
  const clean = validate(data);
  if (!demo) return request("catalog", "PUT", { data: clean, version });
  if (local().version !== version) throw new Error(conflict);
  const result = { data: clean, version: crypto.randomUUID(), admin: true };
  if (!write("catalog", result))
    throw new Error(
      "Não foi possível salvar. Verifique o espaço e o armazenamento do navegador.",
    );
  return result;
}
export async function uploadPhoto(file: Blob): Promise<string> {
  if (demo) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(new Error("Não foi possível ler a foto."));
      reader.readAsDataURL(file);
    });
  }
  const form = new FormData();
  form.append("file", file, "produto.webp");
  const response = await fetch("/api/image", {
    method: "POST",
    body: form,
    cache: "no-store",
    credentials: "same-origin",
  });
  if (response.status === 403)
    throw new Error("Entre novamente no painel para enviar fotos.");
  if (response.status === 413)
    throw new Error("A foto ficou maior que o limite permitido.");
  if (!response.ok)
    throw new Error("Não foi possível guardar a foto na Netlify.");
  const result = await response.json();
  if (typeof result.key !== "string")
    throw new Error("A Netlify não retornou a chave da foto.");
  return result.key;
}
export async function deletePhoto(key: string): Promise<void> {
  if (demo || !/^img-[0-9a-f-]{36}$/i.test(key)) return;
  const response = await fetch("/api/image?key=" + encodeURIComponent(key), {
    method: "DELETE",
    credentials: "same-origin",
    cache: "no-store",
  });
  if (!response.ok && response.status !== 404)
    throw new Error("Não foi possível remover a foto antiga da Netlify.");
}
