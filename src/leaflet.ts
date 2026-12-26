import { demo, read, write } from "./api";
export async function uploadLeaflet(file: File) {
  if (file.size > 4000000 || (await file.slice(0, 5).text()) !== "%PDF-")
    throw Error("Use uma bula PDF válida de até 4 MB.");
  if (demo) {
    const reader = new FileReader();
    const id = crypto.randomUUID();
    await new Promise<void>((resolve, reject) => {
      reader.onload = () =>
        write("pdf" + id, reader.result)
          ? resolve()
          : reject(Error("Sem espaço no navegador."));
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
    return id;
  }
  const r = await fetch("/api/leaflet", {
    method: "POST",
    body: file,
    headers: { "Content-Type": "application/pdf" },
  });
  if (!r.ok) throw Error("Não foi possível enviar a bula.");
  return (await r.json()).id as string;
}
export const leafletURL = (id: string) =>
  demo ? read("pdf" + id, "") : "/api/leaflet?id=" + id;
