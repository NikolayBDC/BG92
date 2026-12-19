import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import worker from "../dist/server/index.js";

const clientDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "dist", "client");
const failures = [];
const check = (condition, message) => { if (!condition) failures.push(message); };
const types = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".webp": "image/webp",
  ".png": "image/png",
  ".ico": "image/x-icon"
};

const env = {
  ASSETS: {
    async fetch(request) {
      const pathname = decodeURIComponent(new URL(request.url).pathname);
      const relative = pathname === "/" ? "index.html" : pathname.slice(1);
      const target = path.resolve(clientDir, relative);
      if (!target.startsWith(clientDir + path.sep)) return new Response("Not found", { status: 404 });
      try {
        const body = await readFile(target);
        return new Response(request.method === "HEAD" ? null : body, {
          headers: { "Content-Type": types[path.extname(target)] || "application/octet-stream" }
        });
      } catch {
        return new Response("Not found", { status: 404, headers: { "Content-Type": "text/plain" } });
      }
    }
  }
};

const request = (url, init) => worker.fetch(new Request(url, init), env);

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
check(home.headers.get("Cache-Control") === "no-cache", "HTML is not no-cache");
check(home.headers.get("X-Content-Type-Options") === "nosniff", "nosniff missing");
check(home.headers.get("X-Frame-Options") === "DENY", "frame protection missing");
check(home.headers.get("Strict-Transport-Security") === "max-age=31536000", "HSTS missing");
check(home.headers.get("Cross-Origin-Resource-Policy") === "same-origin", "CORP missing");

const asset = await request("https://bavarian-garage.ru/assets/site.js");
check(asset.status === 200, "asset status is not 200");
check((asset.headers.get("Cache-Control") || "").includes("max-age=3600"), "asset cache policy missing");
check((asset.headers.get("Content-Security-Policy") || "").includes("script-src 'self'"), "asset lacks CSP");

const redirected = await request("https://www.bavarian-garage.ru/coding.html?service=diagnostic");
check(redirected.status === 308, "www redirect is not 308");
check(redirected.headers.get("Location") === "https://bavarian-garage.ru/coding.html?service=diagnostic", "www redirect target is wrong");

const missing = await request("https://bavarian-garage.ru/no-such/deep/path");
const missingBody = await missing.text();
check(missing.status === 404, "unknown deep path does not return 404");
check(missingBody.includes("Такой страницы нет"), "unknown path does not use branded 404");
check((missing.headers.get("Content-Security-Policy") || "").includes("default-src 'self'"), "404 lacks CSP");
check(missing.headers.get("Cache-Control") === "no-cache", "404 is not no-cache");

const head = await request("https://bavarian-garage.ru/index.html", { method: "HEAD" });
check(head.status === 200, "HEAD status is not 200");
check((await head.text()) === "", "HEAD response has a body");

if (failures.length) {
  console.error(failures.join("\n"));
  process.exit(1);
}
console.log("Worker checks passed: headers, strict CSP, cache policy, redirect and branded 404");
