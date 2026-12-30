const y = globalThis, g = Uint8Array.of(77, 67, 75, 69), p = 32;
g.length + 1 + p;
function m() {
  const e = y.crypto?.subtle;
  if (!e) throw new Error("Chart encryption requires Web Crypto in a secure context");
  return e;
}
function d(e) {
  return typeof e == "string" && e.length > 0 && e.length <= 256 && !/[\u0000-\u001f\u007f-\u009f\ud800-\udfff]/u.test(e);
}
function b(e, a) {
  if (!(e instanceof Uint8Array) || e.byteLength !== 32)
    throw new Error(`${a} must contain 32 bytes`);
}
function w(e) {
  return new y.TextEncoder().encode(e);
}
async function I(e, a, c) {
  if (b(e, "Chart master key"), !d(a) || !d(c))
    throw new Error("Invalid chart ID or revision");
  const r = m(), o = await r.importKey("raw", e, "HKDF", !1, ["deriveBits"]), l = await r.deriveBits({
    name: "HKDF",
    hash: "SHA-256",
    salt: w("muniplay-chart-key-v1"),
    info: w(JSON.stringify([a, c]))
  }, o, 256);
  return new Uint8Array(l);
}
const A = [
  { limit: 120, durationMs: 6e4 },
  { limit: 2e3, durationMs: 864e5 }
];
function C({ windows: e = A, now: a = Date.now, maxClients: c = 1e4 } = {}) {
  if (!Number.isSafeInteger(c) || c < 1) throw new RangeError("Invalid rate limit client cap");
  const r = e.map(({ limit: i, durationMs: s }) => {
    if (!Number.isSafeInteger(i) || i < 1 || !Number.isSafeInteger(s) || s < 1)
      throw new RangeError("Invalid rate limit window");
    return { limit: i, durationMs: s };
  });
  if (!r.length) throw new RangeError("At least one rate limit window is required");
  const o = /* @__PURE__ */ new Map();
  let l = -1 / 0;
  return (i) => {
    const s = l = Math.max(l, a());
    let n = o.get(i);
    n || (o.size === c && o.delete(o.keys().next().value), n = { ends: r.map(() => -1 / 0), counts: r.map(() => 0) });
    let u = 0;
    for (let t = 0; t < r.length; t++) {
      if (s >= n.ends[t]) {
        const { durationMs: f } = r[t];
        n.ends[t] = (Math.floor(s / f) + 1) * f, n.counts[t] = 0;
      }
      n.counts[t] >= r[t].limit && (u = Math.max(u, n.ends[t] - s));
    }
    if (o.delete(i), o.set(i, n), u) return Math.ceil(u / 1e3);
    for (let t = 0; t < r.length; t++) n.counts[t]++;
    return 0;
  };
}
function h(e, a, c = {}) {
  return new Response(JSON.stringify(e), {
    status: a,
    headers: { ...c, "Content-Type": "application/json", "Cache-Control": "no-store" }
  });
}
async function E(e, { masterKey: a, authorize: c }) {
  if (e.method !== "GET") return h({ error: "Method not allowed" }, 405, { Allow: "GET" });
  const r = new URL(e.url).searchParams, o = r.getAll("id"), l = r.getAll("revision"), [i] = o, [s] = l;
  if (o.length !== 1 || l.length !== 1 || !d(i) || !d(s))
    return h({ error: "Invalid chart ID or revision" }, 400);
  try {
    const n = await c({ request: e, id: i, revision: s });
    if (n instanceof Response) {
      const f = new Response(n.body, n);
      return f.headers.set("Cache-Control", "no-store"), f;
    }
    if (n !== !0) return h({ error: "Forbidden" }, 403);
    const u = await I(a, i, s), t = btoa(String.fromCharCode(...u)).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
    return h({ key: t }, 200);
  } catch {
    return h({ error: "Unable to issue chart key" }, 500);
  }
}
export {
  C as createRateLimiter,
  E as handleKeyRequest
};
