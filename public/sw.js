// Never cache staff pages, API responses or transactions. Provide a recovery
// screen only when a fresh POS navigation cannot reach the network.
self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET" || request.mode !== "navigate") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin || url.search ||
      !["/", "/login"].includes(url.pathname)) return;
  event.respondWith(fetch(request).catch(() => new Response(`<!doctype html>
<html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Spill The Tea POS · Offline</title>
<style>
body{background:#fff1f2;color:#500c29;font:16px/1.6 system-ui;margin:0;display:grid;min-height:100vh;place-items:center}
main{max-width:24rem;margin:1rem;padding:2rem;background:white;border-radius:24px}
strong{color:#be123c}h1{line-height:1.15}button{font:inherit;font-weight:600;color:white;background:#500c29;border:0;border-radius:12px;padding:.7rem 1.4rem;cursor:pointer}
</style></head><body><main>
<strong>Spill The Tea POS</strong><h1>Connection unavailable</h1>
<p>Reconnect to use the register. If a sale was interrupted, check recent orders and payment status before trying it again.</p>
<button onclick="location.reload()">Try again</button>
</main><script>window.addEventListener("online", () => location.reload());</script></body></html>`,
    {headers: {"Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store"}}
  )));
});
