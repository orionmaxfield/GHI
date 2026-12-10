// POST /api/contact  (Cloudflare Pages Function)
//
// Receives the contact.html form, drops bots, then either
//   - with RESEND_API_KEY set:  (a) emails the intake auto-reply to the inquirer,
//                               (b) emails a "[GHI-INTAKE]" notification to NOTIFY_TO,
//                               (c) 303-redirects to /thanks; or
//   - without RESEND_API_KEY:   forwards the submission to FormSubmit (the pre-Dec-2026
//                               delivery path) and 303-redirects to /thanks.
// If the Resend notification fails, the submission is forwarded to FormSubmit instead so
// nothing is lost. Setup, DNS and rollback live in docs/INTAKE-SETUP.md.
//
// Env:  RESEND_API_KEY (secret; absent = FormSubmit fallback)
//       NOTIFY_TO      (default info@genderharmony.institute)
//
// Privacy: field contents are never written to console. Logs carry only event names
// and HTTP status codes.
//
// Rate limit: a tiny in-memory map, MAX_PER_WINDOW submissions per client IP per
// WINDOW_MS. Limits of this approach, by design (no KV, no cost):
//   - it lives inside one Worker isolate, so it is per data center and per isolate,
//     not global; a client hitting two colos gets two allowances;
//   - it resets whenever the isolate is recycled (idle eviction, new deployment);
//   - it is capped at MAX_TRACKED_IPS entries; when full, the oldest entries are dropped.
// It stops a runaway script or a double-click storm; it is not a security boundary.

import { subject as replySubject, render as renderReply } from "../templates/intake-reply.js";

const FROM = "Gender Harmony Institute <info@genderharmony.institute>";
const REPLY_TO = "info@genderharmony.institute";
const DEFAULT_NOTIFY_TO = "info@genderharmony.institute";
const RESEND_URL = "https://api.resend.com/emails";
const FORMSUBMIT_URL = "https://formsubmit.co/ajax/info@genderharmony.institute";

const MIN_FORM_AGE_MS = 2000; // form rendered less than 2 s before submit = bot
const WINDOW_MS = 10 * 60 * 1000;
const MAX_PER_WINDOW = 5;
const MAX_TRACKED_IPS = 1000;

const LIMITS = { name: 200, email: 254, support_for: 100, state: 100, message: 10000 };
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// ---------------------------------------------------------------- rate limit
const hits = new Map(); // ip -> [timestamps]

function rateLimited(ip, now = Date.now()) {
  const recent = (hits.get(ip) || []).filter((t) => now - t < WINDOW_MS);
  if (recent.length >= MAX_PER_WINDOW) {
    hits.set(ip, recent);
    return true;
  }
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > MAX_TRACKED_IPS) {
    for (const key of hits.keys()) {
      if (hits.size <= MAX_TRACKED_IPS) break;
      hits.delete(key);
    }
  }
  return false;
}

/** Test hook only. */
export function resetRateLimitForTests() {
  hits.clear();
}

// ---------------------------------------------------------------- responses
function redirectToThanks(request) {
  return new Response(null, {
    status: 303,
    headers: { Location: new URL("/thanks", request.url).toString(), "Cache-Control": "no-store" },
  });
}

function problem(status, title, text, extraHeaders = {}) {
  const page = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>${esc(title)} — Gender Harmony Institute</title><link rel="stylesheet" href="/styles.css"></head><body><main id="main"><section class="hero"><div class="wrap"><h1>${esc(title)}</h1><p class="lede">${esc(text)}</p><p>You can also email us directly at <a href="mailto:info@genderharmony.institute">info@genderharmony.institute</a>.</p><div class="btn-row"><a class="btn ghost" href="/contact">Back to the form</a></div></div></section></main></body></html>`;
  return new Response(page, {
    status,
    headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", ...extraHeaders },
  });
}

function esc(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}

// ---------------------------------------------------------------- parsing
function clean(form, key) {
  const v = form.get(key);
  return typeof v === "string" ? v.replace(/\r\n?/g, "\n").trim() : "";
}

/** Returns { fields } or { error: "..." } or { bot: true }. */
export function validate(form, now = Date.now()) {
  if (clean(form, "_honey")) return { bot: "honeypot" };
  const ts = Number(clean(form, "_ts"));
  if (!Number.isFinite(ts) || ts <= 0 || now - ts < MIN_FORM_AGE_MS) return { bot: "timestamp" };

  const fields = {};
  for (const key of Object.keys(LIMITS)) {
    fields[key] = clean(form, key);
    if (fields[key].length > LIMITS[key]) return { error: `${key} is too long` };
  }
  if (!fields.name) return { error: "name is required" };
  if (!fields.message) return { error: "message is required" };
  if (!EMAIL_RE.test(fields.email)) return { error: "email address does not look valid" };
  return { fields };
}

// ---------------------------------------------------------------- delivery
async function resendSend(apiKey, message) {
  const res = await fetch(RESEND_URL, {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify(message),
  });
  return res.status;
}

export function notificationSubject(fields) {
  return `[GHI-INTAKE] New inquiry: ${fields.state || "(no state)"} / ${fields.support_for || "(not said)"}`;
}

export function notificationBody(fields, meta) {
  const human = [
    "New inquiry from the website contact form.",
    "",
    `Name:         ${fields.name}`,
    `Email:        ${fields.email}`,
    `Support for:  ${fields.support_for || "(not said)"}`,
    `State:        ${fields.state || "(not said)"}`,
    `Received:     ${meta.received_at}`,
    `Auto-reply:   ${meta.auto_reply}`,
    "",
    "Message:",
    fields.message,
    "",
    "Reply to this email to reach the inquirer directly.",
    "",
    "--- machine-readable ---",
    "```json",
    JSON.stringify({ ...fields, ...meta }, null, 2),
    "```",
    "",
  ];
  return human.join("\n");
}

async function deliverViaResend(apiKey, notifyTo, fields) {
  const received_at = new Date().toISOString();

  let replyStatus;
  try {
    replyStatus = await resendSend(apiKey, {
      from: FROM,
      to: [fields.email],
      reply_to: REPLY_TO,
      subject: replySubject,
      text: renderReply(fields.name),
    });
  } catch {
    replyStatus = 0;
  }
  const replyOk = replyStatus >= 200 && replyStatus < 300;
  console.log("[contact] resend auto-reply status", replyStatus);

  const meta = {
    received_at,
    auto_reply: replyOk ? "sent" : `FAILED (status ${replyStatus})`,
    source: "website-form",
    schema: 1,
  };
  let notifyStatus;
  try {
    notifyStatus = await resendSend(apiKey, {
      from: FROM,
      to: [notifyTo],
      reply_to: fields.email,
      subject: notificationSubject(fields),
      text: notificationBody(fields, meta),
    });
  } catch {
    notifyStatus = 0;
  }
  console.log("[contact] resend notification status", notifyStatus);
  return notifyStatus >= 200 && notifyStatus < 300;
}

/** The pre-Dec-2026 path: same fields FormSubmit received from the browser form. */
async function deliverViaFormSubmit(fields, request) {
  const body = new URLSearchParams({
    _subject: "New inquiry from the GHI website",
    _template: "table",
    _honey: "",
    name: fields.name,
    email: fields.email,
    support_for: fields.support_for,
    state: fields.state,
    message: fields.message,
  });
  const origin = new URL(request.url).origin;
  let status;
  try {
    const res = await fetch(FORMSUBMIT_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        Accept: "application/json",
        Origin: origin,
        Referer: `${origin}/contact`,
      },
      body,
    });
    status = res.status;
  } catch {
    status = 0;
  }
  console.log("[contact] formsubmit status", status);
  return status >= 200 && status < 300;
}

// ---------------------------------------------------------------- handler
export async function onRequestPost(context) {
  const { request, env } = context;

  const ip = request.headers.get("CF-Connecting-IP") || "unknown";
  if (rateLimited(ip)) {
    console.log("[contact] rate limited");
    return problem(429, "Please wait a moment", "We received several messages from your connection in a short time. Please try again in a few minutes.", { "Retry-After": "600" });
  }

  let form;
  try {
    form = await request.formData();
  } catch {
    return problem(400, "We couldn't read that", "The form did not arrive in a shape we understand. Please go back and try again.");
  }

  const checked = validate(form);
  if (checked.bot) {
    console.log("[contact] dropped as bot:", checked.bot);
    return redirectToThanks(request); // say nothing useful to a bot
  }
  if (checked.error) {
    console.log("[contact] rejected:", checked.error);
    return problem(400, "Please check the form", `Something is missing or doesn't look right: ${checked.error}. Please go back and try again.`);
  }
  const { fields } = checked;

  const apiKey = env?.RESEND_API_KEY;
  if (apiKey) {
    const delivered = await deliverViaResend(apiKey, env.NOTIFY_TO || DEFAULT_NOTIFY_TO, fields);
    if (delivered) return redirectToThanks(request);
    console.log("[contact] resend notification failed; falling back to formsubmit");
  } else {
    console.log("[contact] RESEND_API_KEY not set; using formsubmit");
  }

  if (await deliverViaFormSubmit(fields, request)) return redirectToThanks(request);
  return problem(502, "We couldn't send your message", "Something went wrong on our end and your message was not delivered. Please email us directly and we'll pick it up from there.");
}
