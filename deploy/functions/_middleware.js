// Cloudflare Pages Function: the @iodis registry under /r/ needs `Authorization: Bearer <REGISTRY_TOKEN>`.
// Fails closed when REGISTRY_TOKEN is not set on the Pages project. Everything else (the Storybook preview)
// is protected by Cloudflare Access, configured once in the dashboard.
const enc = new TextEncoder();

async function sameSecret(a, b) {
  const [x, y] = await Promise.all([a, b].map((s) => crypto.subtle.digest("SHA-256", enc.encode(s))));
  const u = new Uint8Array(x), v = new Uint8Array(y);
  let diff = 0;
  for (let i = 0; i < u.length; i++) diff |= u[i] ^ v[i];
  return diff === 0;
}

export async function onRequest({ request, env, next }) {
  if (!new URL(request.url).pathname.startsWith("/r/")) return next();
  const given = /^Bearer (.+)$/.exec(request.headers.get("Authorization") ?? "")?.[1];
  if (!env.REGISTRY_TOKEN || !given || !(await sameSecret(given, env.REGISTRY_TOKEN))) {
    return new Response("Unauthorized", { status: 401, headers: { "WWW-Authenticate": "Bearer" } });
  }
  const res = await next();
  const out = new Response(res.body, res);
  out.headers.set("Cache-Control", "private, no-store");
  return out;
}
