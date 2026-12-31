// Keeps the walk working with no signal. Only the walk page and its code are kept here. Customers' data is in the phone's own database.
const CACHE = "coverplate-walk-1";
const files = (html) => [...new Set([...html.matchAll(/\/_next\/static\/[^"'\\\s)]+/g)].map((m) => m[0]))];

async function keepWalk() {
  const page = await fetch("/walk", { cache: "no-store" });
  if (!page.ok || page.redirected) throw new Error("The walk page did not load");
  const html = await page.clone().text(), cache = await caches.open(CACHE), wanted = files(html);
  for (const url of wanted) {
    if (await cache.match(url)) continue;
    const r = await fetch(url);
    if (!r.ok) throw new Error(url);
    // Fonts are named inside the style sheets.
    if (url.includes(".css")) for (const [, u] of (await r.clone().text()).matchAll(/url\(([^)]+)\)/g)) { const f = new URL(u.replace(/["']/g, ""), new URL(url, location.origin)); if (f.origin === location.origin && !(await cache.match(f.pathname))) { const x = await fetch(f); if (x.ok) await cache.put(f.pathname, x); } }
    await cache.put(url, r);
  }
  // The page goes in last, so it is never kept without the code it needs.
  await cache.put("/walk", page);
}
self.addEventListener("install", (e) => { e.waitUntil(keepWalk().then(() => self.skipWaiting())); });
self.addEventListener("activate", (e) => { e.waitUntil(caches.keys().then((all) => Promise.all(all.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("message", (e) => { if (e.data === "keep") e.waitUntil(keepWalk().then(() => e.source?.postMessage("kept"), () => {})); });
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return;
  if (url.pathname.startsWith("/_next/static/") || /^\/icon/.test(url.pathname)) {
    e.respondWith(caches.match(e.request, { ignoreSearch: false }).then((hit) => hit ?? fetch(e.request)));
  } else if (e.request.mode === "navigate") {
    const slow = new Promise((_, no) => setTimeout(() => no(new Error("slow")), 5000));
    const walk = url.pathname === "/walk", app = walk || url.pathname === "/app" || url.pathname.startsWith("/app/");
    if (!app) return;
    e.respondWith((walk ? Promise.race([fetch(e.request), slow]) : fetch(e.request)).catch(async (x) => {
      const kept = await caches.match("/walk");
      if (!kept) throw x;
      return walk ? kept : Response.redirect("/walk", 302);
    }));
  }
});
