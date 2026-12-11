#!/usr/bin/env python3
"""Checks every *.html page in this folder: exactly one <title>, one meta description,
one canonical (404.html is the exception: it must be noindex and have no canonical), Organization JSON-LD,
WebSite JSON-LD on the home page, BreadcrumbList on every other indexable page, Article JSON-LD on articles,
og:title/og:description/og:url present, every JSON-LD block parses, and every canonical
is listed in sitemap.xml (except noindex pages).
Also: faq.html carries a FAQPage JSON-LD whose questions and answers match the page text
word for word; llms.txt exists and names every sitemap URL plus the contact email;
docs/TITLE-PROPOSALS.md lists every page's live title exactly (the Current column is what the
branch serves) and keeps each proposed title under 60 characters; and a small accessibility pass: html lang, one h1, a skip link to
<main id="main">, breadcrumbs inside <nav aria-label="Breadcrumb">, every <img> has alt, every inline <svg>
is aria-hidden or labelled, every link has text, every visible form field has a <label for>.
Intake: the contact form posts to /api/contact (or, after a rollback, to FormSubmit), carries the
_honey and _ts bot fields, and the Pages Function + its reply template exist; the therapists.html
"Join the network" form posts to the same function with hidden form_type=therapist and all the
fields contact.js reads; if node is on PATH the function's node:test suite must pass too.
Every button (.btn, .nav-cta) points at a page, never at mailto:. Every page links the stylesheet as
/styles.css?v=<first 8 hex of its sha256> (it is cached for a year by _headers); `--bump-css` rewrites that.
Run: python3 check.py  (exit 1 on problems)."""
import glob, hashlib, html, json, os, re, shutil, subprocess, sys
os.chdir(os.path.dirname(os.path.abspath(__file__)))
# styles.css is cached for a year (_headers), so every page must link it as /styles.css?v=<first 8 hex of its sha256>.
CSS_V = hashlib.sha256(open("styles.css", "rb").read()).hexdigest()[:8]
if "--bump-css" in sys.argv:  # after editing styles.css: rewrite the version on every page, then check as usual
    for _p in glob.glob("*.html") + glob.glob("resources/*.html"):
        _h = open(_p, encoding="utf-8").read()
        _h2 = re.sub(r'href="/styles\.css(?:\?v=[0-9a-f]+)?"', f'href="/styles.css?v={CSS_V}"', _h)
        if _h2 != _h: open(_p, "w", encoding="utf-8").write(_h2); print(f"bumped {_p}")
sitemap = open("sitemap.xml", encoding="utf-8").read()
problems = 0
def fail(page, msg):
    global problems; problems += 1; print(f"FAIL {page}: {msg}")
def text_of(fragment):  # visible text of an HTML fragment
    return html.unescape(re.sub(r"<[^>]+>", "", fragment)).strip()
def attr(tag, name):
    m = re.search(rf'\s{name}="([^"]*)"', tag); return m.group(1) if m else None

live_titles = {}
PAGES = sorted(glob.glob("*.html") + glob.glob("resources/*.html"))
def resolves(url, page):  # a local href: a file, a clean URL (file + .html), or a directory index
    path = url.lstrip("/") if url.startswith("/") else os.path.normpath(os.path.join(os.path.dirname(page), url))
    if path in ("", "."): path = "index.html"
    return any(os.path.isfile(c) for c in (path, path + ".html", os.path.join(path, "index.html")))
for page in PAGES:
    h = open(page, encoding="utf-8").read()
    head = h.split("</head>", 1)[0]
    titles = re.findall(r"<title>(.*?)</title>", head, re.S)
    descs = re.findall(r'<meta name="description" content="([^"]*)"', head)
    canons = re.findall(r'<link rel="canonical" href="([^"]+)"', head)
    noindex = bool(re.search(r'<meta name="robots" content="[^"]*noindex', head))
    if len(titles) != 1 or not titles[0].strip(): fail(page, f"{len(titles)} <title> tags")
    else: live_titles[page] = titles[0].strip()
    if len(descs) != 1 or not descs[0].strip(): fail(page, f"{len(descs)} meta descriptions")
    if page == "404.html":
        if not noindex: fail(page, "404 page must be noindex")
        if canons: fail(page, "404 page should not carry a canonical")
    else:
        if len(canons) != 1: fail(page, f"{len(canons)} canonical links")
        elif not noindex and f"<loc>{canons[0]}</loc>" not in sitemap: fail(page, f"canonical {canons[0]} not in sitemap.xml")
    for prop in ("og:title", "og:description", "og:url", "og:type"):
        if len(re.findall(rf'<meta property="{prop}" content="[^"]+"', head)) != 1: fail(page, f"{prop} missing or duplicated")
    if not re.search(r'<meta name="twitter:card" content="[^"]+"', head): fail(page, "twitter:card missing")
    blocks = re.findall(r'<script type="application/ld\+json">(.*?)</script>', h, re.S)
    if not blocks: fail(page, "no JSON-LD block")
    if page == "index.html" and not any('"WebSite"' in x for x in blocks): fail(page, "home page without WebSite JSON-LD")
    if page != "index.html" and not noindex and not any('"BreadcrumbList"' in x for x in blocks): fail(page, "indexable page without BreadcrumbList JSON-LD")
    for b in blocks:
        try: json.loads(b)
        except ValueError as e: fail(page, f"invalid JSON-LD: {e}")
    for url in re.findall(r'(?:href|src)="([^"#?]+)"', h):
        if re.match(r"^(https?:|mailto:|tel:|data:|//)", url) or not url: continue
        if not resolves(url, page): fail(page, f"broken local link {url}")
    # the primary call to action is the contact form, never a mailto button (plain mailto links are fine)
    for tag in re.findall(r'<a class="(?:btn|nav-cta)[^"]*"[^>]*>', h):
        if (attr(tag, "href") or "").startswith("mailto:"): fail(page, f"button points at mailto: {tag[:70]}")
    if page != "index.html" and "index.html" in h: fail(page, "links to index.html (use /)")
    if page.startswith("resources/"):
        lds = [json.loads(b) for b in blocks]
        if not any(d.get("@type") == "Article" and d.get("datePublished") and d.get("headline") for d in lds): fail(page, "article without Article JSON-LD")
        if 'class="help-box"' not in h: fail(page, "article without the 'How GHI can help' box")
        if 'href="tel:988"' not in h: fail(page, "article without the 988 line")
        slug = page[len("resources/"):-len(".html")]
        hub = open("resources.html", encoding="utf-8").read()
        if f'href="/resources/{slug}"' not in hub: fail("resources.html", f"hub does not link /resources/{slug}")
        for other in PAGES:
            if other != page and f'href="/resources/{slug}"' in open(other, encoding="utf-8").read(): break
        else: fail(page, "no other page links to this article")

    # --- accessibility ---
    if not re.search(r'<html[^>]*\slang="[a-zA-Z-]+"', h): fail(page, "<html> has no lang")
    if h.count("<h1") != 1: fail(page, f"{h.count('<h1')} <h1> tags (want exactly 1)")
    if h.count(f'<link rel="stylesheet" href="/styles.css?v={CSS_V}">') != 1:
        fail(page, f"stylesheet link must be /styles.css?v={CSS_V} (styles.css changed? run: python3 check.py --bump-css)")
    if not re.search(r'<a class="skip-link" href="#main">[^<]+</a>', h): fail(page, "skip link missing")
    if h.count('class="breadcrumb"') != h.count('<nav aria-label="Breadcrumb"><p class="breadcrumb">'): fail(page, 'breadcrumb must be wrapped in <nav aria-label="Breadcrumb">')
    if '<main id="main">' not in h: fail(page, '<main id="main"> missing (skip-link target)')
    for tag in re.findall(r"<img\b[^>]*>", h):
        if attr(tag, "alt") is None: fail(page, f"<img> without alt: {tag[:60]}")
    for tag in re.findall(r"<svg\b[^>]*>", h):
        if attr(tag, "aria-hidden") != "true" and not (attr(tag, "role") == "img" and attr(tag, "aria-label")):
            fail(page, f"<svg> is neither aria-hidden nor role=img with aria-label: {tag[:60]}")
    for tag, inner in re.findall(r"(<a\b[^>]*>)(.*?)</a>", h, re.S):
        if not text_of(inner) and not attr(tag, "aria-label"): fail(page, f"link without text: {tag[:60]}")
    label_for = set(re.findall(r'<label for="([^"]+)"', h))
    wrapped = "".join(re.findall(r"<label\b[^>]*>(.*?)</label>", h, re.S))  # inputs nested inside a <label>
    for tag in re.findall(r"<(?:input|select|textarea)\b[^>]*>", h):
        if attr(tag, "type") == "hidden" or attr(tag, "aria-hidden") == "true": continue
        fid = attr(tag, "id")
        if not ((fid and fid in label_for) or tag in wrapped or attr(tag, "aria-label") or attr(tag, "aria-labelledby")):
            fail(page, f"form field without label: {tag[:60]}")

# --- FAQPage JSON-LD mirrors the visible Q&A word for word, on every page that carries one ---
QA_RE = re.compile(r"<details(?: open)?>\s*<summary>(.*?)</summary>\s*<p>(.*?)</p>\s*</details>"
                   r'|<div class="qa">\s*<h[23]>(.*?)</h[23]>\s*<p>(.*?)</p>\s*</div>', re.S)
faq_pages = 0; pairs = []
for page in PAGES:
    h = open(page, encoding="utf-8").read()
    faq_blocks = [json.loads(b) for b in re.findall(r'<script type="application/ld\+json">(.*?)</script>', h, re.S)
                  if '"FAQPage"' in b]
    page_pairs = [(text_of(m.group(1) or m.group(3)), text_of(m.group(2) or m.group(4))) for m in QA_RE.finditer(h)]
    if page == "faq.html":
        pairs = page_pairs
        if len(faq_blocks) != 1: fail(page, f"{len(faq_blocks)} FAQPage JSON-LD blocks (want 1)")
        if not page_pairs: fail(page, "no <details><summary>/<p> pairs found on page")
    if not faq_blocks: continue
    if len(faq_blocks) > 1: fail(page, f"{len(faq_blocks)} FAQPage JSON-LD blocks (want at most 1)")
    faq_pages += 1
    ld_pairs = [(q.get("name"), q.get("acceptedAnswer", {}).get("text")) for q in faq_blocks[0].get("mainEntity", [])]
    if ld_pairs != page_pairs:
        fail(page, f"FAQPage JSON-LD does not match page text ({len(ld_pairs)} vs {len(page_pairs)} Q/A)")
        for i, (a, b) in enumerate(zip(ld_pairs, page_pairs)):
            if a != b: print(f"   mismatch at Q{i+1}: {a[0]!r} / {b[0]!r}")

# --- llms.txt ---
if not os.path.isfile("llms.txt"): fail("llms.txt", "missing")
else:
    llms = open("llms.txt", encoding="utf-8").read()
    for loc in re.findall(r"<loc>([^<]+)</loc>", sitemap):
        if loc not in llms: fail("llms.txt", f"sitemap URL not listed: {loc}")
    if "info@genderharmony.institute" not in llms: fail("llms.txt", "contact email missing")

# --- docs/TITLE-PROPOSALS.md ---
tp = "docs/TITLE-PROPOSALS.md"
if not os.path.isfile(tp): fail(tp, "missing")
else:
    rows = {}
    for line in open(tp, encoding="utf-8"):
        cells = [c.strip() for c in line.strip().strip("|").split("|")]
        if len(cells) >= 3 and cells[0].endswith(".html"): rows[cells[0]] = (cells[1], cells[2])  # root pages and resources/<slug>.html
    for page, title in live_titles.items():
        if page not in rows: fail(tp, f"no row for {page}")
        else:
            cur, prop = rows[page]
            if cur != title: fail(tp, f"{page}: Current column {cur!r} != live title {title!r}")
            if not prop: fail(tp, f"{page}: empty proposal")
            elif len(prop) >= 60: fail(tp, f"{page}: proposed title is {len(prop)} chars (want under 60)")
    for page in rows:
        if page not in live_titles: fail(tp, f"row for {page}, which does not exist")

# --- intake pipeline: contact form + Pages Function ---
contact = open("contact.html", encoding="utf-8").read()
form = re.search(r'<form class="contact-form"[^>]*>(.*?)</form>', contact, re.S)
if not form: fail("contact.html", "contact form not found")
else:
    action = attr(form.group(0).split(">", 1)[0] + ">", "action")
    if action not in ("/api/contact", "https://formsubmit.co/info@genderharmony.institute"):
        fail("contact.html", f"unexpected form action {action!r}")
    for field in ("name", "email", "support_for", "state", "message", "_honey"):
        if not re.search(rf'<(?:input|select|textarea)\b[^>]*\sname="{field}"', form.group(1)):
            fail("contact.html", f"form field {field} missing (functions/api/contact.js expects it)")
    if action == "/api/contact":
        if not re.search(r'<input type="hidden" name="_ts" id="form-ts"', form.group(1)): fail("contact.html", "_ts field missing")
        if "getElementById('form-ts')" not in contact: fail("contact.html", "script that stamps _ts missing")
        for f in ("functions/api/contact.js", "functions/templates/intake-reply.js", "functions/api/contact.test.mjs", "docs/INTAKE-SETUP.md"):
            if not os.path.isfile(f): fail(f, "missing")
therapists = open("therapists.html", encoding="utf-8").read()
tform = re.search(r'<form class="contact-form"[^>]*>(.*?)</form>', therapists, re.S)
if not tform: fail("therapists.html", "join-the-network form not found")
else:
    if attr(tform.group(0).split(">", 1)[0] + ">", "action") != "/api/contact": fail("therapists.html", "form must post to /api/contact")
    if not re.search(r'<input type="hidden" name="form_type" value="therapist">', tform.group(1)): fail("therapists.html", "hidden form_type=therapist missing")
    for field in ("name", "email", "license_type", "states", "works_with", "format", "about", "consult_list", "network_note", "_honey", "_ts"):
        if not re.search(rf'<(?:input|select|textarea)\b[^>]*\sname="{field}"', tform.group(1)):
            fail("therapists.html", f"form field {field} missing (functions/api/contact.js expects it)")
    if "getElementById('form-ts')" not in therapists: fail("therapists.html", "script that stamps _ts missing")
    if not os.path.isfile("functions/templates/therapist-reply.js"): fail("functions/templates/therapist-reply.js", "missing")
node_tests = "skipped (node not on PATH)"
if shutil.which("node") and os.path.isfile("functions/api/contact.test.mjs"):
    r = subprocess.run(["node", "--test", "functions/"], capture_output=True, text=True)
    m = re.search(r"^ℹ pass (\d+)$", r.stdout, re.M); fails = re.search(r"^ℹ fail (\d+)$", r.stdout, re.M)
    if r.returncode != 0 or not fails or fails.group(1) != "0":
        fail("functions/", "node --test failed:\n" + r.stdout[-1500:] + r.stderr[-1500:])
    node_tests = f"{m.group(1) if m else '?'} passed"

print(f"{len(PAGES)} pages checked, {len(pairs)} FAQ Q/A pairs verified, {faq_pages} FAQPage pages, "
      f"{len(live_titles)} title proposals checked, intake tests {node_tests}, {problems} problem(s)")
sys.exit(1 if problems else 0)
