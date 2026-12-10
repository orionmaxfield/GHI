#!/usr/bin/env python3
"""Checks every *.html page in this folder: exactly one <title>, one meta description,
one canonical (404.html is the exception: it must be noindex and have no canonical),
og:title/og:description/og:url present, every JSON-LD block parses, and every canonical
is listed in sitemap.xml (except noindex pages). Run: python3 check.py  (exit 1 on problems)."""
import glob, json, os, re, sys
os.chdir(os.path.dirname(os.path.abspath(__file__)))
sitemap = open("sitemap.xml", encoding="utf-8").read()
problems = 0
def fail(page, msg):
    global problems; problems += 1; print(f"FAIL {page}: {msg}")
for page in sorted(glob.glob("*.html")):
    h = open(page, encoding="utf-8").read()
    head = h.split("</head>", 1)[0]
    titles = re.findall(r"<title>(.*?)</title>", head, re.S)
    descs = re.findall(r'<meta name="description" content="([^"]*)"', head)
    canons = re.findall(r'<link rel="canonical" href="([^"]+)"', head)
    noindex = bool(re.search(r'<meta name="robots" content="[^"]*noindex', head))
    if len(titles) != 1 or not titles[0].strip(): fail(page, f"{len(titles)} <title> tags")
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
print(f"{len(glob.glob('*.html'))} pages checked, {problems} problem(s)")
sys.exit(1 if problems else 0)
