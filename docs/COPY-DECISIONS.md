# Copy and content decisions for the site redesign (Dec 10 2026)

Branch `claude/site-redesign-dec10`. Preview: https://claude-site-redesign-dec10.gender-harmony-institute.pages.dev. Nothing here is live; nothing ships until Orion says so.

Every decision that is waiting on Orion, in one place, with proposed wording ready to paste. For each item: the question, where the text lives on the branch (file:line), the proposed wording in the site's voice, the recommendation, and the phrase to say. Where a fact is unknown there are two variants, "if yes" and "if no". Say "use the proposed wording" and all the recommendations go in as written; or quote an item number and edit a line.

Sources: `docs/REDESIGN-NOTES.md` items 1-16, `~/agents/state/ghi/growth/DECISIONS.md`, `~/agents/state/ghi/growth/WEBSITE-BRIEF.md`, `~/agents/state/ghi/growth/CONTENT-ENGINE.md`, `~/agents/state/ghi/public-profiles-check-2026-12-10.md`, `~/agents/state/ghi/automation/templates/`, and the pages on the branch.

Facts the site can back today (used below, nothing else): a nonprofit coordination and referral service; EIN 92-3827527; PO Box 17227, Salt Lake City, UT 84117; info@genderharmony.institute; nationwide by telehealth; intake conversation and coordination are free; the intake coordinator is not a licensed therapist; therapy by independent licensed clinicians who set their own fees; clinician names are not published; not a crisis line (988 on every page); the founders' op-ed, Deseret News, May 27 2024, reprinted in Public Square Magazine, May 29 2024. Not confirmed anywhere in the files: 501(c)(3) status, state of incorporation, founding month, whether coaching costs anything, whether GHI checks licenses with the state board, whether a first name goes to the therapist, who answers (385) 474-1479.

## Quick answer sheet

| # | Decision | Recommendation | Say |
|---|---|---|---|
| 1 | Title tags | Ship the table | `titles: ship` |
| 2 | Auto-reply templates (text at the end) | Approve as written, one optional line | `templates: fine` |
| 3 | Referral sentence: first name or not | Keep the branch sentence | `referral: as is` |
| 4 | Publish the consult day and time | Publish | `consult: publish` |
| 5 | Trust strip: founded 2024, op-ed, press page, names | Founded + op-ed + press page yes; names your call | `trust: founded, press, names no` |
| 6 | Phone in the footer | None until a number is answered | `phone: none yet` |
| 7 | Parents page "written guide" promise | Replace with links to the two articles | `guide: link the articles` |
| 8 | Outside resources | Replace the single link with the neutral set the articles already cite | `outside: neutral set` |
| 9 | Three new FAQ questions | Add all three as written | `faq: add all three` |
| 10 | 501(c)(3) on Donate | Keep "may be" until the IRS lookup is done | `501c3: not yet` |
| 11 | Name the licensure compacts | Keep | `compacts: keep` |
| 12 | Analytics and the privacy page | Cloudflare Web Analytics yes, Google Ads tag no | `analytics: cloudflare only` |
| 13 | Self-hosted fonts | Yes, as a follow-up after merge | `fonts: later` |
| 14a | Does parent coaching cost anything | Say it is free, if it is | `coaching: free` |
| 14b | Detransition peer resources | None for now | `detrans peers: none` |
| 14c | The vetting sentence in article 5 | Match it to FAQ answer 9c | (covered by 9) |
| 15a | Consult cost and CE credit | Add "no cost, no CE credit", if true | `consult: free, no CE` |
| 15b | Fee sentences in article 11 | Keep | `fees: keep` |
| 15c | Consult link by emailing info@ | Fine | `consult email: fine` |
| 15d | Homepage "From the resources" picks | Lead with the family articles 1, 9, 10 | `home: 1, 9, 10` |
| 16 | Merge | Merge once 1-4 are answered; Resend setup after | `merge` |

---

## 1. Title tags

**Question.** Ship the 27 titles as the branch now serves them (with "gender dysphoria" in titles, per DECISIONS.md Q5), or revert any row?

**Where.** Every page's `<title>`, `og:title` and `twitter:title`; the table in `docs/TITLE-PROPOSALS.md` (Current column); `check.py` enforces the match.

**Proposed wording.** As on the branch. The nine that changed from main:

- index: `Gender Dysphoria Therapist Referrals for Families — GHI`
- parents: `Therapist for a Child Questioning Gender — For Parents`
- individuals: `Gender Identity Therapist Matching, at Your Pace — GHI`
- detransition: `Detransition Support & Therapist Matching — GHI`
- advocates: `Supporting Someone Transitioning, Different Values — GHI`
- about: `About GHI: a Nonprofit Gender Dysphoria Referral Service`
- faq: `Gender Dysphoria Therapy FAQ: Cost, Timing, Matching — GHI`
- contact: `Contact GHI — Free Intake Call, Gender Dysphoria Therapist`
- donate: `Donate — Nonprofit Helping Families with Gender Dysphoria`

**Recommendation.** Ship. Every title is under 60 characters, leads with a phrase people type, and claims only what the site says (refers and coordinates; does not provide therapy). Reverting a row is one line in the table's "Live on main" column.

**Say.** `titles: ship`, or `titles: revert <page>`.

## 2. Auto-reply templates

**Question.** Approve the wording of the intake auto-reply and the therapist auto-reply (site), and the consult-link reply and three consult reminders (sweep). Full text is in the last section of this file.

**Where.** `functions/templates/intake-reply.js:8-30`, `functions/templates/therapist-reply.js:9-26`; `~/agents/state/ghi/automation/templates/intake.md`, `consult-link-reply.md`, `announce.md`, `week-before.md`, `hour-before.md`; approval state in `~/agents/state/ghi/automation/templates/approvals.json`.

**Proposed wording.** As written at the end of this file, with one optional addition to the intake reply, after "Share only what you're comfortable putting in an email" (the Dec 6 draft's note asked whether the privacy line should be stronger, since the reply asks for health-adjacent details by email):

> Share only what you're comfortable putting in an email. If you'd rather not write any of this down, reply with a phone number and a good time, and we'll call instead. A short answer is plenty.

Two small things to know, no action needed unless you want one: the site's intake reply uses the subject `Re: your message to Gender Harmony Institute` (the form has no subject line) while the sweep's copy uses `Re: {subject}`; and the site templates sign "Gender Harmony Institute" while the consult emails sign "Orion Maxfield". Both are deliberate (the consult emails go from orion@ to colleagues).

**Recommendation.** Approve as written, and take the optional phone line in the intake reply. Approval here also unlocks the sweep's auto-send for the intake reply, the plain consult-link reply and the three reminders (the referral reply is always a draft, approved or not).

**Say.** `templates: fine` (with or without `+ phone line`), or quote a line to change.

## 3. The referral sentence: first name or not

**Question.** The brief says "we email you with their first name and what they are looking for". The branch says "with what they are looking for, never more than they have agreed to share". Which is current practice?

**Where.** `therapists.html:130` (step 2 of "What a referral looks like"); `resources/what-a-ghi-referral-looks-like.html:188` (same step in the long version).

**Proposed wording.**

If no first name goes to the therapist, or you want the promise rather than the detail (as on the branch now):

> If your practice fits, we email you with what they are looking for — never more than they have agreed to share — and ask whether you have room.

If yes, a first name is sent:

> If your practice fits, we email you with their first name and what they are looking for — never more than they have agreed to share — and ask whether you have room.

**Recommendation.** Keep the branch sentence. It is true under either practice, it is a privacy promise GHI can keep, and the detail of a first name is not what a clinician reading the page needs to know. The referral template (`referral-frame.md`) is a draft every time, so practice can vary case by case without the page being wrong.

**Say.** `referral: as is` or `referral: first name`.

## 4. Publishing the consult day and time

**Question.** The branch publishes "second Thursday of each month at 12:00 PM Mountain, by video" for the first time. Right to publish?

**Where.** `therapists.html:139` (paragraph) and `:188` (the checkbox label); `resources/monthly-case-consultation-for-clinicians.html:95,132,186,209,227` (article 12); `index.html:196` (homepage blurb); `functions/templates/therapist-reply.js:25` (the consult line of the auto-reply); the sweep's `consult-link-reply.md`, `announce.md`, `week-before.md`, `hour-before.md`.

**Proposed wording.**

If publish (as on the branch):

> Clinicians in and around the network meet by video on the **second Thursday of each month at 12:00 PM Mountain**: collaborative discussion, shared learning, and professional support for work that can feel isolating. Bring a case (de-identified), or come and listen; most people do the first time. Nothing identifying leaves the call. Tick the box on the form below and we'll send the link by email.

If hold: the therapists paragraph becomes

> Clinicians in and around the network meet by video once a month: collaborative discussion, shared learning, and professional support for work that can feel isolating. Bring a case (de-identified), or come and listen; most people do the first time. Nothing identifying leaves the call. Tick the box on the form below and we'll email you the day, the time and the link.

the checkbox label becomes `Add me to the monthly case consultation list (we'll email the day, time and link)`, the consult line in `therapist-reply.js` becomes "You asked to join the monthly case consultation. We'll email you the day, the time and the link before the next one. Bring a case, or come and listen.", the homepage blurb drops the time, and article 12 is reverted in one commit (it is built on the time).

**Recommendation.** Publish. The same day and time already go to the 44 addresses on the invites tab every month, sit in the approved social-post drafts, and are in every consult template. Publishing costs nothing as long as the time is fixed; if it ever moves, the places to change are the ones listed above.

**Say.** `consult: publish` or `consult: hold`.

## 5. Trust strip extras: founded 2024, op-ed link, press page, founder names

**Question.** Four separate yeses: (a) "founded 2024" in the trust strip and on About, (b) a link to the Deseret News op-ed, (c) a /press page, (d) the founders' names with titles on About (DECISIONS.md Q3).

**Where.** `index.html:120-128` (trust strip, four items today); `about.html:118` ("What we are"); footer on every page (`index.html:220` contact block, `:251` fine print); /press does not exist yet.

**Proposed wording.**

(a) Founded. Trust strip, a fifth item: `A nonprofit, founded 2024`. About, a new sentence after the first paragraph at `about.html:118`:

> Gender Harmony Institute was founded in 2024. It is a nonprofit, funded by donations, and it is not a clinic: we coordinate and refer.

If you can also confirm Utah incorporation, the strip item becomes `A Utah nonprofit, founded 2024` and the About sentence "was founded in Utah in 2024". The op-ed (May 2024) says "recently founded" and the NPI record is from November 2024, so the year is safe; the state is not confirmed in the files.

(b) Op-ed link. Trust strip item: `As written about in the Deseret News` (linking the op-ed). About, one sentence: `Our founders wrote about why we exist in the Deseret News (May 2024).`

(c) /press page, whole text:

> **Gender Harmony Institute in the press**
>
> "An alternative to gender transition," an opinion piece by the founders of Gender Harmony Institute. Deseret News, May 27, 2024. Reprinted by Public Square Magazine, May 29, 2024.
>
> Media inquiries: info@genderharmony.institute. We do not comment on individual families or clinicians, and we do not publish clinician names.

(The op-ed's exact headline should be checked against the Deseret page before publishing; the URLs are in `~/agents/state/ghi/growth/GROWTH-PLAN.md:115`.)

(d) Founder names. If yes:

> Gender Harmony Institute was founded in 2024 by [Name], president; [Name], vice president; and [Name], clinical director. They wrote about why in the Deseret News (May 2024). Our intake coordinator is Orion Maxfield. The clinicians in our network are not named on this site.

If no: nothing is added; the press page still links the op-ed, which carries the byline.

**Recommendation.** (a), (b) and (c) yes: all three are public facts and the About page is the weakest trust page on the site. (d) is your call and the least certain item here. DECISIONS.md recommends yes (titles only, no bios). The reason to hesitate: the About page today promises "we don't publish clinician names, because in this climate protecting the people who do this work is part of making the work possible", and if any founder also sees clients, naming them sits oddly next to that sentence. If yes, keep it to names and titles.

**Say.** `trust: founded, press, names yes` or `trust: founded, press, names no` (and `utah` if you confirm the state).

## 6. Phone in the footer

**Question.** The footer shows email and PO Box only. Add a phone, and which one? (DECISIONS.md Q7: (385) 474-1479 is on the Psychology Today profile and the NPI record; nobody has confirmed a human answers it.)

**Where.** `index.html:220` and the same footer block on every page; `contact.html` "What happens next" area.

**Proposed wording.**

If yes, a number:

> Footer: `info@genderharmony.institute · (385) 474-1479`
>
> Contact page, one line: `Prefer to call? (385) 474-1479. If no one picks up, leave a message and we'll call back within a few business days.`

If no: the footer stays as it is. The public-profiles check then wants the Psychology Today phone removed or kept knowingly, so that the two public listings agree.

**Recommendation.** None yet. A published number that goes to voicemail nobody checks is worse than no number. Add it the day someone owns it (DECISIONS.md Q7's Google Voice option lets the agents monitor it).

**Say.** `phone: none yet`, `phone: 385`, or `phone: voice`.

## 7. The parents page "written guide" promise

**Question.** "We're building a written guide that walks parents through this, step by step, for the first weeks. If you'd like it when it's ready, mention it when you reach out." A promise with no object. Ship a guide, cut the sentence, or replace it?

**Where.** `parents.html:129`.

**Proposed wording.** Replace the sentence with two that are true today (both articles exist on the branch):

> If you want more than this page, start with <a href="/resources/teen-questioning-gender-what-to-do-this-week">what to do this week</a> and <a href="/resources/how-to-keep-talking-clarity-then-connection">how to keep talking</a>. They walk through the first weeks step by step, in the same order: clarity, then connection.

If you would rather cut: delete line 129; the section ends on "Skipping the first step is why so many of these conversations collapse."

If the guide is really coming: keep the sentence and name a date in this file so it is not an open promise.

**Recommendation.** Replace. It keeps the sentence's job (a next step for a parent who wants more) without promising anything the site cannot hand over.

**Say.** `guide: link the articles`, `guide: cut`, or `guide: keep`.

## 8. Outside resources

**Question.** The resources hub has one outside link, Biological Integrity ("a project of the American College of Pediatricians"). The brief flagged it as editorial: the organization is itself a party in the public debate, which sits next to the FAQ's "we won't take sides". Options: several links across the range the About page describes, a neutral practical set, or none.

**Where.** `resources.html:149-153`.

**Proposed wording.**

Neutral set (the outside sources the articles already cite, nothing new):

> **Outside resources**
>
> We keep this list short and practical. None of these is a referral, and we have no relationship with any of them.
>
> - **988 Suicide & Crisis Lifeline** (988lifeline.org). Call or text 988, any hour. We are not a crisis service.
> - **American Psychological Association, "How to choose a psychologist"** (apa.org). Plain questions to ask any therapist before you start.
> - **Your state's licensing board.** Every state publishes a lookup where you can check a therapist's license. Search "[your state] therapist license lookup".
> - **Interstate licensure compacts**: PSYPACT (psypact.gov), the Counseling Compact (counselingcompact.gov), the Social Work Licensure Compact (swcompact.org). Whether one applies to your therapist is a question for them.
>
> Know a resource that belongs here? Email us.

If keep Biological Integrity: it stays as the first entry, with its current one-line description, above the neutral set.

If none: the section is removed and the "Know a resource that belongs here? Email us." line stays under the articles.

**Recommendation.** Neutral set, and drop Biological Integrity. This is a judgment call and one of the least certain items: the link was chosen by someone at GHI for a reason, and this file does not know it. The case for dropping it is the site's own words: the FAQ promises "no" to both sides, and article 2 says "we do not ask therapists what they believe". A single outside link that readers on one side will recognize as a party to the debate costs more trust than it adds. If the link stays, saying so is a one-word answer and the neutral set goes under it.

**Say.** `outside: neutral set`, `outside: keep BI + neutral set`, or `outside: none`.

## 9. Three new FAQ questions

**Question.** The brief asks for "Do you take insurance?", "Are you religious?" and "How do you choose therapists?" None is on the branch; the third needs your facts.

**Where.** `faq.html:186-218` (the eight `<details>` blocks) and the FAQPage JSON-LD at `faq.html:66-135`, which `check.py` checks word for word. Each new question is one `<details>` plus one `mainEntity` item.

**Proposed wording.**

9a. **Do you take insurance?**

> We don't bill anyone, because there is nothing to pay us: our intake conversation and coordination are free. Therapy fees and insurance are between you and the therapist. Whether a therapist takes your insurance varies by clinician and state, and the right match may not be in your plan's network, so some families pay out of pocket. If staying in-network matters to you, say so in the first conversation and we'll search with that in mind.

9b. **Are you religious?**

> No. We are not a faith organization, and we don't ask therapists what they believe. Our network includes clinicians from a range of professional, religious, political, and personal backgrounds; what unites them is an approach, not a creed. If your faith matters to you, tell us. It is one of the things we listen for when we match, and your values won't be discredited.

9c. **How do you choose therapists?**

If GHI does not check licenses with the state board (or you are not sure):

> We talk with every clinician before they join the network, about how they practice and whether they make room for a young person's experience and a family's values at the same time, without rushing anyone in any direction. We don't refer to anyone who practices conversion therapy, or to anyone who pushes toward a fixed destination of any kind. That is the honest extent of it: we are a small coordination and referral service, not a licensing board. You are always free to check a therapist's license with your state, and the clinical relationship is yours.

If yes, GHI confirms each clinician's license with the state board before referring:

> We talk with every clinician before they join the network, about how they practice and whether they make room for a young person's experience and a family's values at the same time, without rushing anyone in any direction. We confirm their license with the state before we refer to them. We don't refer to anyone who practices conversion therapy, or to anyone who pushes toward a fixed destination of any kind. That is the honest extent of it: we are a small coordination and referral service, not a licensing board, and the clinical relationship is yours.

**Recommendation.** Add all three. 9a and 9b use only sentences already on the site (how-it-works, article 2, therapists). 9c is the one that depends on a fact: its first sentence is lifted from article 5 (`resources/is-this-conversion-therapy.html:202`, item 14c) so the two match. Use the "if yes" version only if license checks really happen every time; it is the single most reassuring true thing the answer could say, and the single worst thing to say if it is not always true.

**Say.** `faq: add all three` (and `licenses: yes` or `licenses: no`), or quote the question and edit.

## 10. 501(c)(3) on the Donate page

**Question.** Donate says "Donations may be tax-deductible; please consult your tax advisor." Say "501(c)(3)" only if the IRS determination letter says so.

**Where.** `donate.html:130`; footer fine print on every page (`index.html:251` and the same line elsewhere); the Organization JSON-LD already carries `taxID`.

**Proposed wording.**

If yes (determination letter in hand, or the IRS Tax Exempt Organization Search shows GHI as 501(c)(3)):

> Donate: `Gender Harmony Institute is a 501(c)(3) nonprofit. EIN 92-3827527. Donations are tax-deductible to the extent allowed by law.`
>
> Footer: `© 2026 Gender Harmony Institute, a 501(c)(3) nonprofit. EIN 92-3827527. We are a coordination and referral service; ...` (rest unchanged)

If no, or not yet checked: leave both as they are.

**Recommendation.** Not yet. The lookup is one minute at apps.irs.gov/app/eos with the EIN, and the Ad Grants application (`~/agents/state/ghi/growth/ad-grants/DECIDE-NOW-LINES.md` G9a) needs the same letter, so it is worth doing once; until then the softer line is the true one.

**Say.** `501c3: confirmed` or `501c3: not yet`.

## 11. Naming the licensure compacts

**Question.** Article 3 names PSYPACT, the Counseling Compact and the Social Work Licensure Compact, links them, and says it does not summarize their rules. Keep, or drop the names?

**Where.** `resources/why-your-therapist-must-be-licensed-in-your-state.html:191` (paragraph) and `:232-234` (the three links in "Where this comes from").

**Proposed wording.**

If keep: as on the branch.

If drop the names, line 191 becomes:

> Some. Several professions have interstate agreements that let a clinician licensed in one member state practice in the others, under rules each agreement sets. Some states also have temporary-practice provisions. Whether any of this applies to a particular therapist and a particular family depends on the profession, the two states, and the current status of each agreement, which changes. We don't summarize those rules here, because a summary would be out of date quickly and because it is the therapist's job to know their own licensure. Ask them, and if you want to check, ask your state's board.

and lines 232-234 come out.

**Recommendation.** Keep. The names are public, the links go to the compacts' own sites, the article makes no claim about what they allow, and a parent who reads it gets the right word to ask about. (If item 8 takes the neutral set, the same three links appear on the hub; keeping both consistent is one decision.)

**Say.** `compacts: keep` or `compacts: drop names`.

## 12. Analytics and the privacy page

**Question.** Not on the branch: Cloudflare Web Analytics (cookieless) and a Google Ads conversion tag on /thanks for Ad Grants. Each needs a yes and a privacy-page sentence.

**Where.** `privacy.html:153-154` ("Cookies. This website does not use advertising or tracking cookies."); `thanks.html` for any tag.

**Proposed wording.**

Cloudflare only (the privacy page stays true):

> **Cookies and analytics**
>
> This website does not use advertising or tracking cookies. We use Cloudflare Web Analytics to count visits to each page. It sets no cookies, stores no personal information, and does not follow you to other sites.

If the Google Ads tag goes on /thanks as well, add:

> On the one page you see after sending us a form, a Google Ads tag records that a form was sent, so that our Google Ad Grants account (free search ads for nonprofits) can count it. That tag may set a cookie from Google. It is on that page only, and it does not read what you wrote.

and the first sentence changes to "This website does not use advertising or tracking cookies, with one exception described below."

**Recommendation.** Cloudflare yes, Google Ads tag no for now. The privacy page's flat "no tracking cookies" is a real trust signal on this site; the brief (section 6) allows the Ad Grants conversions to be imported by hand from the Inquiries sheet each month instead. Revisit if the hand import proves too clunky.

**Say.** `analytics: cloudflare only` or `analytics: both`.

## 13. Self-hosted fonts

**Question.** Google Fonts is the one third-party request (83 of the 93 KB a cold page downloads, and one of two render-blocking requests). Self-host the two families?

**Where.** `<link>` tags in every page's head (for example `resources.html:84-86`); `styles.css`.

**Proposed wording.** None; nothing visible changes. The privacy page would gain one true sentence if wanted: "Fonts are served from this website, not from a third party."

**Recommendation.** Yes, as a small follow-up after merge, not a reason to hold the branch.

**Say.** `fonts: later` or `fonts: leave`.

## 14a. Does parent coaching cost anything

**Question.** No page says whether coaching is free. Article 7 says "Ask about coaching in that first conversation". Meanwhile the trust strip says "Nothing to pay us: intake and matching are free" and the footer says "Our intake conversation and coordination are free", so if coaching has a fee the site is already leaning on a sentence that leaves it out.

**Where.** `resources/parent-coaching-vs-therapy.html:201`; `faq.html:197` (the coaching answer, also in JSON-LD at `:90`); `parents.html:120`.

**Proposed wording.**

If coaching is free:

> Article 7, line 201: `What does it cost? Nothing. Coaching is free, like our intake conversation and coordination; there is nothing to pay us. Therapy fees are set by each independent therapist, and we surface cost questions early, not late.`
>
> FAQ coaching answer, add one sentence at the end: `Coaching is free.`
>
> Parents page, line 120, add after "Our intake coordinator offers educational coaching": `(free, like everything we do ourselves)`.

If coaching costs something: tell us what, and the three places say it plainly; the trust strip item becomes `Nothing to pay us for intake or matching`.

If you would rather leave it: as on the branch.

**Recommendation.** Say it is free, if it is. The question is one every parent has, and the article currently answers it with "ask".

**Say.** `coaching: free`, `coaching: costs <what>`, or `coaching: leave`.

## 14b. Detransition peer resources

**Question.** Article 6 says plainly that GHI is not a detransition support group and names no peer resources. List any?

**Where.** `resources/detransition-support-finding-a-therapist.html:193-194`.

**Proposed wording.**

If yes (you name them), the paragraph gains:

> If what you need is other people who have walked this road, that is a real need and a different search. Two places people have told us were useful: [Name] and [Name]. We have no relationship with either, and listing them is not a referral.

If no: as on the branch ("If what you need is other people who have walked this road, that is a real need and a different search; we won't pretend to be the answer to it.").

**Recommendation.** None for now, for the same reason as item 8: a peer group is something GHI cannot vouch for, and a reader on the detransition page is owed either a vetted answer or an honest "not us". This can be added later without touching anything else.

**Say.** `detrans peers: none` or `detrans peers: <names>`.

## 14c. The vetting sentence in article 5

**Question.** Article 5 says "We talk with every clinician before they join the network, about how they practice and whether they make room for a young person's experience and a family's values at the same time." That is the therapists page's "we set up a conversation" (`therapists.html:145`) and nothing more. It must match whatever FAQ answer 9c says.

**Where.** `resources/is-this-conversion-therapy.html:202`.

**Proposed wording.** Answer 9c above was written to open with this exact sentence, so if 9c goes in as proposed, article 5 is already consistent. If 9c takes the "we confirm their license with the state" variant, add the same sentence to line 202 after the first one.

**Recommendation.** Covered by item 9; nothing separate to decide.

**Say.** Nothing; answer 9.

## 15a. Consult cost and CE credit

**Question.** Article 12 and the therapists page say nothing about whether the consultation costs anything or carries CE credit, because no page does. Add it?

**Where.** `therapists.html:139`; `resources/monthly-case-consultation-for-clinicians.html:186` (the "when" answer) and the FAQPage text at `:132,209`; `functions/templates/therapist-reply.js:25`.

**Proposed wording.**

If free and no CE credit:

> Therapists page, after "Nothing identifying leaves the call.": `There is no cost and no CE credit; it is an hour with colleagues.`
>
> Article 12, line 186, add at the end: `There is no cost, and we do not offer CE credit.`
>
> Therapist auto-reply consult line, add before "Bring a case": `There is no cost and no CE credit.`

If something else is true (a fee, or CE through a partner): say what, and the same three places carry it.

If silent: as on the branch.

**Recommendation.** Add "no cost, no CE credit", assuming that is true. They are the two questions a clinician asks before deciding to show up, and answering them removes an email.

**Say.** `consult: free, no CE`, `consult: <what is true>`, or `consult: silent`.

## 15b. The fee sentences in article 11

**Question.** Article 11 keeps the therapists page's two fee sentences ("set your own fees"; "We never charge either side"). CONTENT-ENGINE's must-not-say column for topic 11 reads "fees". Did you mean no mention at all?

**Where.** `resources/what-a-ghi-referral-looks-like.html:189` ("We never charge either side."), `:196` ("set your own fees"), and the FAQPage text at `:132,213` which repeats the therapists page word for word.

**Proposed wording.**

If keep: as on the branch.

If cut: line 189 ends at "The clinical relationship is yours."; line 196 becomes "You remain fully independent: you practice under your own license and hold your own clinical judgment. We coordinate and refer."; the FAQPage item drops "set your own fees,". The therapists page itself keeps its sentences either way.

**Recommendation.** Keep. These are the page's independence promise and the one thing a clinician most wants to hear ("we don't ask for a share of anything"). The must-not-say column was most likely aimed at dollar figures and fee advice, which the article does not give.

**Say.** `fees: keep` or `fees: cut`.

## 15c. Getting the consult link by emailing info@

**Question.** Article 12 says people can also get the link by writing to info@genderharmony.institute (from the approved social-post drafts, not from a page). Fine, or should the article point only at the form's checkbox?

**Where.** `resources/monthly-case-consultation-for-clinicians.html:204` (the "how do I get the link" answer) and the FAQPage text at `:132,209`.

**Proposed wording.**

If fine: as on the branch.

If form only, line 204 becomes:

> On our therapists page, the join form has a box that reads "Add me to the monthly case consultation list"; tick it, with or without the rest of the form, and we will send the link by email. You will hear from us before the next second Thursday. Come once and just listen. Most people do.

and the FAQPage text becomes "Tick the box on the join form and we'll send the link by email."

**Recommendation.** Fine. info@ is the address on every page, the sweep reads it, and a clinician who already has it should not be sent to a form.

**Say.** `consult email: fine` or `consult email: form only`.

## 15d. Homepage "From the resources" picks

**Question.** The homepage block shows the three latest articles, which today means topics 10, 11 and 12: one for advocates and two for therapists. Lead with family articles instead?

**Where.** `index.html:192-196`.

**Proposed wording.** Articles 1, 9 and 10, with the hub's own blurbs shortened:

> **From the resources**
>
> - [My teen just told me they're questioning their gender. What do I do this week?](/resources/teen-questioning-gender-what-to-do-this-week) What you do and don't have to decide right now, and how to find help that won't rush your family.
> - [How to keep talking: clarity first, then connection](/resources/how-to-keep-talking-clarity-then-connection) Why these conversations collapse, and the one sentence families return to. Not a script.
> - [Staying close to a friend or sibling who is transitioning when you see it differently](/resources/staying-close-to-someone-transitioning-different-values) For the friend, sibling or grandparent who wants to stay in someone's life while holding different values.

If latest: as on the branch (10, 11, 12).

**Recommendation.** 1, 9, 10. The homepage's first reader is a parent; the therapist band lower on the page already sends clinicians to their own page and articles. The block is hand-picked, not automatic, so it does not drift when new articles land.

**Say.** `home: 1, 9, 10` or `home: latest`.

## 16. Merge

**Question.** Main is live. When 1-4 are answered the branch merges as is; everything else in this file can land before or after.

**Where.** The whole branch; `docs/INTAKE-SETUP.md` for the one-time Resend setup (without it both forms fall back to FormSubmit, as today).

**Recommendation.** Merge once 1-4 are answered. Then the Resend setup (about 15 minutes, mostly DNS wait), then the follow-ups you said yes to above.

**Say.** `merge`.

---

## Adjacent, not on the branch (one line each, so nothing is lost)

- **Psychology Today coverage sentence.** PT says "licensed in Utah, Idaho, Arizona, Florida, and Texas"; the site says nationwide. The profiles check (fix 4) proposes one sentence for both: `Our network includes clinicians licensed in Utah, Idaho, Arizona, Florida and Texas, and we help families in other states find a therapist with a similar approach.` It only goes on the site if you want the states named; the site's "nationwide, by telehealth, matched to clinicians licensed in your state" is true as it stands. Say `states: name them` or `states: leave`.
- **The outreach one-liner** in `~/agents/state/ghi/automation/templates/values.json` ("a network that connects families and individuals with therapists who respect their faith and values") is still awaiting your confirmation. It is close to the site's words; the site itself says "your values aren't discredited" and "not a faith organization". Say `one-liner: fine` or edit it.
- **Teams link.** `values.json` still holds `[SAME TEAMS LINK AS DEC 10]`; the sweep drafts instead of sending until the real permanent link is pasted in.

---

## The auto-send templates, in full

Six texts; the site's intake reply and the sweep's intake reply are the same wording, so five distinct replies plus the three reminders read as one pass. Placeholders are in braces. Everything below is marked NOT APPROVED today. The referral reply (`referral-frame.md`) is not here because it is a draft every time, approved or not.

### T1. Intake auto-reply (site form, `functions/templates/intake-reply.js`; identical body in the sweep's `intake.md`)

Subject (site): `Re: your message to Gender Harmony Institute`. Subject (sweep): `Re: {subject}`.

```
Hi {firstName},

Thank you for reaching out to Gender Harmony Institute. We'd be glad to help you find a good fit.

To point you to the right therapist, could you reply with a few details?

1. City and state (or the area you'd like care in)
2. Who the care is for, and their age range (child, teen, adult)
3. In person, telehealth, or either
4. Insurance you'd like to use, or a budget range if paying out of pocket
5. In a sentence or two, what you're hoping to get help with
6. Any preferences for a therapist (for example faith background, male or female, availability)

Share only what you're comfortable putting in an email. A short answer is plenty, and we can cover the rest by phone if you'd rather.

Once we hear back, we'll look for a therapist near you and follow up.

Warmly,
Gender Harmony Institute
info@genderharmony.institute
```

Optional (item 2): replace the "Share only..." paragraph with "Share only what you're comfortable putting in an email. If you'd rather not write any of this down, reply with a phone number and a good time, and we'll call instead. A short answer is plenty."

### T2. Therapist auto-reply (site join form, `functions/templates/therapist-reply.js`)

Subject: `Re: joining the Gender Harmony Institute network`. The consult paragraph appears only when they ticked the consult box.

```
Hi {firstName},

Thank you for writing to Gender Harmony Institute about the network. We read every message ourselves, and we'll reply within a few business days to set up a short conversation about how you work and the families we hear from.

A little about what to expect: we are a coordination and referral service, not a clinic. You stay fully independent, practice under your own license, set your own fees, and keep your own clinical judgment. We don't publish clinician names or profiles, and we never charge you or the family.

You asked to join the monthly case consultation: it meets the second Thursday of each month at 12:00 PM Mountain, by video. We'll send the link by email before the next one. Bring a case, or come and listen.

If anything changes in the meantime, just reply to this email.

Warmly,
Gender Harmony Institute
info@genderharmony.institute
```

(Item 4 "hold" changes the consult paragraph; item 15a "free, no CE" adds one sentence to it.)

### T3. Consult-link reply (sweep, `consult-link-reply.md`; the plain "here is the link" reply to a therapist who said yes; from orion@)

Subject: `Re: {subject}`.

```
Hi {first_name},

Thank you, and welcome. Our monthly Case Consultation meets on the second Thursday at 12:00 PM Mountain, on Microsoft Teams. The next one is {next_consult_long}.

Join on Microsoft Teams: {teams_link}

I've added you to the reminder list, so you'll get a note the week before and the morning of. Bring a case if you have one, or just come listen.

Warmly,
Orion Maxfield
Gender Harmony Institute
```

### T4. Announcement (sweep, `announce.md`; the Thursday after each meeting, 10:00 AM MT, BCC the invites tab, from orion@)

Subject: `Next Gender Harmony Institute Case Consultation: Thursday, {meeting_long}`.

```
Hello,

Thank you to everyone who joined this month's Case Consultation. Our next one is Thursday, {meeting_long}, at 12:00 PM Mountain.

These consultations are a space for collaborative discussion, shared learning and professional support. If you have a case you'd like feedback on, please bring it. If not, we'll open things up for general clinical questions, challenging situations and themes you're seeing in your work.

Join on Microsoft Teams: {teams_link}

{closing}

Warmly,
Orion Maxfield
Gender Harmony Institute
```

### T5. Week-before reminder (sweep, `week-before.md`; Thursday a week before, 10:00 AM MT)

Subject: `Next Thursday: Gender Harmony Institute Case Consultation, {meeting_long}`.

```
Hello,

Our monthly Case Consultation is next Thursday, {meeting_long}, at 12:00 PM Mountain.

These consultations are a space for collaborative discussion, shared learning and professional support. If you have a case you'd like feedback on, please bring it. If not, we'll open things up for general clinical questions, challenging situations and themes you're seeing in your work.

Join on Microsoft Teams: {teams_link}

We look forward to seeing you.

Warmly,
Orion Maxfield
Gender Harmony Institute
```

### T6. Day-of reminder (sweep, `hour-before.md`; 11:00 AM MT on the day)

Subject: `Today at noon: Gender Harmony Institute Case Consultation`.

```
Hello,

Our Case Consultation is today at 12:00 PM Mountain.

Join on Microsoft Teams: {teams_link}

Bring a case if you have one, or just come listen. See you soon.

Warmly,
Orion Maxfield
Gender Harmony Institute
```

**To approve all six:** `templates: fine`. The site templates are then committed as they stand (the NOT APPROVED line comes off), and the sweep ones are marked with `python3 ghi_sweep.py approve <name> --by Orion` for intake, consult-link-reply, announce, week-before and hour-before.
