# Site redesign, branch `claude/site-redesign-dec10` (Dec 10 2026)

Preview: https://claude-site-redesign-dec10.gender-harmony-institute.pages.dev (Cloudflare Pages builds it from the branch; main is untouched and still live). Built from `claude/intake-dec10`, so it also carries the SEO prep, llms.txt, check.py and the `/api/contact` intake function from that branch. Spec: `~/agents/state/ghi/growth/WEBSITE-BRIEF.md`, articles from `CONTENT-ENGINE.md` section A, limits from `DECISIONS.md`.

Nothing here ships until Orion says so. `python3 check.py` is green on every commit (23 pages, 16 function tests).

## Before / after

| | Live on main (before) | This branch (after) |
|---|---|---|
| Primary call to action | `mailto:` button on 12 of 13 pages; the form hidden on /contact | Every button is "Get started" and goes to /contact; plain mailto links stay for people who prefer email; check.py fails on any mailto button |
| Nav | 8 links + "Email us"; wraps to three lines on a phone; Contact and Resources only in the footer | Parents · Individuals · Detransition · Therapists · About · Resources + [Get started]; two lines on a 390 px phone; Advocates, FAQ, Donate, How it works, Contact, Privacy and the four articles in the footer |
| Homepage | Hero, band, 4 audiences, 3 steps ("Send us an email"), clarity/connection, what we are | Hero (same words) with Get started + How it works and the 988 line; trust strip of four facts that are true today; search-phrase H2; 4 audiences; 3 steps with the honest timing line; clarity/connection shortened to one paragraph + About link; what we are (with the plain email); "From the resources" (3 articles); therapist band |
| Trust signals | "a nonprofit organization" in the footer; EIN only on Donate | Trust strip (nonprofit referral service, nationwide telehealth, free intake and matching, independent licensed clinicians); EIN and PO Box in every footer. No founder names, no "founded 2024", no press link, no counts: those wait for Orion (list below) |
| How it works | A section on home, repeated as 3-step lists on Individuals and in the FAQ | One page, /how-it-works: three steps, what happens after the form, timing and cost Q&A (FAQ wording, FAQPage JSON-LD), privacy paragraph, what GHI is not. Linked from the hero, home, every audience page, contact and the footer. Individuals' duplicate list is now a paragraph + link |
| Therapists | Copy + one mailto ("email us your license type, state(s)...") | "Join the network": same copy, "What a referral looks like" (3 steps), the monthly case consultation, and a form posting to `/api/contact` with hidden `form_type=therapist` (name, email, practice, license type, states, who you work with, format, how you work, consult-list and network-note consent, honeypot). Notification subject `[GHI-THERAPIST] New therapist inquiry: <states> / <license>`; auto-reply from `functions/templates/therapist-reply.js` (NOT APPROVED). Both forms also send `source_page` so the Inquiries sheet can say which page converted |
| Resources | Five internal links and one outside link | Hub at /resources (`resources.html`, with the articles in `resources/`; Cloudflare Pages serves `/resources` from the file and `/resources/<slug>` from the folder): start-with-your-situation list, four articles with dates, outside resources unchanged |
| Articles | none | Eight, content-engine topics 1-8 (topics 5-8 added later on Dec 10: conversion therapy, detransition support, parent coaching vs therapy, cost when out of network; 1,008-1,155 words, same template, FAQPage on all four with FAQ answers word for word). Topics 1-4: 970-1,060 words each, H2s as the questions people type, byline "Gender Harmony Institute", Article + BreadcrumbList JSON-LD, FAQPage on the three that end in Q&A, "How GHI can help" box with Get started and 988, a "Where this comes from" list on every article. Every GHI statement maps to a GHI page; outside facts cite APA's public "How to choose a psychologist", APA Telepsychology Guideline 6, the three licensure compacts (named, never summarized) and 988lifeline.org. No statistics, no timelines, no medical or legal advice, no labels |
| Titles | "Gender Harmony Institute — room to slow down" etc. | The proposals in `docs/TITLE-PROPOSALS.md` are live on the branch (og:title and twitter:title match); the table keeps the old titles in a "Live on main" column so any row reverts in one line |
| Schema | Organization on every page, FAQPage on /faq (branch intake-dec10) | + WebSite on home, BreadcrumbList on every indexable page, Article on articles, FAQPage on /how-it-works and three articles; check.py enforces all of it |
| Links | Relative `parents.html` | Root clean URLs (`/parents`), which the canonicals and sitemap already used; check.py resolves them |
| sitemap / llms.txt / _headers | 12 URLs, no lastmod | 21 URLs with lastmod; llms.txt lists every page and article; canonical headers for every new path |
| Contact | Form (branch) | + "Are you a therapist? Use the join form" line; `source_page` hidden field; link to How it works |
| Thanks | "Back to home" | + "While you wait": FAQ and the parents page |
| Mobile (390 px) | No horizontal scroll (fine before too); nav links 30-32 px tall, "Email us" 39 px, footer links 25 px | No horizontal scroll on any of the 19 pages then on the branch at 390 px or 1280 px (Playwright; articles 5-8 use the same template and were not re-measured); nav links, buttons, footer links and list links all 44 px or taller; checkbox rows are 44 px labels |
| Contrast | Step numbers and focus rings in honey #B9863B: 2.98:1 on paper, 2.64:1 on the moss band (fails 3:1) | New `--honey-ink` #8F6424 for text and focus rings: 4.85:1 on paper, 4.29:1 on moss. Every other pair checked is 5:1 or better (hint text 6.3:1, footer fine print 6.3:1, pine links 7:1, buttons 7:1) |

Unchanged on purpose: the voice and every sentence of the audience pages (except "mention it in your email" became "mention it when you reach out"), palette and type, no images, no scripts beyond the form timestamp, Google Fonts as the only third-party request, the privacy promises, the Donate page, the single outside resource link.

## How the checks were run

- `python3 check.py` after every commit: titles, descriptions, canonicals, OG, JSON-LD validity and presence (Organization everywhere, WebSite on home, BreadcrumbList, Article, FAQPage fidelity word for word), sitemap and llms.txt coverage, title table, accessibility pass (lang, one h1, skip link, alt, labelled fields including wrapped `<label>`s, no empty links), no mailto buttons, clean-URL links resolve, both forms wired to `/api/contact`, and the 16 node tests for the function.
- Mobile: a Playwright script served the branch and main locally and loaded every page at 390x844 and 1280x900, measuring `scrollWidth` and the bounding box of every nav link, button, form control and list link. Screenshots (before and after, phone and desktop) are in the build session's scratch folder; ask the agent for them or re-run the script.
- Contrast: WCAG 2.x ratios computed for every text/background pair in styles.css.

## What Orion must decide before merge

Each is a one-word answer unless noted. Nothing in this list has been resolved on the branch.

1. **Titles.** Ship the title table as it now reads on the branch (DECISIONS.md Q5, "gender dysphoria" allowed in titles), or revert any row. Recommendation: ship.
2. **Therapist auto-reply wording.** `functions/templates/therapist-reply.js` is marked NOT APPROVED, as is the intake reply from the intake branch. Edit the text between the backticks or say "fine".
3. **"What a referral looks like" sentence.** The brief's version says "we email you with their first name". The branch says "we email you with what they are looking for, never more than they have agreed to share". Confirm which is current practice.
4. **Monthly case consultation on the public page.** The branch states "second Thursday of each month at 12:00 PM Mountain, by video" on /therapists and in the auto-reply (from PLAN.md and the content engine). Confirm it is right to publish; it was not on any live page before.
5. **Trust strip extras.** "Founded 2024", the Deseret News op-ed link and a Press page (DECISIONS.md Q3) are not on the branch. Say yes to any and they go in the strip, the About page and a /press page; founder names likewise.
6. **Phone / address line (DECISIONS.md Q7).** The footer shows the email and PO Box only. Add the phone once one is chosen.
7. **Parents page guide.** "We're building a written guide ... mention it when you reach out" is still a promise with no object. Ship the guide or cut the sentence.
8. **Outside resources.** The single outside link (Biological Integrity / American College of Pediatricians) is unchanged. The brief's options: several links across the range the About page describes, or none.
9. **Three extra FAQ questions** ("Do you take insurance?", "Are you religious?", "How do you choose therapists?") are not added; they need your wording, especially the last one.
10. **501(c)(3).** Donate still says "may be tax-deductible". Confirm status before anything stronger goes on the site.
11. **Licensure compacts in article 3.** The article names PSYPACT, the Counseling Compact and the Social Work Licensure Compact with links and says it does not summarize their rules. If you would rather not name them at all, say so and the paragraph becomes "some professions have interstate agreements; ask the therapist".
12. **Analytics and conversion counting.** Not on the branch: Cloudflare Web Analytics (cookieless) and any Google Ads tag on /thanks need your yes and a privacy-page update (brief section 6).
13. **Fonts.** Google Fonts is still the one third-party request; self-hosting (brief 7.10) is a small follow-up if wanted.
14. **Articles 5-8, three small questions.** (a) Article 7 does not say whether parent coaching costs anything, because no page does; say "coaching is free" (or what is true) and the article and the FAQ can carry it. (b) Article 6 says plainly that GHI is not a detransition support group and names no peer resources; if you want any listed, name them (same editorial call as item 8). (c) Article 5 says "we talk with every clinician before they join the network, about how they practice"; that is the therapists page's "we set up a conversation", nothing more. If the FAQ gets a "How do you choose therapists?" answer (item 9), the sentence should match it. Also: the homepage "From the resources" block still shows articles 1, 2 and 4; the brief says "3 latest"; swap or leave.
15. **Merge.** Main is live. When 1-4 are answered, the branch merges as is; the intake function still needs the one-time Resend setup in `docs/INTAKE-SETUP.md` (without it both forms fall back to FormSubmit, as before).

## Rollback

`git revert` of any single commit on the branch is clean; the commits are in build order (homepage and CTA; /how-it-works; /therapists and the function; /resources and articles 1-4; schema and titles; mobile and notes; then one commit per article for 5, 6, 7 and 8, each self-contained: the page, its hub entry, footer links, sitemap, _headers, llms.txt and title row). Reverting the titles alone is the "Live on main" column of `docs/TITLE-PROPOSALS.md`.
