#!/usr/bin/env python3
"""Checks every *.html page in this folder: exactly one <title>, one meta description,
one canonical (404.html is the exception: it must be noindex and have no canonical),
og:title/og:description/og:url present, every JSON-LD block parses, and every canonical
is listed in sitemap.xml (except noindex pages).
Also: faq.html carries a FAQPage JSON-LD whose questions and answers match the page text
word for word; llms.txt exists and names every sitemap URL plus the contact email;
docs/TITLE-PROPOSALS.md lists every page's live title exactly and keeps each proposed title
under 60 characters; and a small accessibility pass: html lang, one h1, a skip link to
<main id="main">, every <img> has alt, every inline <svg> is aria-hidden or labelled, every
link has text, every visible form field has a <label for>.
Run: python3 check.py  (exit 1 on problems)."""
import glob, html, json, os, re, sys
os.chdir(os.path.dirname(os.path.abspath(__file__)))
sitemap = open("sitemap.xml", encoding="utf-8").read()
problems = 0
def fail(page, msg):
    global problems; problems += 1; print(f"FAIL {page}: {msg}")
def text_of(fragment):  # visible text of an HTML fragment
    return html.unescape(re.sub(r"<[^>]+>", "", fragment)).strip()
def attr(tag, name):
    m = re.search(rf'\s{name}="([^"]*)"', tag); return m.group(1) if m else None

live_titles = {}
for page in sorted(glob.glob("*.html")):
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
    for b in blocks:
        try: json.loads(b)
        except ValueError as e: fail(page, f"invalid JSON-LD: {e}")
    for url in re.findall(r'(?:href|src)="([^"#?]+)"', h):
        if re.match(r"^(https?:|mailto:|tel:|data:|//)", url) or not url: continue
        if not os.path.isfile(url.lstrip("/")): fail(page, f"broken local link {url}")

    # --- accessibility ---
    if not re.search(r'<html[^>]*\slang="[a-zA-Z-]+"', h): fail(page, "<html> has no lang")
    if h.count("<h1") != 1: fail(page, f"{h.count('<h1')} <h1> tags (want exactly 1)")
    if not re.search(r'<a class="skip-link" href="#main">[^<]+</a>', h): fail(page, "skip link missing")
    if '<main id="main">' not in h: fail(page, '<main id="main"> missing (skip-link target)')
    for tag in re.findall(r"<img\b[^>]*>", h):
        if attr(tag, "alt") is None: fail(page, f"<img> without alt: {tag[:60]}")
    for tag in re.findall(r"<svg\b[^>]*>", h):
        if attr(tag, "aria-hidden") != "true" and not (attr(tag, "role") == "img" and attr(tag, "aria-label")):
            fail(page, f"<svg> is neither aria-hidden nor role=img with aria-label: {tag[:60]}")
    for tag, inner in re.findall(r"(<a\b[^>]*>)(.*?)</a>", h, re.S):
        if not text_of(inner) and not attr(tag, "aria-label"): fail(page, f"link without text: {tag[:60]}")
    label_for = set(re.findall(r'<label for="([^"]+)"', h))
    for tag in re.findall(r"<(?:input|select|textarea)\b[^>]*>", h):
        if attr(tag, "type") == "hidden" or attr(tag, "aria-hidden") == "true": continue
        fid = attr(tag, "id")
        if not ((fid and fid in label_for) or attr(tag, "aria-label") or attr(tag, "aria-labelledby")):
            fail(page, f"form field without label: {tag[:60]}")

# --- FAQPage JSON-LD mirrors the visible FAQ word for word ---
faq = open("faq.html", encoding="utf-8").read()
pairs = [(text_of(q), text_of(a)) for q, a in
         re.findall(r"<details>\s*<summary>(.*?)</summary>\s*<p>(.*?)</p>\s*</details>", faq, re.S)]
faq_blocks = [json.loads(b) for b in re.findall(r'<script type="application/ld\+json">(.*?)</script>', faq, re.S)
              if '"FAQPage"' in b]
if len(faq_blocks) != 1: fail("faq.html", f"{len(faq_blocks)} FAQPage JSON-LD blocks (want 1)")
else:
    ld_pairs = [(q.get("name"), q.get("acceptedAnswer", {}).get("text")) for q in faq_blocks[0].get("mainEntity", [])]
    if not pairs: fail("faq.html", "no <details><summary>/<p> pairs found on page")
    if ld_pairs != pairs:
        fail("faq.html", f"FAQPage JSON-LD does not match page text ({len(ld_pairs)} vs {len(pairs)} Q/A)")
        for i, (a, b) in enumerate(zip(ld_pairs, pairs)):
            if a != b: print(f"   mismatch at Q{i+1}: {a[0]!r}")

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
        if len(cells) >= 3 and cells[0].endswith(".html"): rows[cells[0]] = (cells[1], cells[2])
    for page, title in live_titles.items():
        if page not in rows: fail(tp, f"no row for {page}")
        else:
            cur, prop = rows[page]
            if cur != title: fail(tp, f"{page}: Current column {cur!r} != live title {title!r}")
            if not prop: fail(tp, f"{page}: empty proposal")
            elif len(prop) >= 60: fail(tp, f"{page}: proposed title is {len(prop)} chars (want under 60)")
    for page in rows:
        if page not in live_titles: fail(tp, f"row for {page}, which does not exist")

print(f"{len(glob.glob('*.html'))} pages checked, {len(pairs)} FAQ Q/A pairs verified, "
      f"{len(live_titles)} title proposals checked, {problems} problem(s)")
sys.exit(1 if problems else 0)
