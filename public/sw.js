const cacheName = "m2p-assets-v1";
self.addEventListener("activate", (event) =>
  event.waitUntil(self.clients.claim()),
);
self.addEventListener("fetch", (event) => {
  const request = event.request,
    url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request).catch(
        () =>
          new Response(
            '<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Mercado 2 Pets</title><body style="background:#21143c;color:white;padding:10vw;font:18px system-ui"><h1>Mercado 2 Pets</h1><p>Sem conexão. Volte à internet para consultar preços e finalizar seu pedido.</p><a style="color:#ffda62" href="./">Tentar de novo</a></body></html>',
            { headers: { "Content-Type": "text/html; charset=utf-8" } },
          ),
      ),
    );
    return;
  }
  if (
    !url.pathname.startsWith(
      new URL("assets/", self.registration.scope).pathname,
    )
  )
    return;
  event.respondWith(
    (async () => {
      const cache = await caches.open(cacheName);
      const hit = await cache.match(request);
      if (hit) return hit;
      const res = await fetch(request);
      if (
        res.ok &&
        res.status === 200 &&
        !res.headers.get("content-type")?.includes("text/html")
      ) {
        try {
          await cache.put(request, res.clone());
          const keys = await cache.keys();
          if (keys.length > 100) await cache.delete(keys[0]);
        } catch {}
      }
      return res;
    })(),
  );
});
