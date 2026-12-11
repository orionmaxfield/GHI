// Usage: node audit.mjs <label> <baseUrl>   -> writes <label>.json
import { chromium } from '/Users/orionmaxfield/agents/projects/strive/node_modules/playwright/index.mjs';
import fs from 'node:fs';
const [label, base] = process.argv.slice(2);
const PAGES = ['/', '/about', '/advocates', '/contact', '/detransition', '/donate', '/faq', '/how-it-works', '/individuals', '/parents', '/privacy', '/resources', '/thanks', '/therapists', '/404.html',
  ...['detransition-support-finding-a-therapist','find-a-therapist-who-respects-your-faith-and-your-child','how-to-keep-talking-clarity-then-connection','is-this-conversion-therapy','monthly-case-consultation-for-clinicians','parent-coaching-vs-therapy','staying-close-to-someone-transitioning-different-values','teen-questioning-gender-what-to-do-this-week','what-a-ghi-referral-looks-like','what-therapy-costs-out-of-network','why-your-therapist-must-be-licensed-in-your-state','will-you-take-my-side-middle-ground-therapy'].map(s => '/resources/' + s)];

const INIT = `
window.__lcp = 0; window.__fcp = 0;
new PerformanceObserver(l => { for (const e of l.getEntries()) window.__lcp = Math.max(window.__lcp, e.renderTime || e.loadTime); }).observe({ type: 'largest-contentful-paint', buffered: true });
new PerformanceObserver(l => { for (const e of l.getEntries()) if (e.name === 'first-contentful-paint') window.__fcp = e.startTime; }).observe({ type: 'paint', buffered: true });
`;

// ---- in-page accessibility sweep (returns a list of {rule, detail}) and metrics
const A11Y = () => {
  const out = []; const info = {};
  const vis = el => { const r = el.getBoundingClientRect(); return (r.width > 0 || r.height > 0) && getComputedStyle(el).visibility !== 'hidden' && getComputedStyle(el).display !== 'none'; };
  const txt = el => (el.textContent || '').replace(/\s+/g, ' ').trim();
  const desc = el => `<${el.tagName.toLowerCase()}${el.id ? '#' + el.id : ''}${el.className && typeof el.className === 'string' ? '.' + el.className.trim().split(/\s+/).join('.') : ''}> "${txt(el).slice(0, 50)}"`;
  // lang, title, viewport
  if (!document.documentElement.lang) out.push({ rule: 'html-has-lang', detail: 'missing' });
  if (!document.title) out.push({ rule: 'document-title', detail: 'missing' });
  const vp = document.querySelector('meta[name=viewport]')?.content || '';
  if (/user-scalable\s*=\s*no|maximum-scale\s*=\s*1(\b|\.0)/.test(vp)) out.push({ rule: 'meta-viewport', detail: vp });
  // headings
  const hs = [...document.querySelectorAll('h1,h2,h3,h4,h5,h6')];
  info.headings = hs.map(h => h.tagName.toLowerCase() + ':' + txt(h).slice(0, 40));
  if (document.querySelectorAll('h1').length !== 1) out.push({ rule: 'page-has-one-h1', detail: String(document.querySelectorAll('h1').length) });
  let prev = 0; for (const h of hs) { const n = +h.tagName[1]; if (prev && n > prev + 1) out.push({ rule: 'heading-order', detail: `${desc(h)} after h${prev}` }); prev = n; if (!txt(h)) out.push({ rule: 'empty-heading', detail: desc(h) }); }
  // landmarks
  const mains = document.querySelectorAll('main'); if (mains.length !== 1) out.push({ rule: 'landmark-one-main', detail: String(mains.length) });
  if (!document.querySelector('header')) out.push({ rule: 'landmark-banner', detail: 'no <header>' });
  if (!document.querySelector('footer')) out.push({ rule: 'landmark-contentinfo', detail: 'no <footer>' });
  const navs = [...document.querySelectorAll('nav')]; if (navs.length > 1) for (const n of navs) if (!n.getAttribute('aria-label') && !n.getAttribute('aria-labelledby')) out.push({ rule: 'landmark-unique (nav needs a label)', detail: desc(n) });
  for (const r of document.querySelectorAll('[role=region], section[aria-label]')) if (!r.getAttribute('aria-label') && !r.getAttribute('aria-labelledby')) out.push({ rule: 'region-needs-label', detail: desc(r) });
  info.landmarks = { header: document.querySelectorAll('header').length, nav: navs.map(n => n.getAttribute('aria-label') || '(unlabelled)'), main: mains.length, footer: document.querySelectorAll('footer').length, regions: [...document.querySelectorAll('section[aria-label],[role=region]')].map(r => r.getAttribute('aria-label')) };
  // skip link
  const first = document.body.querySelector('a[href], button, input, select, textarea, [tabindex]:not([tabindex="-1"])');
  if (!first || !/^#/.test(first.getAttribute('href') || '')) out.push({ rule: 'skip-link-first', detail: first ? desc(first) : 'none' });
  else if (!document.querySelector(first.getAttribute('href'))) out.push({ rule: 'skip-link-target', detail: first.getAttribute('href') });
  // images, svg
  for (const i of document.querySelectorAll('img')) if (!i.hasAttribute('alt')) out.push({ rule: 'image-alt', detail: i.src });
  for (const s of document.querySelectorAll('svg')) if (s.getAttribute('aria-hidden') !== 'true' && !(s.getAttribute('role') === 'img' && s.getAttribute('aria-label'))) out.push({ rule: 'svg-img-alt', detail: desc(s) });
  // links
  const generic = /^(here|click here|read more|learn more|more|link|this|this page)$/i;
  const byText = new Map();
  for (const a of document.querySelectorAll('a')) {
    const name = a.getAttribute('aria-label') || txt(a) || [...a.querySelectorAll('[aria-label]')].map(x => x.getAttribute('aria-label')).join(' ');
    if (!name) out.push({ rule: 'link-name', detail: desc(a) });
    if (generic.test(name)) out.push({ rule: 'link-text-generic', detail: desc(a) });
    if (!a.hasAttribute('href')) out.push({ rule: 'link-no-href', detail: desc(a) });
    const k = name.toLowerCase(); const href = a.getAttribute('href');
    if (byText.has(k) && byText.get(k) !== href && !/^(mailto|tel):/.test(href)) out.push({ rule: 'identical-link-text-different-target (info, 2.4.4)', detail: `"${name.slice(0, 40)}" -> ${byText.get(k)} and ${href}` });
    byText.set(k, href);
    if (a.target === '_blank' && !/opens in|new (tab|window)/i.test(name)) out.push({ rule: 'link-new-window-unannounced (info)', detail: desc(a) });
  }
  // forms
  for (const f of document.querySelectorAll('input,select,textarea')) {
    if (f.type === 'hidden') continue;
    if (f.getAttribute('aria-hidden') === 'true') { if (f.tabIndex >= 0) out.push({ rule: 'aria-hidden-focus', detail: desc(f) }); continue; }
    const labelled = (f.labels && f.labels.length) || f.getAttribute('aria-label') || f.getAttribute('aria-labelledby') || (f.getAttribute('title'));
    if (!labelled) out.push({ rule: 'label', detail: desc(f) });
    if (f.required && f.getAttribute('aria-required') === 'false') out.push({ rule: 'aria-required', detail: desc(f) });
  }
  for (const fs of document.querySelectorAll('fieldset')) if (!fs.querySelector('legend')) out.push({ rule: 'fieldset-legend', detail: desc(fs) });
  for (const b of document.querySelectorAll('button')) if (!txt(b) && !b.getAttribute('aria-label')) out.push({ rule: 'button-name', detail: desc(b) });
  info.forms = [...document.forms].map(f => ({ action: f.action, fields: f.querySelectorAll('input:not([type=hidden]),select,textarea').length, required: f.querySelectorAll('[required]').length, novalidate: f.noValidate, liveRegion: !!f.querySelector('[aria-live],[role=alert],[role=status]') }));
  // duplicate ids
  const ids = {}; for (const e of document.querySelectorAll('[id]')) { ids[e.id] = (ids[e.id] || 0) + 1; } for (const [k, v] of Object.entries(ids)) if (v > 1) out.push({ rule: 'duplicate-id', detail: `#${k} x${v}` });
  // details/summary
  for (const d of document.querySelectorAll('details')) if (!d.querySelector('summary')) out.push({ rule: 'details-summary', detail: desc(d) });
  // tabindex > 0
  for (const e of document.querySelectorAll('[tabindex]')) if (+e.getAttribute('tabindex') > 0) out.push({ rule: 'tabindex-positive', detail: desc(e) });
  // horizontal scroll
  info.scrollWidth = document.documentElement.scrollWidth; info.innerWidth = window.innerWidth;
  if (document.documentElement.scrollWidth > window.innerWidth) out.push({ rule: 'horizontal-scroll (1.4.10)', detail: `${document.documentElement.scrollWidth} > ${window.innerWidth}` });
  // text contrast
  const parse = c => { const m = c.match(/[\d.]+/g).map(Number); return { r: m[0], g: m[1], b: m[2], a: m.length > 3 ? m[3] : 1 }; };
  const lum = ({ r, g, b }) => { const f = c => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  const ratio = (a, b) => { const la = lum(a), lb = lum(b); return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05); };
  const blend = (fg, bg) => ({ r: fg.r * fg.a + bg.r * (1 - fg.a), g: fg.g * fg.a + bg.g * (1 - fg.a), b: fg.b * fg.a + bg.b * (1 - fg.a), a: 1 });
  const bgOf = el => { let e = el; while (e && e !== document.documentElement) { const c = parse(getComputedStyle(e).backgroundColor); if (c.a > 0) return c; e = e.parentElement; } return { r: 255, g: 255, b: 255, a: 1 }; };
  const hex = c => '#' + [c.r, c.g, c.b].map(v => Math.round(v).toString(16).padStart(2, '0')).join('').toUpperCase();
  const contrast = []; const seen = new Set();
  for (const el of document.body.querySelectorAll('*')) {
    if (['SCRIPT', 'STYLE', 'NOSCRIPT', 'SVG', 'PATH'].includes(el.tagName)) continue;
    if (![...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) continue;
    if (!vis(el)) continue;
    if (el.closest('details:not([open])') && !el.closest('summary')) continue;
    const cs = getComputedStyle(el); let fg = parse(cs.color); const bg = bgOf(el); if (fg.a < 1) fg = blend(fg, bg);
    const size = parseFloat(cs.fontSize), weight = +cs.fontWeight || 400; const large = size >= 24 || (size >= 18.66 && weight >= 700);
    const r = ratio(fg, bg); const need = large ? 3 : 4.5;
    const key = hex(fg) + hex(bg) + (large ? 'L' : 'N');
    if (!seen.has(key)) { seen.add(key); contrast.push({ fg: hex(fg), bg: hex(bg), ratio: +r.toFixed(2), need, size: +size.toFixed(1), weight, example: desc(el), pass: r >= need }); }
    if (r < need) out.push({ rule: 'color-contrast', detail: `${r.toFixed(2)}:1 (need ${need}) ${hex(fg)} on ${hex(bg)} ${size.toFixed(0)}px/${weight} ${desc(el)}` });
  }
  info.contrastPairs = contrast;
  // target size (2.5.8 AA: 24px, unless inline in prose; breadcrumb links are inline text and exempt). Report nav/button/form controls under 24 and under 44.
  const small24 = [], small44 = [];
  for (const el of document.querySelectorAll('nav:not([aria-label="Breadcrumb"]) a, .btn, .nav-cta, button, input:not([type=hidden]), select, textarea, summary, .paths a, .article-list a, .skip-link')) {
    if (!vis(el) || el.classList.contains('hp')) continue;
    const box = (el.type === 'checkbox' || el.type === 'radio') && el.closest('label') ? el.closest('label') : el;
    const r = box.getBoundingClientRect(); const h = Math.round(r.height), w = Math.round(r.width);
    if (h < 24 || w < 24) small24.push(`${desc(el)} ${w}x${h}`); else if (h < 44) small44.push(`${desc(el)} ${w}x${h}`);
  }
  for (const s of small24) out.push({ rule: 'target-size (2.5.8)', detail: s });
  info.targetsUnder44 = small44;
  // reduced motion honoured?
  info.reducedMotion = { matches: matchMedia('(prefers-reduced-motion: reduce)').matches, scrollBehavior: getComputedStyle(document.documentElement).scrollBehavior };
  // focus ring colour vs surrounding background, per distinct (outline colour, bg) pair: computed by focusing each element
  const rings = []; const ringSeen = new Set();
  for (const el of document.querySelectorAll('a[href], button, input:not([type=hidden]), select, textarea, summary')) {
    if (!vis(el) || el.classList.contains('hp')) continue;
    el.focus({ preventScroll: true });
    if (document.activeElement !== el) continue;
    const cs = getComputedStyle(el);
    const bg = bgOf(el.parentElement || el); const oc = parse(cs.outlineColor); const ow = parseFloat(cs.outlineWidth);
    const fv = el.matches(':focus-visible');
    const k = cs.outlineStyle + '|' + hex(oc) + '|' + hex(bg) + '|' + fv;
    if (ringSeen.has(k)) continue; ringSeen.add(k);
    const r = ratio(oc, bg);
    rings.push({ example: desc(el), focusVisible: fv, outlineStyle: cs.outlineStyle, outlineWidth: ow, outlineColor: hex(oc), behind: hex(bg), ratio: +r.toFixed(2) });
    if (fv && (cs.outlineStyle === 'none' || ow === 0)) out.push({ rule: 'focus-visible (2.4.7)', detail: `no outline on ${desc(el)}` });
    else if (fv && r < 3) out.push({ rule: 'focus-indicator-contrast (1.4.11)', detail: `${r.toFixed(2)}:1 ${hex(oc)} ring on ${hex(bg)} at ${desc(el)}` });
  }
  if (document.activeElement) document.activeElement.blur();
  info.focusRings = rings;
  // form control boundary (non-text contrast): input border vs its own background
  const borders = new Set();
  for (const f of document.querySelectorAll('input:not([type=hidden]):not([type=checkbox]):not([type=radio]), select, textarea')) {
    if (!vis(f) || f.classList.contains('hp')) continue;
    const cs = getComputedStyle(f); const bc = parse(cs.borderTopColor); const bg = parse(cs.backgroundColor); const outer = bgOf(f.parentElement);
    const k = hex(bc) + hex(bg); if (borders.has(k)) continue; borders.add(k);
    const rIn = ratio(bc, bg.a ? bg : outer), rOut = ratio(bg.a ? bg : outer, outer);
    info.inputBoundary = { border: hex(bc), field: hex(bg), around: hex(outer), borderVsField: +rIn.toFixed(2), fieldVsAround: +rOut.toFixed(2) };
    if (rIn < 3 && rOut < 3) out.push({ rule: 'form-control-boundary (1.4.11)', detail: `border ${hex(bc)} on ${hex(bg)} ${rIn.toFixed(2)}:1; field vs surround ${rOut.toFixed(2)}:1 at ${desc(f)}` });
  }
  return { violations: out, info };
};

const PERF = () => {
  const nav = performance.getEntriesByType('navigation')[0];
  const res = performance.getEntriesByType('resource').map(e => ({ url: e.name, transfer: e.transferSize, encoded: e.encodedBodySize, decoded: e.decodedBodySize, blocking: e.renderBlockingStatus, type: e.initiatorType, start: +e.startTime.toFixed(0), end: +e.responseEnd.toFixed(0) }));
  return { ttfb: +nav.responseStart.toFixed(0), domContentLoaded: +nav.domContentLoadedEventEnd.toFixed(0), load: +nav.loadEventEnd.toFixed(0), htmlTransfer: nav.transferSize, htmlEncoded: nav.encodedBodySize, htmlDecoded: nav.decodedBodySize, fcp: +window.__fcp.toFixed(0), lcp: +window.__lcp.toFixed(0), resources: res, fontsUsed: [...document.fonts].filter(f => f.status === 'loaded').map(f => `${f.family} ${f.weight} ${f.style}`) };
};

const browser = await chromium.launch();
const results = { label, base, when: new Date().toISOString(), runs: {} };

async function loadPage(context, path, { throttle } = {}) {
  const page = await context.newPage();
  const net = [];
  page.on('response', async r => { try { const s = await r.request().sizes(); net.push({ url: r.url(), status: r.status(), body: s.responseBodySize, headers: s.responseHeadersSize, type: r.headers()['content-type'] || '', cache: r.headers()['cache-control'] || '', enc: r.headers()['content-encoding'] || '' }); } catch {} });
  if (throttle) { const cdp = await context.newCDPSession(page); await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 1.6 * 1024 * 1024 / 8, uploadThroughput: 750 * 1024 / 8 }); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 }); }
  const t0 = Date.now();
  const resp = await page.goto(base + path, { waitUntil: 'networkidle', timeout: 60000 });
  await page.waitForTimeout(400);
  const perf = await page.evaluate(PERF);
  const bytes = net.reduce((a, n) => a + n.body + n.headers, 0);
  const result = { status: resp.status(), wall: Date.now() - t0, ...perf, netBytes: bytes, net, title: await page.title() };
  return { page, result };
}

for (const vp of [{ w: 390, h: 844 }, { w: 1280, h: 900 }]) {
  const key = `cold-${vp.w}`; results.runs[key] = {};
  for (const path of PAGES) {
    const context = await browser.newContext({ viewport: { width: vp.w, height: vp.h } }); await context.addInitScript(INIT);
    const { page, result } = await loadPage(context, path);
    // keyboard, on the fresh page: first Tab lands on the skip link, it becomes visible, Enter moves to #main
    await page.keyboard.press('Tab');
    const skip = await page.evaluate(() => { const a = document.activeElement; const r = a.getBoundingClientRect(); return { isSkip: a.classList.contains('skip-link'), onScreen: r.top >= 0 && r.height > 0 && r.left >= 0 && r.top < innerHeight, text: a.textContent.trim().slice(0, 40) }; });
    await page.keyboard.press('Enter'); await page.waitForTimeout(100);
    const hash = await page.evaluate(() => location.hash);
    const a11y = await page.evaluate(A11Y);
    if (!skip.isSkip || !skip.onScreen || hash !== '#main') a11y.violations.push({ rule: 'skip-link-keyboard', detail: JSON.stringify({ ...skip, hash }) });
    // reduced motion
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const rm = await page.evaluate(() => getComputedStyle(document.documentElement).scrollBehavior);
    if (rm !== 'auto') a11y.violations.push({ rule: 'reduced-motion', detail: `scroll-behavior stays ${rm}` });
    results.runs[key][path] = { ...result, a11y };
    await context.close();
    process.stderr.write(`${key} ${path} lcp=${result.lcp} bytes=${result.netBytes} viol=${a11y.violations.length}\n`);
  }
}
// cold, throttled (Fast-3G-ish + 4x CPU) at 390
results.runs['throttled-390'] = {};
for (const path of PAGES) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } }); await context.addInitScript(INIT);
  const { result } = await loadPage(context, path, { throttle: true });
  results.runs['throttled-390'][path] = result; await context.close();
  process.stderr.write(`throttled ${path} lcp=${result.lcp} fcp=${result.fcp}\n`);
}
// warm: one context, pages in order (within-site navigation; CSS and fonts already cached) at 390, throttled too
results.runs['warm-390'] = {};
{
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } }); await context.addInitScript(INIT);
  const page = await context.newPage(); const cdp = await context.newCDPSession(page);
  await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 1.6 * 1024 * 1024 / 8, uploadThroughput: 750 * 1024 / 8 }); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  for (const path of PAGES) {
    const net = []; const h = async r => { try { const s = await r.request().sizes(); net.push({ url: r.url(), status: r.status(), body: s.responseBodySize + s.responseHeadersSize }); } catch {} };
    page.on('response', h);
    await page.goto(base + path, { waitUntil: 'networkidle', timeout: 60000 }); await page.waitForTimeout(300);
    const perf = await page.evaluate(PERF); page.off('response', h);
    results.runs['warm-390'][path] = { ...perf, netBytes: net.reduce((a, n) => a + n.body, 0), requests: net.length, net };
    process.stderr.write(`warm ${path} lcp=${perf.lcp} reqs=${net.length} bytes=${results.runs['warm-390'][path].netBytes}\n`);
  }
  await context.close();
}
await browser.close();
fs.writeFileSync(`${label}.json`, JSON.stringify(results, null, 1));
console.log('wrote', `${label}.json`);
