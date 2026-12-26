// 画面のファイルを端末に置いて、ネットがなくても開けるようにする（曲はここではなく index.html が IndexedDB に置く）。
// 開くときは置いてあるものをすぐ使い、裏で新しいものを取っておく。だから画面を変えたときは、次に開いたときに変わる
const CACHE = "drum-player-1";
const FILES = ["./", "manifest.webmanifest", "icon-180.png", "icon-512.png",
  "clicks/beep.wav", "clicks/wood.wav", "clicks/cowbell.wav", "clicks/hihat.wav"];
const FONTS = ["https://fonts.googleapis.com", "https://fonts.gstatic.com"];

self.addEventListener("install", e => e.waitUntil((async () => {
  await (await caches.open(CACHE)).addAll(FILES.map(f => new Request(f, { cache: "reload" })));
  await self.skipWaiting();
})()));

self.addEventListener("activate", e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith("drum-player-") && k !== CACHE) await caches.delete(k);
  await self.clients.claim();
})()));

self.addEventListener("fetch", e => {
  const req = e.request, origin = new URL(req.url).origin, mine = origin === self.location.origin;
  if (req.method !== "GET" || !(mine || FONTS.includes(origin))) return;
  const fresh = (async () => {
    const r = await (mine ? fetch(req.url, { cache: "no-cache" }) : fetch(req));
    if (r.ok || r.type === "opaque") await (await caches.open(CACHE)).put(req.url, r.clone());
    return r;
  })();
  e.waitUntil(fresh.catch(() => { }));
  e.respondWith((async () => await (await caches.open(CACHE)).match(req.url) || fresh)());
});
