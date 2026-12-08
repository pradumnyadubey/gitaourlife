const allowedOrigins = new Set(["https://radhavallabh.co.in", "https://www.radhavallabh.co.in"]);
const CONSENT_NOTICE_VERSION = "2026-12-08";
const MAX_BODY_BYTES = 12000;
const json = (data, status = 200, origin = "") => new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "access-control-allow-origin": origin, "vary": "Origin" } });
const clean = (value, max) => String(value ?? "").trim().slice(0, max);
const escapeHtml = (value) => value.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
async function readLimitedJson(request) {
  const reader = request.body?.getReader();
  if (!reader) throw new Error("invalid_body");
  const decoder = new TextDecoder();
  let text = "";
  let size = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > MAX_BODY_BYTES) {
      await reader.cancel();
      throw new Error("body_too_large");
    }
    text += decoder.decode(value, { stream: true });
  }
  text += decoder.decode();
  return JSON.parse(text);
}
export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    const corsOrigin = allowedOrigins.has(origin) ? origin : "";
    if (request.method === "OPTIONS") {
      if (!corsOrigin) return new Response(null, { status: 403 });
      return new Response(null, { status: 204, headers: { "access-control-allow-origin": corsOrigin, "access-control-allow-methods": "POST, OPTIONS", "access-control-allow-headers": "Content-Type", "access-control-max-age": "86400", "vary": "Origin" } });
    }
    if (new URL(request.url).pathname !== "/api/contact") return json({ error: "Not found" }, 404, corsOrigin);
    if (request.method !== "POST") return json({ error: "Method not allowed" }, 405, corsOrigin);
    if (!corsOrigin) return json({ error: "Origin not allowed" }, 403);
    if (Number(request.headers.get("content-length") || 0) > MAX_BODY_BYTES) return json({ error: "Message too large" }, 413, corsOrigin);
    let data;
    try {
      data = await readLimitedJson(request);
    } catch (error) {
      if (error?.message === "body_too_large") return json({ error: "Message too large" }, 413, corsOrigin);
      return json({ error: "Invalid request" }, 400, corsOrigin);
    }
    if (!data || typeof data !== "object" || Array.isArray(data)) return json({ error: "Invalid request" }, 400, corsOrigin);
    if (clean(data.website, 200)) return json({ ok: true }, 200, corsOrigin);
    if (data.consent !== "yes") return json({ error: "Please provide consent before submitting this enquiry." }, 400, corsOrigin);
    const name = clean(data.name, 100);
    const phone = clean(data.phone, 40);
    const email = clean(data.email, 160);
    const topic = clean(data.topic, 100) || "General enquiry";
    const message = clean(data.message, 3000);
    const source = clean(data.source, 60) || "contact";
    const consentLanguage = clean(data.consent_language, 10) === "hi-IN" ? "hi-IN" : "en-IN";
    if (!name || !phone) return json({ error: "Please complete the required fields." }, 400, corsOrigin);
    if (!/^[+0-9() .-]{7,40}$/.test(phone)) return json({ error: "Please enter a valid phone number." }, 400, corsOrigin);
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json({ error: "Please enter a valid email address." }, 400, corsOrigin);
    const id = crypto.randomUUID();
    const createdAt = new Date().toISOString();
    try {
      await env.DB.prepare("INSERT INTO enquiries (id, created_at, source, name, phone, email, topic, message, consent, consent_version, consent_language) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)")
        .bind(id, createdAt, source, name, phone, email || null, topic, message, CONSENT_NOTICE_VERSION, consentLanguage).run();
    } catch (error) {
      console.error("contact_storage_failed", error?.message || "unknown");
      return json({ error: "Your enquiry could not be safely recorded. Please try again or contact us by WhatsApp/email." }, 503, corsOrigin);
    }
    const text = ["New website enquiry — Radha Vallabh Seva Sansthan", "", "Reference: " + id, "Received: " + createdAt, "Source: " + source, "Name: " + name, "Phone / WhatsApp: " + phone, "Email: " + (email || "Not provided"), "Enquiry: " + topic, "Privacy consent: Yes", "Consent notice version: " + CONSENT_NOTICE_VERSION, "Consent language: " + consentLanguage, "", "Message:", message || "No additional message provided."].join("\n");
    const html = "<h2>New website enquiry</h2><p><b>Reference:</b> " + escapeHtml(id) + "<br><b>Received:</b> " + escapeHtml(createdAt) + "<br><b>Source:</b> " + escapeHtml(source) + "<br><b>Name:</b> " + escapeHtml(name) + "<br><b>Phone / WhatsApp:</b> " + escapeHtml(phone) + "<br><b>Email:</b> " + escapeHtml(email || "Not provided") + "<br><b>Enquiry:</b> " + escapeHtml(topic) + "<br><b>Privacy consent:</b> Yes<br><b>Consent notice version:</b> " + CONSENT_NOTICE_VERSION + "<br><b>Consent language:</b> " + consentLanguage + "</p><p><b>Message:</b></p><p>" + escapeHtml(message || "No additional message provided.").replace(/\n/g, "<br>") + "</p>";
    try {
      const result = await env.EMAIL.send({ from: "website@notify.radhavallabh.co.in", to: "gitaourlife@gmail.com", replyTo: email || undefined, subject: "Website enquiry: " + topic, text, html });
      return json({ ok: true, recorded: true, notificationSent: true, reference: id, messageId: result.messageId }, 200, corsOrigin);
    } catch (error) {
      console.error("contact_email_failed", error?.code || "unknown");
      return json({ ok: true, recorded: true, notificationSent: false, reference: id }, 200, corsOrigin);
    }
  },
  async scheduled(controller, env) {
    const result = await env.DB.prepare("DELETE FROM enquiries WHERE created_at < strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-12 months')").run();
    console.log(JSON.stringify({ event: "enquiry_retention_cleanup", cron: controller.cron, deleted: result.meta?.changes ?? 0, executedAt: new Date().toISOString() }));
  }
};