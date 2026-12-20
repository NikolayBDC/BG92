import { access, readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const failures = [];
const fail = (file, message) => failures.push(`${file}: ${message}`);
const exists = async target => {
  try { await access(target); return true; } catch { return false; }
};

const blogFiles = (await readdir(path.join(root, "blog")))
  .filter(name => name.endsWith(".html"))
  .sort()
  .map(name => `blog/${name}`);
const htmlFiles = [
  "index.html", "diagnostic.html", "coding.html", "carplay.html", "chiptuning.html",
  "retrofit.html", "remote.html", "fdl-coding.html", "vo-coding.html", "bmw-programming.html",
  "blog.html", "privacy.html", "404.html", ...blogFiles
];
const pageData = new Map();
for (const file of htmlFiles) {
  try {
    pageData.set(file, await readFile(path.join(root, file), "utf8"));
  } catch {
    fail(file, "required page missing");
  }
}
if (pageData.size !== htmlFiles.length) { console.error(failures.join("\n")); process.exit(1); }

let linkCount = 0;
let anchorCount = 0;
for (const [file, html] of pageData) {
  const ids = new Set();
  for (const match of html.matchAll(/\sid="([^"]+)"/g)) {
    if (ids.has(match[1])) fail(file, `duplicate id="${match[1]}"`);
    ids.add(match[1]);
  }
  if ((html.match(/<h1\b/g) || []).length !== 1) fail(file, "expected exactly one h1");

  const scripts = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)];
  for (const [, attrs, body] of scripts) {
    if (/\bsrc\s*=/.test(attrs)) continue;
    if (/type="application\/ld\+json"/.test(attrs)) {
      try { JSON.parse(body); } catch { fail(file, "invalid JSON-LD"); }
      continue;
    }
    if (body.trim()) fail(file, "executable inline script found");
  }
  if (/<style\b/i.test(html)) fail(file, "inline style block found");
  if (/<[a-z][^>]*\sstyle\s*=/i.test(html)) fail(file, "inline style attribute found");
  if (/<[a-z][^>]*\son[a-z]+\s*=/i.test(html)) fail(file, "inline event handler found");

  for (const tag of html.match(/<img\b[^>]*>/gi) || []) {
    if (!/\balt\s*=/.test(tag)) fail(file, `img without alt: ${tag.slice(0, 80)}`);
  }

  for (const [, list] of html.matchAll(/\saria-(?:controls|labelledby|describedby)="([^"]+)"/g)) {
    for (const id of list.trim().split(/\s+/)) if (id && !ids.has(id)) fail(file, `aria reference target missing: ${id}`);
  }

  for (const match of html.matchAll(/<(?:a|link|script|img)\b[^>]*\b(?:href|src)="([^"]+)"/gi)) {
    const raw = match[1];
    if (/^(?:https?:|mailto:|tel:|data:|\/\/)/i.test(raw)) continue;
    if (raw.startsWith("#")) {
      if (raw.length > 1 && !ids.has(decodeURIComponent(raw.slice(1)))) fail(file, `missing anchor target ${raw}`);
      continue;
    }
    linkCount++;
    const [pathname, fragment = ""] = raw.split("#");
    const clean = pathname.split("?")[0];
    let target = clean.startsWith("/") ? path.join(root, clean.slice(1)) : path.resolve(root, path.dirname(file), clean);
    if (clean === "/" || /\/$/.test(clean)) target = path.join(target, "index.html");
    if (!(await exists(target))) {
      fail(file, `missing local reference ${raw}`);
      continue;
    }
    if (fragment && target.endsWith(".html")) {
      const targetHtml = pageData.get(path.relative(root, target).split(path.sep).join("/"));
      if (targetHtml && !targetHtml.includes(`id="${decodeURIComponent(fragment)}"`)) fail(file, `missing cross-page anchor ${raw}`);
    }
  }

  for (const match of html.matchAll(/href="https:\/\/bavarian-garage\.ru([^"#]*)(?:#([^"]+))?"/g)) {
    const [, pathname, fragment] = match;
    anchorCount++;
    if (!pathname || pathname === "/" || pathname.endsWith("/")) continue;
    if (!htmlFiles.includes(pathname.slice(1))) fail(file, `canonical URL points to unknown page ${pathname}`);
    if (fragment) {
      const targetHtml = pageData.get(pathname.slice(1));
      if (targetHtml && !targetHtml.includes(`id="${fragment}"`)) fail(file, `canonical fragment missing ${match[0]}`);
    }
  }
}

for (const file of ["index.html", "blog.html", "privacy.html", "404.html"]) {
  const html = pageData.get(file);
  if (!html) { fail(file, "required page missing"); continue; }
  if (file === "404.html" && /<base\b|<script src="(?!\/assets\/)/.test(html)) fail(file, "404 must use root-relative assets without base");
  if (file !== "404.html" && !/<script src="assets\/boot\.js"><\/script>/.test(html)) fail(file, "boot script not externalized");
}

const worker = await readFile(path.join(root, "worker", "index.js"), "utf8");
if (/'unsafe-inline'|'unsafe-eval'/.test(worker)) fail("worker/index.js", "unsafe CSP source found");
for (const directive of [
  "script-src 'self' https://mc.yandex.ru https://www.googletagmanager.com https://*.google-analytics.com",
  "connect-src 'self' https://formspree.io https://mc.yandex.ru",
  "frame-src blob: https://yandex.ru https://mc.yandex.ru https://mc.yandex.com https://mc.yandex.md https://mc.webvisor.com https://mc.webvisor.org",
  "wss://mc.yandex.md",
  "style-src 'self' https://fonts.googleapis.com",
  "Strict-Transport-Security",
  "Cross-Origin-Resource-Policy"
]) {
  if (!worker.includes(directive)) fail("worker/index.js", `missing security policy: ${directive}`);
}

for (const [file, html] of pageData) {
  if (!/\bsrc="(?:\.\.\/|\/)?assets\/analytics-config\.js"/.test(html)) {
    fail(file, "analytics config script missing");
  }
  if (!/\bsrc="(?:\.\.\/|\/)?assets\/analytics\.js"/.test(html)) {
    fail(file, "analytics loader missing");
  }
  if (/fonts\.(?:googleapis|gstatic)\.com/.test(html)) fail(file, "render-blocking external font request found");
  const sheets = [...html.matchAll(/<link\b[^>]*rel="stylesheet"[^>]*>/g)].map(match => match[0]);
  if (sheets.length !== 1 || !/assets\/bg92-2027\.[a-f0-9]{8}\.css/.test(sheets[0])) {
    fail(file, "expected the single fingerprinted BG92 stylesheet");
  }
  if ((html.match(/rel="preload"[^>]*as="font"/g) || []).length !== 4) fail(file, "expected four local font preloads");
}

const bundleName = pageData.get("index.html")?.match(/assets\/(bg92-2027\.[a-f0-9]{8}\.css)/)?.[1];
if (bundleName) {
  const bundle = await readFile(path.join(root, "assets", bundleName), "utf8");
  if (!bundle.includes("font-display:swap") || (bundle.match(/@font-face/g) || []).length !== 4) {
    fail(bundleName, "self-hosted font faces missing");
  }
  for (const [, fontPath] of bundle.matchAll(/url\((fonts\/[a-z-]+\.[a-f0-9]{8}\.woff2)\)/g)) {
    if (!(await exists(path.join(root, "assets", fontPath)))) fail(bundleName, `missing bundled font ${fontPath}`);
  }
  for (const font of ["OFL-Manrope.txt", "OFL-Unbounded.txt"]) {
    if (!(await exists(path.join(root, "assets", "fonts", font)))) fail("assets/fonts", `missing font license ${font}`);
  }
}

const leadForms = [...pageData.entries()].flatMap(([file, html]) =>
  [...html.matchAll(/<form\b[^>]*id="leadForm"[\s\S]*?<\/form>/g)].map(match => ({ file, html: match[0] }))
);
if (leadForms.length !== 10) fail("scripts/seo/render.mjs", `expected 10 lead forms, found ${leadForms.length}`);
for (const { file, html } of leadForms) {
  if (!html.includes("ym-disable-keys") || !html.includes("ym-disable-submit")) {
    fail(file, "lead form fields/submit are not excluded from Webvisor recording");
  }
  const phone = html.match(/<input\b[^>]*name="phone"[^>]*>/)?.[0];
  const pattern = phone?.match(/\bpattern="([^"]+)"/)?.[1];
  try {
    const phonePattern = new RegExp(`^(?:${pattern})$`, "v");
    if (!phonePattern.test("+7 999 123-45-67") || phonePattern.test("123")) {
      fail(file, "phone pattern does not accept valid numbers and reject short input");
    }
  } catch {
    fail(file, "phone pattern is invalid for HTML constraint validation");
  }
}

const analyticsConfig = await readFile(path.join(root, "assets", "analytics-config.js"), "utf8");
if (!/yandexMetricaId:\s*("[^"]*"|'[^']*')/.test(analyticsConfig) || !/googleAnalyticsId:\s*("[^"]*"|'[^']*')/.test(analyticsConfig)) {
  fail("assets/analytics-config.js", "analytics ID settings are missing");
}

let rss = "";
try {
  rss = await readFile(path.join(root, "rss.xml"), "utf8");
} catch {
  fail("rss.xml", "RSS feed is missing");
}
if (rss) {
  if (!/^<\?xml version="1\.0" encoding="UTF-8"\?>\s*<rss version="2\.0"/.test(rss) || !rss.trimEnd().endsWith("</rss>")) {
    fail("rss.xml", "not a valid-looking RSS 2.0 document");
  }
  for (const [, href] of rss.matchAll(/\bhref="([^"]+)"/g)) {
    if (!href.startsWith("https://bavarian-garage.ru/")) fail("rss.xml", `non-production href ${href}`);
  }
  const items = [...rss.matchAll(/<item>([\s\S]*?)<\/item>/g)].map(match => match[1]);
  const linkedFiles = new Set();
  for (const [index, item] of items.entries()) {
    const field = name => item.match(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${name}>`))?.[1];
    const link = field("link");
    const guid = field("guid");
    if (!field("title") || !field("description") || !link || !guid) {
      fail("rss.xml", `item ${index + 1} is missing required fields`);
      continue;
    }
    let url;
    try { url = new URL(link); } catch { fail("rss.xml", `item ${index + 1} has invalid link ${link}`); continue; }
    if (url.protocol !== "https:" || url.origin !== "https://bavarian-garage.ru") fail("rss.xml", `item ${index + 1} link is not production HTTPS: ${link}`);
    if (guid !== link) fail("rss.xml", `item ${index + 1} guid differs from link`);
    const relative = decodeURIComponent(url.pathname.slice(1));
    if (url.search || url.hash || !relative.startsWith("blog/") || !blogFiles.includes(relative)) fail("rss.xml", `item ${index + 1} points to an unknown article: ${link}`);
    else linkedFiles.add(relative);
  }
  for (const file of blogFiles) if (!linkedFiles.has(file)) fail("rss.xml", `article missing from RSS: ${file}`);
  if (items.length === 0) fail("rss.xml", "RSS has no items");
}

for (const script of ["scripts/build-static.mjs", "scripts/check-static.mjs", "scripts/check-worker.mjs", "scripts/verify-production.mjs"]) {
  if (!(await exists(path.join(root, script)))) fail(script, "maintenance script missing");
}

if (failures.length) {
  console.error(failures.join("\n"));
  process.exit(1);
}
console.log(`Static checks passed: ${htmlFiles.length} HTML files, ${linkCount} local references, ${anchorCount} production links, strict CSP and externalized scripts`);
