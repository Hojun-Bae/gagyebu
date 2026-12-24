// 우리집 가계부: 인터넷이 없어도 화면이 열리게 한다. 가계부 내용은 여기에 담지 않는다.
const C = 'gagyebu-shell-1', SDK = 'https://www.gstatic.com/firebasejs/13.4.0/firebase-';
const SHELL = ['./', 'config.js', 'backend.js?v=3', SDK + 'app-compat.js', SDK + 'auth-compat.js', SDK + 'firestore-compat.js'];
const keep = async (req, res) => { if (res && (res.ok || res.type === 'opaque')) (await caches.open(C)).put(req, res.clone()); return res; };
self.addEventListener('install', e => e.waitUntil(Promise.all(SHELL.map(async u => {
  const r = new Request(u, u.startsWith('http') ? { mode: 'no-cors' } : { cache: 'no-cache' });
  try { await keep(r, await fetch(r)); } catch (_) {}
})).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('gagyebu-') && x !== C).map(x => caches.delete(x)))).then(() => self.clients.claim())));
// 새 버전이 늘 먼저다. 연결이 안 되거나 5초 넘게 걸릴 때만 보관본을 쓴다.
const fresh = async (req, key) => {
  const old = await caches.match(key), net = fetch(req).then(r => keep(key, r));
  if (!old) return net;
  net.catch(() => {});
  return Promise.race([net.then(r => r.ok ? r : old, () => old), new Promise(r => setTimeout(() => r(old), 5000))]);
};
const stored = async req => (await caches.match(req)) || keep(req, await fetch(req));
self.addEventListener('fetch', e => {
  const q = e.request, u = new URL(q.url);
  if (q.method !== 'GET') return;
  if (q.mode === 'navigate' && u.origin === location.origin) e.respondWith(fresh(q, './'));
  else if (u.origin === location.origin) e.respondWith(fresh(q, q));
  else if (u.host === 'www.gstatic.com' && u.pathname.startsWith('/firebasejs/') || u.host === 'fonts.gstatic.com' || u.host === 'fonts.googleapis.com') e.respondWith(stored(q));
});
