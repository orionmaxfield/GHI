# Intake pipeline: one-time setup (Orion)

What the branch `claude/intake-dec10` does: the contact form on `/contact` now posts to
`/api/contact`, a Cloudflare Pages Function (`functions/api/contact.js`). It drops bots, then

1. emails the intake auto-reply (`functions/templates/intake-reply.js`) to the person who wrote in,
2. emails a `[GHI-INTAKE] New inquiry: <state> / <who for>` notification to `NOTIFY_TO`
   (a human summary plus a fenced JSON block of the fields, for the Layer 3 sweep),
3. redirects to `/thanks`.

**Safe before setup.** With no `RESEND_API_KEY` set, the function forwards the submission to
FormSubmit (the same `info@` endpoint and field names the form used before) and still redirects
to `/thanks`. So merging the branch before the steps below changes nothing for inquirers except
the bot checks. Steps 1 to 3 below are the only Orion-only work; about 10 to 15 minutes, mostly
waiting on DNS.

## 0. Approve the wording (2 min, no account needed)

`functions/templates/intake-reply.js` holds the auto-reply from `drafts-2026-12-06.md` section 1.
It is not approved yet. Edit the text between the backticks; `{{firstName}}` is the only
placeholder. Subject line is the `subject` constant at the top. Commit, and that is the only
place the wording lives.

## 1. Resend account + domain (5 min)

1. Sign up at https://resend.com (free tier: 3,000 emails/month, 100/day, 1 domain; a normal
   month of inquiries uses a few dozen).
2. Domains > Add Domain > `genderharmony.institute`, region US (us-east-1). Resend shows the DNS
   records to add; they look like the table below, but **copy the values from the Resend page**,
   the DKIM value is unique to the account.
3. API Keys > Create API Key, name `ghi-website-intake`, permission **Sending access**, domain
   `genderharmony.institute`. Copy it once; it is shown once. It goes into Pages in step 3.

## 2. DNS records in Cloudflare (5 min + propagation)

Cloudflare dashboard > genderharmony.institute > DNS > Records. All of these are **DNS only**
(grey cloud; TXT and MX records cannot be proxied anyway).

| Type | Name (host) | Value | Why |
|------|-------------|-------|-----|
| TXT | `resend._domainkey` | `p=MIGf...` (long key from the Resend page) | DKIM: signs our mail as genderharmony.institute |
| MX | `send` | `feedback-smtp.us-east-1.amazonses.com`, priority 10 | Resend's return-path (bounce) subdomain |
| TXT | `send` | `v=spf1 include:amazonses.com ~all` | SPF for that return-path subdomain |

Then click **Verify** in Resend. Usually passes within minutes; Cloudflare DNS propagates fast.

### SPF: do not break Microsoft 365

GHI mail (`info@` in Outlook) is Microsoft 365, so the root domain already has an SPF TXT record
at `@`, something like `v=spf1 include:spf.protection.outlook.com -all`. Rules:

- **Never add a second SPF TXT record on the same name.** Two SPF records = SPF fails for
  everyone, including Outlook. If a record is ever added for `@`, it is one merged record.
- Resend's SPF goes on the **`send` subdomain** (table above), so the `@` record normally does
  not need to change: Resend puts the bounce address on `send.genderharmony.institute`, SPF is
  checked there, and DMARC alignment comes from the DKIM signature on the root domain.
- If Resend's page asks for SPF on the root domain instead (older setups) or you want belt and
  braces, edit the existing `@` record to
  `v=spf1 include:spf.protection.outlook.com include:amazonses.com -all`
  (keep Outlook's include, add Resend's, one record). That stays well under the 10-lookup limit.

### DMARC (recommended, 1 min)

If there is no `_dmarc` TXT yet: `_dmarc` -> `v=DMARC1; p=none; rua=mailto:info@genderharmony.institute`.
`p=none` only reports; it never blocks mail. If a DMARC record already exists, leave it; Resend's
DKIM aligns with it. Do not set `p=reject` until Outlook mail has been seen passing in the reports
for a few weeks.

### Check the DNS from a terminal

```
dig +short TXT resend._domainkey.genderharmony.institute
dig +short MX send.genderharmony.institute
dig +short TXT send.genderharmony.institute
dig +short TXT genderharmony.institute          # the @ SPF, still one record, still has outlook
```

## 3. Pages environment variables (2 min)

Cloudflare dashboard > Workers & Pages > the GHI Pages project > Settings > **Variables and
Secrets** (older UI: Environment variables). Add for **both Production and Preview**:

| Variable | Type | Value |
|----------|------|-------|
| `RESEND_API_KEY` | Secret (encrypted) | the `re_...` key from step 1 |
| `NOTIFY_TO` | Plaintext | `info@genderharmony.institute` (this is also the default if unset; set it to send the `[GHI-INTAKE]` copy somewhere else) |

Variables apply to the **next deployment**. After saving, either push a commit or open the latest
deployment and choose **Retry deployment**.

## 4. Test on a preview deployment (5 min)

1. Push the branch: `git push -u origin claude/intake-dec10`. Pages builds a preview at
   `https://claude-intake-dec10.<project>.pages.dev` (the exact URL is in the Pages deployments list).
2. **Before** the key exists (or with the Preview-scoped key removed): submit the preview form
   with your own email. Expect: redirect to `/thanks`, and a FormSubmit-style email in `info@`.
   That confirms the fallback.
3. **After** step 3: submit again. Expect within a minute: (a) the auto-reply in your inbox, from
   `Gender Harmony Institute <info@genderharmony.institute>`, reply-to `info@`; (b) in `info@`,
   `[GHI-INTAKE] New inquiry: <state> / <who for>` with the JSON block at the bottom. Hit Reply on
   it: it should address the inquirer, not info@.
4. Bot checks: submit with the page's hidden `_honey` field filled (DevTools) and expect `/thanks`
   with no email; submit 6 times quickly and expect a "Please wait a moment" page on the 6th.
5. Spam folder check: open the auto-reply's headers (Outlook: File > Properties, or Gmail: Show
   original) and look for `dkim=pass`, `spf=pass`, `dmarc=pass`.
6. Resend dashboard > Emails shows each send with status. Pages > deployment > **Functions logs**
   (real-time logs) shows `[contact] ...` lines with status codes only, never the message.

Local alternative, optional: `npx wrangler pages dev . --binding RESEND_API_KEY=re_...` serves the
site plus the function at `http://localhost:8788`.

Unit tests (no network, no key): `node --test` from the repo root, or `python3 check.py` which
runs them as part of the site check.

## 5. Go live

Merge `claude/intake-dec10` into `main` (main auto-deploys). Nothing else to flip: the function
uses Resend as soon as the Production `RESEND_API_KEY` exists, FormSubmit until then.

## 6. Rollback

Two levels, pick the smallest that fits:

- **Stop using Resend, keep the function** (1 min): delete `RESEND_API_KEY` in Pages > Settings >
  Variables and Secrets, then Retry deployment. The function forwards to FormSubmit again. Bot
  checks and the rate limit stay.
- **Return to the pre-December form** (one edit, 2 min): in `contact.html` change the form tag
  back to `action="https://formsubmit.co/info@genderharmony.institute"`, restore the three hidden
  FormSubmit fields above `_honey`:

  ```html
  <input type="hidden" name="_subject" value="New inquiry from the GHI website">
  <input type="hidden" name="_template" value="table">
  <input type="hidden" name="_next" id="next-url" value="https://genderharmony.institute/thanks.html">
  ```

  and swap the `form-ts` script back to
  `document.getElementById('next-url').value = location.origin + '/thanks.html';`.
  Or simply `git revert` the "contact.html: post to /api/contact" commit on this branch.
  `check.py` accepts either form action. The function can stay in the repo unused.

Note: FormSubmit's regular endpoint shows a captcha page after submit (the form has never set
`_captcha=false`); the function's fallback uses FormSubmit's AJAX endpoint, which has none.

## Operating limits, so nothing surprises you

- **Rate limit** is an in-memory map inside one Worker isolate: 5 submissions per IP per 10
  minutes, per data center, reset on redeploy or idle eviction, capped at 1,000 tracked IPs. It
  stops double-click storms and runaway scripts; it is not a security boundary. If spam ever
  becomes a problem, the next step is Cloudflare Turnstile on the form (free) or KV-backed limits.
- **Bot checks**: a filled honeypot, or a submit less than 2 seconds after the page rendered, gets
  a silent redirect to `/thanks` and no email. People with JavaScript off cannot use the form (the
  timestamp is set by a script); the page tells them so in a `<noscript>` line and gives the
  email address.
- **Delivery order**: auto-reply first, then the notification; the notification says whether the
  auto-reply went out. If Resend rejects the notification, the submission is forwarded to
  FormSubmit so it is never lost; if that also fails the person sees a "we couldn't send your
  message, please email us" page (HTTP 502).
- **Free tier**: 100 emails/day. Each inquiry is 2 emails, so 50 inquiries/day before Resend
  starts rejecting; the FormSubmit fallback would then catch the notification side.

## Privacy: health-adjacent details now travel through Resend

The message field often holds health-adjacent information about the inquirer or their child.
Before, that text went form -> FormSubmit -> Microsoft 365. Now it goes form -> Cloudflare
Worker -> Resend -> Microsoft 365 (and a copy of the auto-reply goes to the inquirer's mail
provider). Resend is a processor; its terms are at https://resend.com/legal/dpa (Data Processing
Addendum, GDPR/CCPA language, subprocessors listed) and https://resend.com/legal/privacy-policy.
Things worth doing:

1. **Resend stores sent email content in its Emails log** so it can show it in the dashboard.
   In Settings look for the data-retention / "store email content" option and set the shortest
   retention available (or metadata only). The notification body includes the inquirer's message.
2. **Keep the "share only what you're comfortable" line** in the auto-reply template, and the
   "please don't include medical records" hint under the form. They are the honest mitigation for
   asking health-adjacent questions over email. The Dec 6 draft's note about a phone option is
   still open for your call.
3. `privacy.html` already lists "our email provider, our website host, our contact-form service"
   as service providers, which covers Resend generically. Naming it is optional.
4. The function never logs field contents; Cloudflare's Functions logs carry status codes only.
   Cloudflare itself sees the request body in transit as the host, as it did before.
