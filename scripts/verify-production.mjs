import { createHash } from "node:crypto";
import { readFile, readdir, writeFile } from "node:fs/promises";
import http from "node:http";
import https from "node:https";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { brotliDecompressSync, gunzipSync, inflateSync } from "node:zlib";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const distRoot = path.join(repoRoot, "dist", "client");
const origin = "https://bavarian-garage.ru";
const edgeIp = process.env.BG92_EDGE_IP?.trim();
const outputIndex = process.argv.indexOf("--output");
const outputPath = outputIndex >= 0 ? process.argv[outputIndex + 1] : null;
const failures = [];
const report = {
  checkedAt: new Date().toISOString(),
  origin,
  edgePinned: Boolean(edgeIp),
  pages: [],
  assets: [],
  redirects: [],
  rss: null,
  notFound: null,
  failures
};

function check(condition, message) {
  if (!condition) failures.push(message);
  return condition;
}

function header(headers, name) {
  const value = headers[name.toLowerCase()];
  return Array.isArray(value) ? value.join(", ") : value || "";
}

function sha256(buffer) {
  return createHash("sha256").update(buffer).digest("hex");
}

function normalize(buffer) {
  return buffer.toString("utf8").replaceAll("\r\n", "\n").trimEnd();
}

function decode(buffer, encoding) {
  if (!encoding || encoding === "identity") return buffer;
  if (encoding === "gzip") return gunzipSync(buffer);
  if (encoding === "deflate") return inflateSync(buffer);
  if (encoding === "br") return brotliDecompressSync(buffer);
  throw new Error(`unsupported content encoding ${encoding}`);
}

function request(url, { headers = {}, method = "GET", timeout = 30000 } = {}) {
  const target = new URL(url);
  const transport = target.protocol === "http:" ? http : https;
  const family = target.hostname.includes(":") || edgeIp?.includes(":") ? 6 : 4;
  return new Promise((resolve, reject) => {
    const started = performance.now();
    const options = {
      method,
      headers: {
        "user-agent": "BG92-production-verifier/1.0",
        "accept-encoding": "gzip, deflate, br",
        ...headers
      },
      timeout
    };
    if (edgeIp) {
      options.lookup = (hostname, lookupOptions, callback) => {
        if (lookupOptions?.all) callback(null, [{ address: edgeIp, family }]);
        else callback(null, edgeIp, family);
      };
    }
    const req = transport.request(target, options, res => {
      const chunks = [];
      res.on("data", chunk => chunks.push(chunk));
      res.on("end", () => {
        try {
          const wire = Buffer.concat(chunks);
          const encoding = header(res.headers, "content-encoding").toLowerCase();
          resolve({
            status: res.statusCode,
            headers: res.headers,
            body: decode(wire, encoding),
            wireBytes: wire.length,
            encoding,
            durationMs: Math.round(performance.now() - started)
          });
        } catch (error) {
          reject(error);
        }
      });
      res.on("error", reject);
    });
    req.on("timeout", () => req.destroy(new Error(`request timed out: ${url}`)));
    req.on("error", reject);
    req.end();
  });
}

async function follow(url, headers = {}) {
  const chain = [];
  let current = url;
  for (let hop = 0; hop < 6; hop++) {
    const response = await request(current, { headers });
    const location = header(response.headers, "location") || null;
    chain.push({ url: current, status: response.status, location });
    if (![301, 302, 303, 307, 308].includes(response.status)) {
      return { chain, response, finalUrl: current };
    }
    if (!location) break;
    current = new URL(location, current).href;
  }
  return { chain, response: null, finalUrl: current };
}

function checkHtmlPolicy(label, response) {
  const csp = header(response.headers, "content-security-policy");
  check(Boolean(csp), `${label}: CSP header missing`);
  check(csp.includes("default-src 'self'"), `${label}: CSP default-src missing`);
  check(csp.includes("frame-ancestors 'none'"), `${label}: CSP frame-ancestors missing`);
  check(csp.includes("script-src 'self'"), `${label}: CSP script-src missing`);
  check(!/unsafe-(?:inline|eval)/.test(csp), `${label}: CSP contains unsafe-inline/unsafe-eval`);
  check(header(response.headers, "x-content-type-options") === "nosniff", `${label}: nosniff missing`);
  check(header(response.headers, "x-frame-options") === "DENY", `${label}: X-Frame-Options missing`);
  check(header(response.headers, "strict-transport-security").startsWith("max-age=31536000"), `${label}: HSTS missing`);
  check(header(response.headers, "cache-control") === "no-cache, no-transform", `${label}: HTML Cache-Control is not no-cache, no-transform`);
}

const sitemapUrls = [...(await readFile(path.join(repoRoot, "sitemap.xml"), "utf8")).matchAll(/<loc>([^<]+)<\/loc>/g)]
  .map(match => match[1]);
check(sitemapUrls.length > 0, "sitemap has no URLs");

for (const url of sitemapUrls) {
  const pathname = decodeURIComponent(new URL(url).pathname);
  const localName = pathname === "/" ? "index.html" : pathname.slice(1);
  const localFile = path.join(distRoot, localName);
  const response = await request(url);
  const contentType = header(response.headers, "content-type");
  const localBody = await readFile(localFile);
  const matchesLocal = normalize(response.body) === normalize(localBody);
  const beaconInjected = response.body.toString("utf8").includes("static.cloudflareinsights.com");
  check(response.status === 200, `${pathname}: HTTP ${response.status}`);
  check(contentType.toLowerCase().startsWith("text/html"), `${pathname}: content type is ${contentType}`);
  checkHtmlPolicy(pathname, response);
  check(!beaconInjected, `${pathname}: Cloudflare RUM beacon is injected`);
  check(["gzip", "br"].includes(response.encoding), `${pathname}: compression is ${response.encoding || "missing"}`);
  check(matchesLocal, `${pathname}: response does not match the built file`);
  report.pages.push({
    pathname,
    status: response.status,
    contentType,
    cacheControl: header(response.headers, "cache-control"),
    contentEncoding: response.encoding,
    wireBytes: response.wireBytes,
    bodyBytes: response.body.length,
    durationMs: response.durationMs,
    beaconInjected,
    matchesLocal
  });
}

const assetNames = (await readdir(path.join(distRoot, "assets"), { withFileTypes: true }))
  .filter(entry => entry.isFile()).map(entry => entry.name).sort();
const assetPaths = [
  ...assetNames.map(name => `/assets/${name}`),
  "/favicon.ico",
  "/robots.txt",
  "/sitemap.xml",
  "/rss.xml"
];
for (const urlPath of assetPaths) {
  const url = `${origin}${urlPath}`;
  const localBody = await readFile(path.join(distRoot, urlPath.slice(1)));
  const response = await request(url);
  const sameHash = sha256(response.body) === sha256(localBody);
  check(response.status === 200, `${urlPath}: HTTP ${response.status}`);
  check(sameHash, `${urlPath}: content hash differs from the built file`);
  if (urlPath.startsWith("/assets/")) {
    check(header(response.headers, "cache-control") === "public, max-age=3600, stale-while-revalidate=86400", `${urlPath}: asset cache header changed`);
  }
  report.assets.push({
    pathname: urlPath,
    status: response.status,
    contentType: header(response.headers, "content-type"),
    contentEncoding: response.encoding,
    wireBytes: response.wireBytes,
    bodyBytes: response.body.length,
    durationMs: response.durationMs,
    sha256: sha256(response.body),
    sameHash
  });
}

const rssResponse = await request(`${origin}/rss.xml`);
const rssType = header(rssResponse.headers, "content-type").toLowerCase();
const rssBody = rssResponse.body.toString("utf8");
check(rssResponse.status === 200, `RSS: HTTP ${rssResponse.status}`);
check(/^(?:application|text)\/(?:rss\+)?xml\b/.test(rssType), `RSS: content type is ${rssType}`);
check(rssBody.includes("<rss version=\"2.0\""), "RSS: RSS 2.0 root missing");
const rssItems = [...rssBody.matchAll(/<item>([\s\S]*?)<\/item>/g)];
check(rssItems.length > 0, "RSS: no items");
check(rssItems.every(item => item[1].includes("https://bavarian-garage.ru/")), "RSS: item link is not canonical production HTTPS");
report.rss = { status: rssResponse.status, contentType: rssType, items: rssItems.length };

const redirectPaths = [
  { path: "/", target: `${origin}/` },
  { path: "/remote.html?service=diagnostic&utm_source=bg92-verify", target: `${origin}/remote.html?service=diagnostic&utm_source=bg92-verify` }
];
for (const { path: urlPath, target } of redirectPaths) {
  for (const source of [
    `http://bavarian-garage.ru${urlPath}`,
    `http://www.bavarian-garage.ru${urlPath}`,
    `https://www.bavarian-garage.ru${urlPath}`
  ]) {
    const result = await follow(source);
    const firstLocation = result.chain[0]?.location;
    check(result.chain[0]?.status === 308, `${source}: first response is not 308`);
    check(firstLocation === target, `${source}: redirects to ${firstLocation} instead of ${target}`);
    check(result.finalUrl === target && result.response?.status === 200, `${source}: redirect chain does not finish at ${target} with 200`);
    report.redirects.push({ source, target, chain: result.chain.map(item => ({ status: item.status, location: item.location })) });
  }
}

const notFoundPath = `/bg92-verification-${Date.now()}.html`;
const notFound = await request(`${origin}${notFoundPath}`, { headers: { accept: "text/html" } });
const notFoundText = notFound.body.toString("utf8");
check(notFound.status === 404, `404: HTTP ${notFound.status}`);
check(header(notFound.headers, "content-type").toLowerCase().startsWith("text/html"), "404: content type is not HTML");
check(notFoundText.includes("Такой страницы нет"), "404: branded page content missing");
checkHtmlPolicy("404", notFound);
check(!notFoundText.includes("static.cloudflareinsights.com"), "404: Cloudflare RUM beacon is injected");
report.notFound = { path: notFoundPath, status: notFound.status, contentType: header(notFound.headers, "content-type"), cacheControl: header(notFound.headers, "cache-control") };

report.finishedAt = new Date().toISOString();
report.summary = {
  pages: report.pages.length,
  assets: report.assets.length,
  redirects: report.redirects.length,
  rssItems: report.rss.items,
  notFoundStatus: report.notFound.status,
  failures: failures.length
};
if (outputPath) await writeFile(outputPath, `${JSON.stringify(report, null, 2)}\n`, "utf8");
console.log(JSON.stringify(report.summary));
if (failures.length) {
  for (const failure of failures) console.error(`- ${failure}`);
  process.exit(1);
}
console.log("Production verification passed.");
