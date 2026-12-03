import { serve } from "https://deno.land/std@0.224.0/http/server.ts";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-hpjrm-dispatch-secret",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const out = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return out({ error: "method_not_allowed" }, 405);

  const secret = Deno.env.get("HPJRM_DISPATCH_SECRET");
  if (!secret || req.headers.get("x-hpjrm-dispatch-secret") !== secret) return out({ error: "unauthorized" }, 401);

  const p = await req.json().catch(() => null);
  if (!p?.event_id || !Array.isArray(p?.destinations)) return out({ error: "invalid_payload" }, 400);

  const results = [];
  for (const d of p.destinations) {
    try {
      const url = d.channel === "email"
        ? Deno.env.get("HPJRM_EMAIL_WEBHOOK_URL")
        : d.channel === "whatsapp"
          ? Deno.env.get("HPJRM_WHATSAPP_WEBHOOK_URL")
          : null;
      if (!url) { results.push({ channel: d.channel, destination: d.destination, status: "not_configured" }); continue; }

      const body = d.channel === "email"
        ? { to: d.destination, subject: "🚨 PEDIATRÍA HPJRM · " + String(p.level || "").toUpperCase() + " · " + p.area, text: p.message }
        : { to: d.destination, text: "🚨 PEDIATRÍA HPJRM\n" + p.area + "\n" + p.message };

      const r = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      results.push({ channel: d.channel, destination: d.destination, status: r.ok ? "sent" : "failed" });
    } catch (_) {
      results.push({ channel: d.channel, destination: d.destination, status: "failed" });
    }
  }
  return out({ event_id: p.event_id, results });
});