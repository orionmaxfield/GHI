# Accessibility and performance audit, Dec 10 2026

Branch `claude/site-redesign-dec10`, preview https://claude-site-redesign-dec10.gender-harmony-institute.pages.dev, before = commit `22cbe5d` (the branch as it stood after article 12), after = `3f34547` (eight audit commits, listed below). Main is untouched. `python3 check.py` is green after every commit (27 pages, 17 function tests).

## Totals

| | Before | After |
|---|---|---|
| WCAG AA findings, 27 pages x 2 widths | 60 instances, 4 distinct (focus-ring contrast on the footer 27x2 and the deep band 1x2; form-field border contrast 2x2) | 0 |
| Bytes downloaded, cold load, 390 px, all 27 pages | 2,455.7 KB (90.9-92.5 KB per page; 83 KB of each is the two Google font files) | 2,458.4 KB (+0.1%: the stylesheet carries three new rules and comments; the font CSS is 0.1 KB smaller) |
| Within-site navigation (warm), all 27 pages, Fast-3G + 4x CPU | 136 requests, 235.7 KB, median LCP 360 ms, one render-blocking 304 for styles.css on every page | 136 requests, 223.5 KB, median LCP 196 ms, styles.css from the browser cache (0 bytes, no round trip) |
| LCP cold, 390 px, unthrottled (median of 27) | 216 ms | 208 ms (second pass, three loads per page: median 204, range 180-228; the single-pass run that read 324 was edge warm-up minutes after the deploy) |
| LCP cold, 1280 px | 216 ms | 208 ms |
| LCP cold, 390 px, Fast 3G + 4x CPU | 480 ms | 472 ms |
| Render-blocking requests per page | 2 (styles.css, Google Fonts CSS) | 2 (same; the Google CSS is 5.4 KB instead of 8.1 KB uncompressed) |
| `GET /api/contact` | 404, 8,367 B of HTML (the 404 page), median 55 ms | 405, 61 B text, `Allow: POST`, median 49 ms |
| `HEAD /api/contact` | 404, median 54 ms | 405, median 43 ms |
| Cache-Control | `public, max-age=0, must-revalidate` on everything | HTML unchanged; `/styles.css?v=a90456d8` `max-age=31536000, immutable`; `/og-image.png` `max-age=86400` |
| Horizontal scroll at 320 / 390 / 1280 px | none on any page | none |
| Full-page screenshots identical to before (54) | | 50; the four that differ are the two forms at both widths (darker field border) |

**Three biggest wins.** (1) Every keyboard user's focus ring is now visible on the dark footer on all 27 pages and on the home deep band: 2.5:1 and 2.0:1 before, 10.2:1 and 9.8:1 now. (2) Within-site navigation stopped paying a render-blocking round trip to re-validate the stylesheet: median warm LCP on a throttled phone 360 to 196 ms, and the file is cached for a year behind a content hash that check.py enforces. (3) `/api/contact` answers GET and HEAD honestly (405, `Allow: POST`, 61 bytes) instead of serving the 8.4 KB 404 page to browsers, link checkers and uptime probes.

## How it was measured

No axe-core copy exists under `~/agents`, so the pass is a Playwright script, `docs/audit-dec10.mjs` (run: `node docs/audit-dec10.mjs <label> <baseUrl>`; it imports Playwright from `~/agents/projects/strive/node_modules/playwright`). On every page at 390x844 and 1280x900 it checks what axe checks for WCAG 2.2 AA plus a few things axe leaves to humans: `html lang`, title, viewport zoomable, exactly one h1, heading order (no skipped levels), landmarks (one main, header, footer, every nav labelled when there is more than one, regions labelled), skip link first in tab order and working by keyboard (Tab, Enter, next Tab lands in main), `img alt`, inline SVG named or hidden, link names (none empty, none generic, same text never pointing two places, `target=_blank` announced), label association for every field, fieldset legends, button names, duplicate ids, positive tabindex, details/summary, text contrast for every element with text against the background actually behind it (4.5:1, or 3:1 at 24 px or 18.66 px bold), focus-visible outline present and 3:1 against what surrounds it, form-control boundary 3:1, target size 24 px (inline text links exempt), horizontal overflow, and `prefers-reduced-motion`. Performance: every response's transferred bytes and cache headers, `renderBlockingStatus`, FCP and LCP (PerformanceObserver), TTFB, DOMContentLoaded, load; cold at both widths, cold with Fast-3G and 4x CPU throttling, and warm (one browser context visiting the 27 pages in order, throttled). Visual regression: full-page screenshots of all 27 pages at both widths from the local files before and after, compared pixel by pixel.

## Fixed on the branch (one commit each, no design decision needed)

| Commit | Fix | WCAG / effect |
|---|---|---|
| `7389358` | `footer :focus-visible, section.deep :focus-visible { outline-color: var(--paper) }` | 1.4.11 non-text contrast: honey-ink ring was 2.50:1 on the ink footer (27 pages) and 2.02:1 on the pine-deep band (home); paper is 10.2:1 and 9.8:1 |
| `bef38cb` | Form fields border `--dusk` #74919F instead of `--rule` #C9D4C7 | 1.4.11: 1.53:1 against the white field before, 3.34:1 now. The only visible change of the audit (contact and therapists forms) |
| `13993e9` | Breadcrumb `<p>` wrapped in `<nav aria-label="Breadcrumb">` on the 15 pages that have one; check.py requires it | 1.3.1 / 2.4.1: a landmark screen-reader users can jump to; no visual change |
| `3324db7` | FAQ questions are `<h2>` inside their `<summary>`, styled `font: inherit; display: inline` | 1.3.1 / 2.4.6: the FAQ had one heading; now h1 + 8 h2. Pixel-identical; the FAQPage JSON-LD word-for-word test still passes |
| `ecc859f` | `onRequestGet` / `onRequestHead` return 405 with `Allow: POST`, `Cache-Control: no-store`, a one-line text body; test added | Was a 404 HTML page (8,367 B) |
| `897eae2` | `/styles.css?v=<sha256[:8]>` on all 27 pages; `_headers`: `Cache-Control: public, max-age=31536000, immutable`; check.py fails if the hash is stale and `python3 check.py --bump-css` rewrites it | Removes one render-blocking request from every warm navigation (was a 304 each time) |
| `cef5077` | `/og-image.png` `Cache-Control: public, max-age=86400` | Crawler-only asset; was `max-age=0` |
| `3f34547` | Google Fonts URL asks for Karla 400/600/700 and Newsreader 400/500 only | `document.fonts` on all 27 pages: Newsreader 600 and italic 400 were never rendered. Google serves the same two variable files either way; the blocking CSS response shrinks 8.1 to 5.4 KB (uncompressed) |

Workflow note: after any edit to `styles.css`, run `python3 check.py --bump-css` (it rewrites the `?v=` on every page, then checks). The article generator `~/agents/state/ghi/growth/build_article.py` copies an existing article, so it inherits the current link; check.py catches a stale one. The function's generic problem page (400/429/502) links `/styles.css` without a version and so can see a stale stylesheet for up to a year after a CSS change in a browser that has seen a problem page before; harmless unless class names change.

## Per page

Bytes are everything the browser transferred (headers included) on a cold load at 390 px. LCP in ms; on this site LCP equals FCP (the heading) on every page. Warm = the page visited after the previous one in the same browser, Fast-3G + 4x CPU. Findings are counted at both widths. Cold LCP is a single load per page per run and moves 50-100 ms between runs on the same build; the before run and the after run were an hour apart and the after run started minutes after the deploy (see the second-pass line in Totals).

| Page | Bytes cold (390) before → after | LCP cold 390 ms | LCP cold 1280 ms | LCP throttled 390 ms | Warm nav: requests / bytes / LCP ms | WCAG findings (390+1280) |
|---|---|---|---|---|---|---|
| / | 90.9 → 91.1 KB | 308 → 456 | 224 → 232 | 480 → 464 | 5 / 90.9 KB / 476 → 5 / 91.1 KB / 468 | 4 → 0 |
| /about | 89.8 → 89.9 KB | 212 → 328 | 216 → 264 | 468 → 460 | 5 / 4.5 KB / 340 → 5 / 4.0 KB / 200 | 2 → 0 |
| /advocates | 89.6 → 89.7 KB | 212 → 288 | 240 → 192 | 472 → 464 | 5 / 4.2 KB / 356 → 5 / 3.7 KB / 180 | 2 → 0 |
| /contact | 90.0 → 90.1 KB | 216 → 312 | 216 → 192 | 480 → 460 | 5 / 4.6 KB / 360 → 5 / 4.1 KB / 184 | 4 → 0 |
| /detransition | 89.5 → 89.6 KB | 220 → 352 | 208 → 204 | 464 → 456 | 5 / 4.1 KB / 348 → 5 / 3.6 KB / 180 | 2 → 0 |
| /donate | 89.3 → 89.4 KB | 228 → 340 | 212 → 208 | 468 → 464 | 5 / 4.0 KB / 352 → 5 / 3.5 KB / 184 | 2 → 0 |
| /faq | 90.4 → 90.5 KB | 216 → 300 | 216 → 196 | 460 → 464 | 5 / 5.0 KB / 360 → 5 / 4.5 KB / 192 | 2 → 0 |
| /how-it-works | 90.7 → 90.8 KB | 220 → 312 | 212 → 212 | 488 → 476 | 5 / 5.3 KB / 352 → 5 / 4.8 KB / 208 | 2 → 0 |
| /individuals | 89.5 → 89.6 KB | 204 → 320 | 224 → 196 | 468 → 464 | 5 / 4.1 KB / 356 → 5 / 3.6 KB / 180 | 2 → 0 |
| /parents | 90.2 → 90.3 KB | 212 → 212 | 228 → 216 | 500 → 460 | 5 / 4.8 KB / 360 → 5 / 4.3 KB / 204 | 2 → 0 |
| /privacy | 90.2 → 90.3 KB | 212 → 348 | 244 → 208 | 484 → 464 | 5 / 4.8 KB / 348 → 5 / 4.3 KB / 184 | 2 → 0 |
| /resources | 90.8 → 90.9 KB | 220 → 316 | 216 → 216 | 460 → 476 | 5 / 5.4 KB / 356 → 5 / 5.0 KB / 200 | 2 → 0 |
| /thanks | 89.1 → 89.1 KB | 196 → 256 | 184 → 236 | 428 → 436 | 5 / 3.7 KB / 356 → 5 / 3.2 KB / 184 | 2 → 0 |
| /therapists | 91.3 → 91.4 KB | 204 → 328 | 200 → 192 | 480 → 484 | 5 / 5.9 KB / 356 → 5 / 5.5 KB / 200 | 4 → 0 |
| /404.html | 89.3 → 89.3 KB | 248 → 308 | 220 → 208 | 588 → 588 | 6 / 3.8 KB / 516 → 6 / 3.3 KB / 356 | 2 → 0 |
| /resources/detransition-support-finding-a-therapist | 92.2 → 92.3 KB | 236 → 324 | 224 → 200 | 492 → 496 | 5 / 6.8 KB / 364 → 5 / 6.4 KB / 188 | 2 → 0 |
| /resources/find-a-therapist-who-respects-your-faith-and-your-child | 92.3 → 92.4 KB | 220 → 320 | 216 → 216 | 476 → 488 | 5 / 6.9 KB / 368 → 5 / 6.4 KB / 192 | 2 → 0 |
| /resources/how-to-keep-talking-clarity-then-connection | 92.5 → 92.6 KB | 224 → 328 | 204 → 200 | 476 → 492 | 5 / 7.1 KB / 356 → 5 / 6.6 KB / 192 | 2 → 0 |
| /resources/is-this-conversion-therapy | 92.3 → 92.4 KB | 208 → 576 | 216 → 204 | 484 → 476 | 5 / 6.9 KB / 360 → 5 / 6.5 KB / 236 | 2 → 0 |
| /resources/monthly-case-consultation-for-clinicians | 91.4 → 91.5 KB | 224 → 304 | 216 → 256 | 480 → 492 | 5 / 6.0 KB / 368 → 5 / 5.6 KB / 188 | 2 → 0 |
| /resources/parent-coaching-vs-therapy | 91.9 → 92.1 KB | 224 → 352 | 236 → 224 | 484 → 468 | 5 / 6.6 KB / 352 → 5 / 6.1 KB / 204 | 2 → 0 |
| /resources/staying-close-to-someone-transitioning-different-values | 92.0 → 92.2 KB | 204 → 360 | 212 → 220 | 492 → 476 | 5 / 6.7 KB / 360 → 5 / 6.2 KB / 204 | 2 → 0 |
| /resources/teen-questioning-gender-what-to-do-this-week | 92.1 → 92.1 KB | 192 → 304 | 204 → 184 | 476 → 476 | 5 / 6.7 KB / 364 → 5 / 6.2 KB / 196 | 2 → 0 |
| /resources/what-a-ghi-referral-looks-like | 92.2 → 92.3 KB | 228 → 320 | 232 → 184 | 472 → 488 | 5 / 6.8 KB / 368 → 5 / 6.3 KB / 196 | 2 → 0 |
| /resources/what-therapy-costs-out-of-network | 92.0 → 92.1 KB | 204 → 328 | 220 → 232 | 476 → 472 | 5 / 6.6 KB / 364 → 5 / 6.1 KB / 228 | 2 → 0 |
| /resources/why-your-therapist-must-be-licensed-in-your-state | 92.2 → 92.3 KB | 220 → 324 | 196 → 232 | 492 → 476 | 5 / 6.9 KB / 368 → 5 / 6.4 KB / 192 | 2 → 0 |
| /resources/will-you-take-my-side-middle-ground-therapy | 92.1 → 92.1 KB | 204 → 368 | 232 → 196 | 480 → 468 | 5 / 6.7 KB / 356 → 5 / 6.2 KB / 208 | 2 → 0 |
| **All 27** | **2455.7 → 2458.4 KB** | median 216 → 324 | median 216 → 208 | median 480 → 472 | 136 / 235.7 KB / median 360 → 136 / 223.5 KB / median 196 | **60 → 0** |

## What a page downloads (home, cold, 390 px)

Before: HTML 5.1 KB (br), styles.css 3.5 KB (br, `max-age=0, must-revalidate`), Google Fonts CSS 1.2 KB (gzip, blocking), Karla variable woff2 24.2 KB, Newsreader variable woff2 56.9 KB. Total 90.9 KB, two render-blocking requests (styles.css, Google CSS), two third-party origins (fonts.googleapis.com, fonts.gstatic.com; both preconnected).

After: identical except styles.css 3.7 KB with `immutable`, Google CSS 1.1 KB. 91.1 KB.

Warm /about: before = fonts CSS and both font files from cache, HTML 4.0 KB, styles.css **304** (0.5 KB, render-blocking round trip); after = styles.css from cache too; only the HTML is fetched.

No `<img>` exists on any page. The only scripts are two inline one-liners (form render timestamp) at the end of `<main>` on /contact and /therapists; JSON-LD blocks are not executed. Nothing to defer.

## Passes worth recording

Every text colour pair on every page passes (lowest: hint text on the moss band 5.55:1; honey-ink step numbers 4.85:1 on paper; donate fine print 5.02:1). Heading order has no skipped level on any page. Every nav is labelled (Main, Breadcrumb, Footer, Articles) and the trust strip is a labelled region. No empty, generic or ambiguous link text; no duplicate ids; no positive tabindex. Every visible field has a label (wrapped or `for`), checkbox and radio rows are 44 px labels, every fieldset has a legend. The honeypot is `aria-hidden` with `tabindex=-1`. Skip link is first in tab order, appears on focus (46 px tall at the top left), Enter moves to `#main` and the next Tab lands on the first link in main. `prefers-reduced-motion` turns off smooth scrolling and all animation. No horizontal scroll at 320, 390 or 1280 px. Viewport meta allows zoom. Form validation is the browser's own (`required`, `type=email`), which screen readers announce; server-side rejections return a readable HTML page with its own h1, the reason, a mailto and a "Back to the form" button.

## Items that need Orion (they change look, copy or where things are hosted)

1. **Self-host the fonts** (REDESIGN-NOTES item 13). 83 of the 91 KB a cold visitor downloads are Google's two variable font files, and the Google CSS is one of the two render-blocking requests, on a third-party origin. Self-hosting latin subsets of the five weights with two `<link rel="preload">` would cut page weight roughly in half, remove both third-party origins and the DNS/TLS/round trip they cost on a cold load, and let the fonts be cached for a year with the same `?v=` discipline. Nothing visible changes. Alternative with a visible cost: load the Google CSS asynchronously (`media="print" onload`) so first paint does not wait for it; visitors would see system fonts for a moment longer on cold loads.
2. **Breadcrumb link height.** "Home" and "Resources" in the breadcrumb are 38x17 and 68x17 px. They are inline text, which WCAG 2.5.8 exempts, so this is not a failure; every other link and control on the site is 44 px or taller. A 44 px version (`padding: 0.6rem 0; display: inline-block`) adds about 12 px to the breadcrumb row.
3. **Inline form errors.** Both forms rely on the browser's validation bubbles, which are accessible but disappear on blur. An inline error pattern (a `role="alert"` region and per-field messages) needs wording for each message.
4. **The function's problem page** (400/429/502) has no header, nav, footer or skip link, only the hero block with the reason and a back button. Adding the site chrome means deciding what a failed submission page should say.
5. **Decorative braid.** The third strand of the home-page braid is `--dusk` at 0.85 opacity, about 2.6:1 on paper. It is a labelled decorative image, not information, so it passes; a darker strand is a palette choice.
6. **og-image.png** is 47 KB and already well compressed (adaptive-filtered PNG, 46.4 KB of image data; `sips` re-encode saves nothing). A JPEG at quality 82 would be 40 KB and lossy, and the URL appears in 27 pages' meta tags and JSON-LD. Recommendation: leave it.
7. **HTML caching.** Pages are `max-age=0, must-revalidate` with ETags, which is right for a site that changes by deploy. `stale-while-revalidate=60` would let repeat visitors paint from cache while the browser checks; it is a freshness trade-off, so it is listed rather than done.

## Files

`docs/audit-dec10.mjs` is the audit script. Raw before/after JSON (every response, every finding, every contrast pair) and the 162 screenshots are in the build session's scratch folder (`/private/tmp/claude-501/-Users-orionmaxfield/682a9fa3-626d-42cb-ae2c-a19e70b589ee/scratchpad/audit/`); re-running the script regenerates the numbers.
