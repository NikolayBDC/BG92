import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { gunzipSync, gzipSync } from "node:zlib";
import worker from "../dist/server/index.js";

const clientDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "dist", "client");
const failures = [];
const check = (condition, message) => { if (!condition) failures.push(message); };
const types = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".webp": "image/webp",
  ".woff2": "font/woff2",
  ".png": "image/png",
  ".ico": "image/x-icon",
  ".jpg": "image/jpeg",
  ".xml": "application/xml; charset=utf-8",
  ".txt": "text/plain; charset=utf-8"
};

const makeEnv = (precompressHtml = true) => ({
  ASSETS: {
    async fetch(request) {
      const pathname = decodeURIComponent(new URL(request.url).pathname);
      const relative = pathname === "/" ? "index.html" : pathname.slice(1);
      const target = path.resolve(clientDir, relative);
      if (!target.startsWith(clientDir + path.sep)) return new Response("Not found", { status: 404 });
      try {
        const body = await readFile(target);
        // Mirror the edge behaviour that caused double compression: ASSETS
        // can return gzip bytes without exposing a Content-Encoding header.
        if (request.method !== "HEAD" && precompressHtml && path.extname(target) === ".html") {
          return new Response(gzipSync(body), {
            headers: { "Content-Type": types[path.extname(target)] }
          });
        }
        return new Response(request.method === "HEAD" ? null : body, {
          headers: { "Content-Type": types[path.extname(target)] || "application/octet-stream" }
        });
      } catch {
        return new Response("Not found", { status: 404, headers: { "Content-Type": "text/plain" } });
      }
    }
  }
});
const env = makeEnv(false);
const precompressedEnv = makeEnv(true);

const wranglerConfig = JSON.parse(await readFile(new URL("../wrangler.jsonc", import.meta.url), "utf8"));
check(wranglerConfig.assets?.html_handling === "none", "static asset HTML handling would redirect existing .html URLs");
check(wranglerConfig.previews && typeof wranglerConfig.previews === "object", "Worker Previews configuration is missing");
const workerSource = await readFile(new URL("../dist/server/index.js", import.meta.url), "utf8");
check((workerSource.match(/encodeBody: "manual"/g) || []).length === 2, "pre-compressed responses must opt out of automatic Cloudflare recompression");

const request = (url, init, activeEnv = env) => worker.fetch(new Request(url, init), activeEnv);

const home = await request("https://bavarian-garage.ru/index.html");
const homeCsp = home.headers.get("Content-Security-Policy") || "";
check(home.status === 200, "home status is not 200");
check((await home.text()).includes('id="heroTitle"'), "home response missing hero");
check(homeCsp.includes("script-src 'self'"), "strict script-src missing");
check(homeCsp.includes("style-src 'self' https://fonts.googleapis.com"), "strict style-src missing");
check(!homeCsp.includes("unsafe-inline") && !homeCsp.includes("unsafe-eval"), "CSP still permits unsafe code");
check(homeCsp.includes("https://mc.yandex.ru") && homeCsp.includes("https://www.googletagmanager.com") && homeCsp.includes("https://*.google-analytics.com"), "analytics CSP allowlist missing");
const cspDirectives = Object.fromEntries(homeCsp.split("; ").map(value => {
  const space = value.indexOf(" ");
  return space === -1 ? [value, ""] : [value.slice(0, space), value.slice(space + 1)];
}));
for (const origin of ["https://mc.yandex.com", "https://mc.yandex.md", "https://mc.webvisor.com", "https://mc.webvisor.org", "https://yastatic.net"]) {
  check(cspDirectives["script-src"]?.includes(origin), `Yandex Metrica/Webvisor script origin missing: ${origin}`);
}
check(cspDirectives["frame-src"]?.includes("blob:"), "Webvisor blob frames are not allowed");
for (const origin of ["https://mc.yandex.ru", "https://mc.yandex.md"]) {
  check(cspDirectives["frame-src"]?.includes(origin), `Yandex Metrica frame origin missing: ${origin}`);
  check(cspDirectives["connect-src"]?.includes(origin), `Yandex Metrica connect origin missing: ${origin}`);
}
for (const origin of ["wss://mc.yandex.ru", "wss://mc.yandex.md"]) {
  check(cspDirectives["connect-src"]?.includes(origin), `Yandex Metrica WebSocket origin missing: ${origin}`);
}
check(cspDirectives["frame-src"]?.includes("https://yandex.ru"), "Yandex map frames are not allowed");
check(!cspDirectives["frame-ancestors"] || cspDirectives["frame-ancestors"] === "'none'", "site framing protection changed");
check(home.headers.get("Cache-Control") === "no-cache, no-transform", "HTML caching policy changed");
check(home.headers.get("X-Content-Type-Options") === "nosniff", "nosniff missing");
check(home.headers.get("X-Frame-Options") === "DENY", "frame protection missing");
check(home.headers.get("Strict-Transport-Security") === "max-age=31536000", "HSTS missing");
check(home.headers.get("Cross-Origin-Resource-Policy") === "same-origin", "CORP missing");

const compressedHome = await request("https://bavarian-garage.ru/index.html", { headers: { "Accept-Encoding": "gzip" } }, precompressedEnv);
check(compressedHome.status === 200, "gzip home status is not 200");
check(compressedHome.headers.get("Content-Encoding") === "gzip", "gzip HTML is not encoded");
check(compressedHome.headers.get("Vary")?.toLowerCase().includes("accept-encoding"), "gzip HTML lacks Vary: Accept-Encoding");
check(compressedHome.headers.get("Cache-Control") === "no-cache, no-transform", "gzip HTML caching policy changed");
check(!compressedHome.headers.has("ETag") && !compressedHome.headers.has("Content-Length"), "gzip HTML kept an identity representation validator");
check(gunzipSync(Buffer.from(await compressedHome.arrayBuffer())).toString("utf8").includes('id="heroTitle"'), "gzip HTML does not decompress to the home page");
const compressedPlain = await worker.fetch(new Request("https://bavarian-garage.ru/index.html", { headers: { "Accept-Encoding": "gzip" } }), env);
check(compressedPlain.status === 200 && compressedPlain.headers.get("Content-Encoding") === "gzip", "plain asset HTML is not gzip-encoded by the Worker");
check(gunzipSync(Buffer.from(await compressedPlain.arrayBuffer())).toString("utf8").includes('id="heroTitle"'), "plain asset HTML does not compress to the home page");
const root = await request("https://bavarian-garage.ru/");
check(root.status === 200 && (await root.text()).includes('id="heroTitle"'), "root path does not serve the home page with HTML handling disabled");

const asset = await request("https://bavarian-garage.ru/assets/site.js");
check(asset.status === 200, "asset status is not 200");
check((asset.headers.get("Cache-Control") || "").includes("max-age=3600"), "asset cache policy missing");
check((asset.headers.get("Content-Security-Policy") || "").includes("script-src 'self'"), "asset lacks CSP");

const homeMarkup = await readFile(path.join(clientDir, "index.html"), "utf8");
const cssFile = homeMarkup.match(/assets\/(bg92-2027\.[a-f0-9]{8}\.css)/)?.[1];
check(Boolean(cssFile), "home page has no fingerprinted stylesheet");
const bundledCss = cssFile ? await readFile(path.join(clientDir, "assets", cssFile), "utf8") : "";
const fontPaths = [...new Set([...bundledCss.matchAll(/fonts\/[a-z-]+\.[a-f0-9]{8}\.woff2/g)].map(match => `/assets/${match[0]}`))];
const heroPaths = [...new Set([...homeMarkup.matchAll(/assets\/(hero-garage(?:-\d+)?\.[a-f0-9]{8}\.webp)/g)].map(match => `/assets/${match[1]}`))];
check(fontPaths.length === 4, `expected four fingerprinted font files, found ${fontPaths.length}`);
check(heroPaths.length === 3, `expected three responsive hero images, found ${heroPaths.length}`);
for (const heroPath of heroPaths) check(bundledCss.includes(path.basename(heroPath)), `${heroPath} is not the CSS background for its viewport`);
const cacheChecks = [
  ...(cssFile ? [[`/assets/${cssFile}`, "text/css"]] : []),
  ...heroPaths.map(pathname => [pathname, "image/webp"]),
  ...fontPaths.map(pathname => [pathname, "font/woff2"])
];
for (const [pathname, type] of cacheChecks) {
  const versioned = await request(`https://bavarian-garage.ru${pathname}`);
  check(versioned.status === 200, `versioned asset missing: ${pathname}`);
  check((versioned.headers.get("Content-Type") || "").startsWith(type), `versioned asset content type changed: ${pathname}`);
  check(versioned.headers.get("Cache-Control") === "public, max-age=31536000, immutable", `versioned asset cache policy wrong: ${pathname}`);
}

const redirected = await request("https://www.bavarian-garage.ru/coding.html?service=diagnostic");
check(redirected.status === 308, "www redirect is not 308");
check(redirected.headers.get("Location") === "https://bavarian-garage.ru/coding.html?service=diagnostic", "www redirect target is wrong");

for (const [source, target] of [
  ["http://bavarian-garage.ru/coding.html?service=diagnostic&utm_source=test", "https://bavarian-garage.ru/coding.html?service=diagnostic&utm_source=test"],
  ["http://www.bavarian-garage.ru/coding.html?service=diagnostic", "https://bavarian-garage.ru/coding.html?service=diagnostic"],
  ["http://bavarian-garage.ru/", "https://bavarian-garage.ru/"]
]) {
  const response = await request(source);
  check(response.status === 308, `HTTPS/www redirect for ${source} is not 308`);
  check(response.headers.get("Location") === target, `HTTPS/www redirect target is wrong for ${source}`);
}

const rss = await request("https://bavarian-garage.ru/rss.xml");
check(rss.status === 200, "RSS is not served");
check((rss.headers.get("Content-Type") || "").startsWith("application/xml"), "RSS content type is not application/xml");
check((await rss.text()).includes("<rss version=\"2.0\""), "RSS body is not RSS 2.0");

const missing = await request("https://bavarian-garage.ru/no-such/deep/path");
const missingBody = await missing.text();
check(missing.status === 404, "unknown deep path does not return 404");
check(missingBody.includes("Такой страницы нет"), "unknown path does not use branded 404");
check((missing.headers.get("Content-Security-Policy") || "").includes("default-src 'self'"), "404 lacks CSP");
check(missing.headers.get("Cache-Control") === "no-cache, no-transform", "404 caching policy changed");
const compressedMissing = await request("https://bavarian-garage.ru/no-such/deep/path", { headers: { "Accept-Encoding": "gzip" } }, precompressedEnv);
check(compressedMissing.status === 404 && compressedMissing.headers.get("Content-Encoding") === "gzip", "gzip branded 404 is not compressed with status 404");
check(gunzipSync(Buffer.from(await compressedMissing.arrayBuffer())).toString("utf8").includes("Такой страницы нет"), "gzip 404 body is not the branded page");

const head = await request("https://bavarian-garage.ru/index.html", { method: "HEAD" });
check(head.status === 200, "HEAD status is not 200");
check((await head.text()) === "", "HEAD response has a body");

if (failures.length) {
  console.error(failures.join("\n"));
  process.exit(1);
}
console.log("Worker checks passed: headers, strict CSP, cache policy, gzip HTML, redirect and branded 404");
