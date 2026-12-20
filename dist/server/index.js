const securityHeaders = {
  "Content-Security-Policy": [
    "default-src 'self'",
    "base-uri 'self'",
    "connect-src 'self' https://formspree.io https://mc.yandex.ru https://mc.yandex.com https://mc.yandex.md wss://mc.yandex.ru wss://mc.yandex.com wss://mc.yandex.md https://mc.webvisor.com https://mc.webvisor.org https://yastatic.net https://*.google-analytics.com https://*.analytics.google.com https://*.googletagmanager.com https://www.google.com",
    "font-src 'self' https://fonts.gstatic.com",
    "form-action 'self' https://formspree.io",
    "frame-ancestors 'none'",
    "frame-src blob: https://yandex.ru https://mc.yandex.ru https://mc.yandex.com https://mc.yandex.md https://mc.webvisor.com https://mc.webvisor.org",
    "img-src 'self' data: https://yandex.ru https://*.yandex.ru https://mc.yandex.ru https://mc.yandex.com https://mc.yandex.md https://mc.webvisor.com https://mc.webvisor.org https://yastatic.net https://*.google-analytics.com https://www.googletagmanager.com",
    "manifest-src 'self'",
    "media-src 'self'",
    "object-src 'none'",
    "script-src 'self' https://mc.yandex.ru https://www.googletagmanager.com https://*.google-analytics.com https://mc.yandex.com https://mc.yandex.md https://mc.webvisor.com https://mc.webvisor.org https://yastatic.net",
    "style-src 'self' https://fonts.googleapis.com",
    "worker-src 'self'",
    "upgrade-insecure-requests"
  ].join("; "),
  "Cross-Origin-Opener-Policy": "same-origin",
  "Cross-Origin-Resource-Policy": "same-origin",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Strict-Transport-Security": "max-age=31536000",
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY"
};

const canonicalOrigin = "https://bavarian-garage.ru";
const productionHosts = new Set(["bavarian-garage.ru", "www.bavarian-garage.ru"]);
const versionedAsset = /^\/assets\/(?:bg92-2027\.[a-f0-9]{8}\.css|hero-garage(?:-\d+)?\.[a-f0-9]{8}\.webp|fonts\/(?:manrope-cyrillic|manrope-latin-ext|manrope-latin|unbounded-latin)\.[a-f0-9]{8}\.woff2)$/;

function secureResponse(response, pathname) {
  const headers = new Headers(response.headers);
  for (const [name, value] of Object.entries(securityHeaders)) headers.set(name, value);

  if (versionedAsset.test(pathname)) {
    headers.set("Cache-Control", "public, max-age=31536000, immutable");
  } else if (pathname.startsWith("/assets/")) {
    headers.set("Cache-Control", "public, max-age=3600, stale-while-revalidate=86400");
  } else if ((headers.get("Content-Type") || "").includes("text/html")) {
    // no-transform opts HTML out of Cloudflare RUM beacon injection, keeping the strict CSP intact.
    headers.set("Cache-Control", "no-cache, no-transform");
  }

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers
  });
}

async function gzipResponse(response) {
  const headers = new Headers(response.headers);
  headers.delete("Content-Length");
  headers.delete("ETag");
  headers.set("Content-Encoding", "gzip");
  headers.append("Vary", "Accept-Encoding");
  const body = new Uint8Array(await response.arrayBuffer());
  // ASSETS can return pre-compressed HTML without exposing Content-Encoding.
  // Preserve that single gzip layer instead of compressing the bytes again.
  if (body.length >= 2 && body[0] === 0x1f && body[1] === 0x8b) {
    return new Response(body, {
      status: response.status,
      statusText: response.statusText,
      headers,
      encodeBody: "manual"
    });
  }
  const compressed = new Uint8Array(await new Response(
    new Blob([body]).stream().pipeThrough(new CompressionStream("gzip"))
  ).arrayBuffer());
  return new Response(compressed, {
    status: response.status,
    statusText: response.statusText,
    headers,
    encodeBody: "manual"
  });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (productionHosts.has(url.hostname) && (url.protocol !== "https:" || url.hostname === "www.bavarian-garage.ru")) {
      url.hostname = "bavarian-garage.ru";
      url.protocol = "https:";
      url.port = "";
      if (url.origin !== canonicalOrigin) throw new Error("Canonical redirect origin mismatch");
      return Response.redirect(url.toString(), 308);
    }

    // Static assets compress according to this header. Ask for identity so
    // the Worker can apply compression once, after securing the response.
    const assetHeaders = new Headers(request.headers);
    assetHeaders.set("Accept-Encoding", "identity");
    const assetUrl = new URL(request.url);
    if (assetUrl.pathname === "/") assetUrl.pathname = "/index.html";
    let response = await env.ASSETS.fetch(new Request(assetUrl, { method: request.method, headers: assetHeaders }));

    if (request.method === "GET" && response.status === 404 && url.pathname !== "/404.html") {
      const fallbackRequest = new Request(new URL("/404.html", request.url), {
        method: "GET",
        headers: assetHeaders
      });
      const fallback = await env.ASSETS.fetch(fallbackRequest);
      response = new Response(fallback.body, {
        status: 404,
        statusText: "Not Found",
        headers: fallback.headers
      });
    }

    const secured = secureResponse(response, url.pathname);
    const isHtml = (secured.headers.get("Content-Type") || "").toLowerCase().includes("text/html");
    const acceptsGzip = /\bgzip\b/i.test(request.headers.get("Accept-Encoding") || "");
    if (request.method === "GET" && isHtml && acceptsGzip && secured.body && !secured.headers.has("Content-Encoding")) {
      return gzipResponse(secured);
    }
    return secured;
  }
};
