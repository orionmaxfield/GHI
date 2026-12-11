// POST /api/contact  (Cloudflare Pages Function)
//
// Receives the contact.html form (form_type absent or "intake") or the therapists.html
// "Join the network" form (hidden form_type=therapist), drops bots, then either
//   - with RESEND_API_KEY set:  (a) emails the auto-reply to the inquirer (intake-reply.js,
//                                   or therapist-reply.js for the therapist form),
//                               (b) emails a "[GHI-INTAKE]" (or "[GHI-THERAPIST]") notification
//                                   to NOTIFY_TO,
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
import { subject as therapistSubject, render as renderTherapistReply } from "../templates/therapist-reply.js";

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
// The therapist form (therapists.html). works_with is a checkbox group, joined with ", ".
const THERAPIST_LIMITS = { name: 200, email: 254, practice: 200, license_type: 100, states: 300,
  works_with: 200, format: 50, about: 5000, consult_list: 10, network_note: 10 };
const SOURCE_PAGE_MAX = 200; // optional hidden field on both forms: which page the form was on
const FORM_TYPES = { intake: "intake", therapist: "therapist" };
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

function cleanAll(form, key) {
  return form.getAll(key).filter((v) => typeof v === "string").map((v) => v.trim()).filter(Boolean).join(", ");
}

/** "intake" unless the form said form_type=therapist. */
export function formType(form) {
  return clean(form, "form_type") === FORM_TYPES.therapist ? FORM_TYPES.therapist : FORM_TYPES.intake;
}

/** Returns { fields } or { error: "..." } or { bot: true }. */
export function validate(form, now = Date.now()) {
  if (clean(form, "_honey")) return { bot: "honeypot" };
  const ts = Number(clean(form, "_ts"));
  if (!Number.isFinite(ts) || ts <= 0 || now - ts < MIN_FORM_AGE_MS) return { bot: "timestamp" };

  const type = formType(form);
  const limits = type === FORM_TYPES.therapist ? THERAPIST_LIMITS : LIMITS;
  const fields = {};
  for (const key of Object.keys(limits)) {
    fields[key] = key === "works_with" ? cleanAll(form, key) : clean(form, key);
    if (fields[key].length > limits[key]) return { error: `${key} is too long` };
  }
  if (!fields.name) return { error: "name is required" };
  if (!EMAIL_RE.test(fields.email)) return { error: "email address does not look valid" };
  if (type === FORM_TYPES.therapist) {
    if (!fields.license_type) return { error: "license type is required" };
    if (!fields.states) return { error: "the state(s) you are licensed in are required" };
  } else if (!fields.message) return { error: "message is required" };
  const source_page = clean(form, "source_page").slice(0, SOURCE_PAGE_MAX);
  return { fields, type, source_page };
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

export function notificationSubject(fields, type = FORM_TYPES.intake) {
  if (type === FORM_TYPES.therapist) {
    return `[GHI-THERAPIST] New therapist inquiry: ${fields.states || "(no state)"} / ${fields.license_type || "(no license type)"}`;
  }
  return `[GHI-INTAKE] New inquiry: ${fields.state || "(no state)"} / ${fields.support_for || "(not said)"}`;
}

export function notificationBody(fields, meta, type = FORM_TYPES.intake) {
  const or = (v, alt = "(not said)") => v || alt;
  const human = type === FORM_TYPES.therapist ? [
    "New therapist inquiry from the website 'Join the network' form.",
    "",
    `Name:          ${fields.name}`,
    `Email:         ${fields.email}`,
    `Practice:      ${or(fields.practice)}`,
    `License type:  ${or(fields.license_type)}`,
    `States:        ${or(fields.states)}`,
    `Works with:    ${or(fields.works_with)}`,
    `Format:        ${or(fields.format)}`,
    `Consult list:  ${fields.consult_list ? "yes" : "no"}`,
    `Network note:  ${fields.network_note ? "yes" : "no"}`,
    `Received:      ${meta.received_at}`,
    `Auto-reply:    ${meta.auto_reply}`,
    "",
    "How they work:",
    or(fields.about, "(blank)"),
    "",
    "Reply to this email to reach the therapist directly.",
  ] : [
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
  ];
  human.push(
    "",
    "--- machine-readable ---",
    "```json",
    JSON.stringify({ ...fields, ...meta }, null, 2),
    "```",
    "",
  );
  return human.join("\n");
}

async function deliverViaResend(apiKey, notifyTo, fields, type, source_page) {
  const received_at = new Date().toISOString();
  const therapist = type === FORM_TYPES.therapist;

  let replyStatus;
  try {
    replyStatus = await resendSend(apiKey, {
      from: FROM,
      to: [fields.email],
      reply_to: REPLY_TO,
      subject: therapist ? therapistSubject : replySubject,
      text: therapist ? renderTherapistReply(fields.name, { consult: Boolean(fields.consult_list) }) : renderReply(fields.name),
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
    form_type: type,
    source_page: source_page || "",
    schema: 1,
  };
  let notifyStatus;
  try {
    notifyStatus = await resendSend(apiKey, {
      from: FROM,
      to: [notifyTo],
      reply_to: fields.email,
      subject: notificationSubject(fields, type),
      text: notificationBody(fields, meta, type),
    });
  } catch {
    notifyStatus = 0;
  }
  console.log("[contact] resend notification status", notifyStatus);
  return notifyStatus >= 200 && notifyStatus < 300;
}

/** The pre-Dec-2026 path: same fields FormSubmit received from the browser form. */
async function deliverViaFormSubmit(fields, request, type = FORM_TYPES.intake) {
  const therapist = type === FORM_TYPES.therapist;
  const body = new URLSearchParams({
    _subject: therapist ? "New therapist inquiry from the GHI website" : "New inquiry from the GHI website",
    _template: "table",
    _honey: "",
    ...fields,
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
        Referer: `${origin}/${therapist ? "therapists" : "contact"}`,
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
// GET and HEAD used to fall through to the static 404 page (8.4 KB of HTML, status 404). A plain 405 with
// Allow: POST is the honest answer for a browser that lands here, a link checker or an uptime probe.
const METHOD_NOT_ALLOWED = { status: 405, headers: { Allow: "POST", "Cache-Control": "no-store", "Content-Type": "text/plain; charset=utf-8" } };
export function onRequestGet() {
  return new Response("This address only accepts the form. The form is at /contact.\n", METHOD_NOT_ALLOWED);
}
export function onRequestHead() {
  return new Response(null, METHOD_NOT_ALLOWED);
}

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
  const { fields, type, source_page } = checked;

  const apiKey = env?.RESEND_API_KEY;
  if (apiKey) {
    const delivered = await deliverViaResend(apiKey, env.NOTIFY_TO || DEFAULT_NOTIFY_TO, fields, type, source_page);
    if (delivered) return redirectToThanks(request);
    console.log("[contact] resend notification failed; falling back to formsubmit");
  } else {
    console.log("[contact] RESEND_API_KEY not set; using formsubmit");
  }

  if (await deliverViaFormSubmit(fields, request, type)) return redirectToThanks(request);
  return problem(502, "We couldn't send your message", "Something went wrong on our end and your message was not delivered. Please email us directly and we'll pick it up from there.");
}
