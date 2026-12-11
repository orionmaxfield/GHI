// Run: node --test            (from the repo root; node 22+)
import test, { beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { onRequestPost, onRequestGet, onRequestHead, resetRateLimitForTests } from "./contact.js";

const ENV = { RESEND_API_KEY: "re_test_key", NOTIFY_TO: "intake@example.org" };

function submission(overrides = {}) {
  const body = new URLSearchParams({
    name: "Jane Q. Public",
    email: "jane@example.com",
    support_for: "My child",
    state: "Utah",
    message: "Hello, we are not sure where to start.",
    _honey: "",
    _ts: String(Date.now() - 5000),
    ...overrides,
  });
  return body;
}

function request(body, { ip = "203.0.113.7", origin = "https://preview.example.pages.dev" } = {}) {
  return new Request(`${origin}/api/contact`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded", "CF-Connecting-IP": ip },
    body: body.toString(),
  });
}

let calls;
const realFetch = globalThis.fetch;
const realLog = console.log;
let logged;

beforeEach(() => {
  resetRateLimitForTests();
  calls = [];
  logged = [];
  console.log = (...args) => logged.push(args.map(String).join(" "));
  globalThis.fetch = async (url, init) => {
    const call = { url: String(url), init, json: null, form: null };
    if (init?.headers?.["Content-Type"] === "application/json") call.json = JSON.parse(init.body);
    else if (init?.body instanceof URLSearchParams) call.form = Object.fromEntries(init.body);
    calls.push(call);
    return new Response(JSON.stringify({ id: "mock" }), { status: 200 });
  };
});
afterEach(() => {
  globalThis.fetch = realFetch;
  console.log = realLog;
});

test("happy path: auto-reply + notification via Resend, then 303 to /thanks", async () => {
  const res = await onRequestPost({ request: request(submission()), env: ENV });

  assert.equal(res.status, 303);
  assert.equal(res.headers.get("Location"), "https://preview.example.pages.dev/thanks");
  assert.equal(calls.length, 2);
  assert.ok(calls.every((c) => c.url === "https://api.resend.com/emails"));
  assert.ok(calls.every((c) => c.init.headers.Authorization === "Bearer re_test_key"));

  const [reply, notify] = calls.map((c) => c.json);
  assert.equal(reply.from, "Gender Harmony Institute <info@genderharmony.institute>");
  assert.deepEqual(reply.to, ["jane@example.com"]);
  assert.equal(reply.reply_to, "info@genderharmony.institute");
  assert.match(reply.text, /^Hi Jane,/);
  assert.match(reply.text, /Share only what you're comfortable/);

  assert.deepEqual(notify.to, ["intake@example.org"]);
  assert.equal(notify.reply_to, "jane@example.com");
  assert.equal(notify.subject, "[GHI-INTAKE] New inquiry: Utah / My child");
  assert.match(notify.text, /Name: +Jane Q\. Public/);
  assert.match(notify.text, /Auto-reply: +sent/);
  const json = JSON.parse(notify.text.match(/```json\n([\s\S]*?)\n```/)[1]);
  assert.equal(json.email, "jane@example.com");
  assert.equal(json.state, "Utah");
  assert.equal(json.support_for, "My child");
  assert.equal(json.message, "Hello, we are not sure where to start.");
  assert.equal(json.source, "website-form");
  assert.ok(json.received_at);

  // console never sees field contents
  const allLogs = logged.join("\n");
  assert.ok(!allLogs.includes("jane@example.com") && !allLogs.includes("Jane") && !allLogs.includes("not sure where to start"));
});

test("subject falls back when state and support_for are blank", async () => {
  await onRequestPost({ request: request(submission({ state: "", support_for: "" })), env: ENV });
  assert.equal(calls[1].json.subject, "[GHI-INTAKE] New inquiry: (no state) / (not said)");
});

test("missing RESEND_API_KEY: forwards to FormSubmit with the original field names, then 303", async () => {
  const res = await onRequestPost({ request: request(submission()), env: {} });

  assert.equal(res.status, 303);
  assert.equal(res.headers.get("Location"), "https://preview.example.pages.dev/thanks");
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, "https://formsubmit.co/ajax/info@genderharmony.institute");
  assert.equal(calls[0].init.headers.Accept, "application/json");
  assert.deepEqual(calls[0].form, {
    _subject: "New inquiry from the GHI website",
    _template: "table",
    _honey: "",
    name: "Jane Q. Public",
    email: "jane@example.com",
    support_for: "My child",
    state: "Utah",
    message: "Hello, we are not sure where to start.",
  });
});

test("Resend notification failure falls back to FormSubmit", async () => {
  globalThis.fetch = async (url, init) => {
    calls.push({ url: String(url) });
    return new Response("nope", { status: String(url).includes("resend") ? 500 : 200 });
  };
  const res = await onRequestPost({ request: request(submission()), env: ENV });
  assert.equal(res.status, 303);
  assert.deepEqual(
    calls.map((c) => c.url),
    ["https://api.resend.com/emails", "https://api.resend.com/emails", "https://formsubmit.co/ajax/info@genderharmony.institute"],
  );
});

test("everything down: 502 problem page, no redirect", async () => {
  globalThis.fetch = async () => new Response("nope", { status: 500 });
  const res = await onRequestPost({ request: request(submission()), env: {} });
  assert.equal(res.status, 502);
  assert.match(await res.text(), /email us directly/);
});

test("honeypot filled: silent 303, no email sent", async () => {
  const res = await onRequestPost({ request: request(submission({ _honey: "http://spam.example" })), env: ENV });
  assert.equal(res.status, 303);
  assert.equal(calls.length, 0);
});

test("form submitted under 2 s after render (or without _ts): silent 303, no email sent", async () => {
  let res = await onRequestPost({ request: request(submission({ _ts: String(Date.now() - 500) })), env: ENV });
  assert.equal(res.status, 303);
  res = await onRequestPost({ request: request(submission({ _ts: "" })), env: ENV });
  assert.equal(res.status, 303);
  assert.equal(calls.length, 0);
});

test("bad email: 400 with a readable page, no email sent", async () => {
  for (const email of ["not-an-email", "a@b", "two words@example.com", ""]) {
    const res = await onRequestPost({ request: request(submission({ email })), env: ENV });
    assert.equal(res.status, 400, `expected 400 for ${JSON.stringify(email)}`);
    assert.match(await res.text(), /email address does not look valid/);
  }
  assert.equal(calls.length, 0);
});

test("missing name or message: 400", async () => {
  assert.equal((await onRequestPost({ request: request(submission({ name: "  " })), env: ENV })).status, 400);
  assert.equal((await onRequestPost({ request: request(submission({ message: "" })), env: ENV })).status, 400);
  assert.equal(calls.length, 0);
});

test("rate limit: 6th submission from one IP in the window gets 429; other IPs unaffected", async () => {
  for (let i = 0; i < 5; i++) {
    assert.equal((await onRequestPost({ request: request(submission()), env: ENV })).status, 303);
  }
  const limited = await onRequestPost({ request: request(submission()), env: ENV });
  assert.equal(limited.status, 429);
  assert.equal(limited.headers.get("Retry-After"), "600");
  assert.equal(calls.length, 10); // five accepted submissions x two Resend calls

  const other = await onRequestPost({ request: request(submission(), { ip: "198.51.100.9" }), env: ENV });
  assert.equal(other.status, 303);
});

test("GET and HEAD: 405 with Allow: POST, no caching, nothing sent", async () => {
  const get = await onRequestGet({ request: new Request("https://preview.example.pages.dev/api/contact"), env: ENV });
  assert.equal(get.status, 405);
  assert.equal(get.headers.get("Allow"), "POST");
  assert.equal(get.headers.get("Cache-Control"), "no-store");
  assert.match(await get.text(), /\/contact/);
  const head = await onRequestHead({ request: new Request("https://preview.example.pages.dev/api/contact", { method: "HEAD" }), env: ENV });
  assert.equal(head.status, 405);
  assert.equal(head.headers.get("Allow"), "POST");
  assert.equal(await head.text(), "");
  assert.equal(calls.length, 0);
});

test("unreadable body: 400", async () => {
  const req = new Request("https://preview.example.pages.dev/api/contact", {
    method: "POST",
    headers: { "Content-Type": "application/json", "CF-Connecting-IP": "203.0.113.8" },
    body: "{}",
  });
  const res = await onRequestPost({ request: req, env: ENV });
  assert.equal(res.status, 400);
  assert.equal(calls.length, 0);
});

// ---------------------------------------------------------------- therapist form (therapists.html)
function therapistSubmission(overrides = {}) {
  const body = new URLSearchParams({
    form_type: "therapist",
    source_page: "/therapists",
    name: "Dana R. Clinician",
    email: "dana@example.com",
    practice: "Cottonwood Counseling",
    license_type: "LMFT",
    states: "Utah, Idaho",
    format: "Telehealth",
    about: "ACT and family systems; I see a lot of parents who arrive braced for an argument.",
    consult_list: "yes",
    network_note: "yes",
    _honey: "",
    _ts: String(Date.now() - 5000),
    ...overrides,
  });
  body.append("works_with", "Teens");
  body.append("works_with", "Families");
  return body;
}

test("therapist form: [GHI-THERAPIST] notification + therapist auto-reply with the consult line, then 303", async () => {
  const res = await onRequestPost({ request: request(therapistSubmission()), env: ENV });
  assert.equal(res.status, 303);
  assert.equal(res.headers.get("Location"), "https://preview.example.pages.dev/thanks");
  assert.equal(calls.length, 2);

  const [reply, notify] = calls.map((c) => c.json);
  assert.deepEqual(reply.to, ["dana@example.com"]);
  assert.equal(reply.subject, "Re: joining the Gender Harmony Institute network");
  assert.match(reply.text, /^Hi Dana,/);
  assert.match(reply.text, /second Thursday of each month at 12:00 PM Mountain/);
  assert.match(reply.text, /never charge you or the family/);

  assert.deepEqual(notify.to, ["intake@example.org"]);
  assert.equal(notify.reply_to, "dana@example.com");
  assert.equal(notify.subject, "[GHI-THERAPIST] New therapist inquiry: Utah, Idaho / LMFT");
  assert.match(notify.text, /Practice: +Cottonwood Counseling/);
  assert.match(notify.text, /Works with: +Teens, Families/);
  assert.match(notify.text, /Consult list: +yes/);
  const json = JSON.parse(notify.text.match(/```json\n([\s\S]*?)\n```/)[1]);
  assert.equal(json.form_type, "therapist");
  assert.equal(json.source_page, "/therapists");
  assert.equal(json.license_type, "LMFT");
  assert.equal(json.works_with, "Teens, Families");
  assert.equal(json.source, "website-form");
  assert.ok(!("message" in json));

  const allLogs = logged.join("\n");
  assert.ok(!allLogs.includes("dana@example.com") && !allLogs.includes("Cottonwood"));
});

test("therapist form: consult line is left out when the box is not ticked; 'about' is optional", async () => {
  await onRequestPost({ request: request(therapistSubmission({ consult_list: "", about: "" })), env: ENV });
  assert.equal(calls.length, 2);
  assert.doesNotMatch(calls[0].json.text, /case consultation/);
  assert.match(calls[1].json.text, /How they work:\n\(blank\)/);
});

test("therapist form: missing license type or states is a 400, no email sent", async () => {
  let res = await onRequestPost({ request: request(therapistSubmission({ license_type: "" })), env: ENV });
  assert.equal(res.status, 400);
  assert.match(await res.text(), /license type is required/);
  res = await onRequestPost({ request: request(therapistSubmission({ states: "  " })), env: ENV });
  assert.equal(res.status, 400);
  assert.equal(calls.length, 0);
});

test("therapist form without RESEND_API_KEY: forwards to FormSubmit with a therapist subject", async () => {
  const res = await onRequestPost({ request: request(therapistSubmission()), env: {} });
  assert.equal(res.status, 303);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].init.headers.Referer, "https://preview.example.pages.dev/therapists");
  assert.equal(calls[0].form._subject, "New therapist inquiry from the GHI website");
  assert.equal(calls[0].form.license_type, "LMFT");
  assert.equal(calls[0].form.works_with, "Teens, Families");
  assert.ok(!("message" in calls[0].form));
});

test("intake form keeps its shape: form_type absent means intake, source_page is carried in the JSON", async () => {
  await onRequestPost({ request: request(submission({ source_page: "/contact" })), env: ENV });
  const json = JSON.parse(calls[1].json.text.match(/```json\n([\s\S]*?)\n```/)[1]);
  assert.equal(json.form_type, "intake");
  assert.equal(json.source_page, "/contact");
  assert.equal(calls[1].json.subject, "[GHI-INTAKE] New inquiry: Utah / My child");
});
