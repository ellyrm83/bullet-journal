// Bullet Journal privato: Cloudflare mostra l'app solo dopo la parola d'accesso.
// Nel pannello Cloudflare: Impostazioni → Variabili e segreti → segreto PAROLA.
// Funziona anche sul vecchio iPad (iOS 9): pagina semplice, senza JavaScript.
const enc = new TextEncoder();
const b64 = buf => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const firma = async (env, t) => { const k = await crypto.subtle.importKey("raw", enc.encode("bujo|" + env.PAROLA), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]); return b64(await crypto.subtle.sign("HMAC", k, enc.encode(t))) };
const uguali = (a, b) => { a = String(a); b = String(b); let d = a.length ^ b.length; for (let i = 0; i < Math.max(a.length, b.length); i++) d |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0); return d === 0 };
const valido = async (req, env) => { const m = (req.headers.get("Cookie") || "").match(/(?:^|;\s*)bujo_s=([^;]+)/); if (!m) return false; const [s, f] = m[1].split("."); if (!s || !f || +s < Date.now()) return false; return uguali(f, await firma(env, s)) };
const pagina = err => new Response(`<!doctype html><html lang="it"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Bullet Journal</title>
<style>body{font-family:Georgia,serif;background:#141018;color:#e9dcc9;margin:0;padding:12vh 0;text-align:center}form{display:inline-block;background:#211a26;border:1px solid #4a3a52;border-radius:18px;padding:28px 22px;width:80%;max-width:340px;text-align:left}h1{margin:0 0 6px;font-size:26px;color:#d9b779}p{margin:0 0 16px;color:#b7a7b9}input{display:block;width:100%;box-sizing:border-box;font-size:18px;padding:13px;border:1px solid #4a3a52;border-radius:12px;background:#141018;color:#e9dcc9;margin-bottom:12px}button{display:block;width:100%;font-size:18px;padding:13px;border:0;border-radius:12px;background:#d9b779;color:#141018;font-weight:bold}.e{color:#ff8a80}</style></head>
<body><form method="post" action="/entra"><h1>☾ Bullet Journal</h1><p>Agenda privata di Elisa.</p>${err ? '<p class="e">Parola non giusta, riprova.</p>' : ""}<input type="password" name="p" placeholder="Parola d'accesso" autocomplete="current-password"><button type="submit">Entra</button></form></body></html>`,
 { status: err ? 401 : 200, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "X-Robots-Tag": "noindex" } });
export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (!env.PAROLA) return new Response("Manca la parola d'accesso: aggiungi il segreto PAROLA nel pannello Cloudflare.", { status: 503, headers: { "Content-Type": "text/plain; charset=utf-8" } });
    if (url.pathname === "/entra" && req.method === "POST") {
      const f = await req.formData();
      if (!uguali(String(f.get("p") || ""), env.PAROLA)) { await new Promise(r => setTimeout(r, 800)); return pagina(true) }
      const s = String(Date.now() + 365 * 864e5);
      return new Response(null, { status: 303, headers: { Location: "/", "Set-Cookie": `bujo_s=${s}.${await firma(env, s)}; Max-Age=31536000; Path=/; HttpOnly; Secure; SameSite=Lax` } });
    }
    if (url.pathname === "/esci") return new Response(null, { status: 303, headers: { Location: "/entra", "Set-Cookie": "bujo_s=; Max-Age=0; Path=/; HttpOnly; Secure; SameSite=Lax" } });
    if (!(await valido(req, env))) return (req.headers.get("Accept") || "").includes("text/html") || url.pathname === "/entra" ? pagina(false) : new Response("accesso negato", { status: 401 });
    if (url.pathname === "/entra") return Response.redirect(url.origin + "/", 303);
    const r = await env.ASSETS.fetch(req); const h = new Headers(r.headers); h.set("X-Robots-Tag", "noindex"); h.set("Cache-Control", "private, no-cache");
    return new Response(r.body, { status: r.status, headers: h });
  }
};
