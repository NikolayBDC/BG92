(function () {
    "use strict";

    var config = window.BG92_ANALYTICS_CONFIG || {};
    var ymId = String(config.yandexMetricaId || "").trim();
    var gaId = String(config.googleAnalyticsId || "").trim();
    var hasYandex = /^\d+$/.test(ymId);
    var hasGoogle = /^G-[A-Z0-9]+$/i.test(gaId);
    var debug = config.debug === true;

    window.dataLayer = window.dataLayer || [];
    window.gtag = window.gtag || function () {
        window.dataLayer.push(arguments);
    };

    var debugEvent = function (name, params) {
        if (debug) window.dispatchEvent(new CustomEvent("bg92:analytics", { detail: { event: name, params: params } }));
    };

    var track = function (name, params) {
        if (typeof name !== "string" || !name) return;
        var details = params || {};
        try {
            if (hasYandex && typeof window.ym === "function") {
                window.ym(Number(ymId), "reachGoal", name, details);
            }
            if (hasGoogle && typeof window.gtag === "function") {
                window.gtag("event", name, details);
            }
        } catch (error) {
            if (debug && window.console) window.console.warn("BG92 analytics event skipped:", name);
        }
        debugEvent(name, details);
    };

    window.BG92Analytics = {
        track: track,
        enabled: hasYandex || hasGoogle,
        yandex: hasYandex,
        google: hasGoogle
    };

    if (hasYandex) {
        window.ym = window.ym || function () {
            (window.ym.a = window.ym.a || []).push(arguments);
        };
        window.ym.l = Date.now();
        window.ym(Number(ymId), "init", {
            clickmap: true,
            trackLinks: true,
            accurateTrackBounce: true,
            webvisor: config.webvisor === true
        });
    }

    if (hasGoogle) {
        window.gtag("js", new Date());
        window.gtag("config", gaId, { anonymize_ip: true, send_page_view: true });
    }

    var providersLoaded = false;
    var loadProviders = function () {
        if (providersLoaded) return;
        providersLoaded = true;
        if (hasYandex) {
            var yandexScript = document.createElement("script");
            yandexScript.async = true;
            yandexScript.src = "https://mc.yandex.ru/metrika/tag.js?id=" + encodeURIComponent(ymId);
            document.head.appendChild(yandexScript);
        }
        if (hasGoogle) {
            var googleScript = document.createElement("script");
            googleScript.async = true;
            googleScript.src = "https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(gaId);
            document.head.appendChild(googleScript);
        }
    };

    if (document.readyState === "complete") {
        loadProviders();
    } else {
        window.addEventListener("load", function () {
            if ("requestIdleCallback" in window) {
                window.requestIdleCallback(loadProviders, { timeout: 1800 });
            } else {
                window.setTimeout(loadProviders, 1);
            }
        }, { once: true });
    }

    var servicePages = /^(diagnostic|coding|carplay|chiptuning|retrofit|remote|fdl-coding|vo-coding|bmw-programming)\.html$/;

    document.addEventListener("click", function (event) {
        // A handled control (for example, the inline map loader) is not an outbound navigation.
        if (event.defaultPrevented) return;
        var link = event.target instanceof Element ? event.target.closest("a[href]") : null;
        if (!link) {
            var faq = event.target instanceof Element ? event.target.closest(".faq-question, .accordion-question") : null;
            if (faq) track("faq_open", { question: faq.textContent.trim().replace(/\s+/g, " ").slice(0, 120) });
            return;
        }

        var explicit = link.getAttribute("data-analytics-event");
        if (explicit) {
            track(explicit, { label: link.getAttribute("data-analytics-label") || link.textContent.trim().slice(0, 80) });
            return;
        }

        var href = link.getAttribute("href") || "";
        var label = (link.getAttribute("aria-label") || link.textContent || "").replace(/\s+/g, " ").trim().slice(0, 80);
        if (href.indexOf("tel:") === 0) {
            track("phone_click", { location: "link" });
            return;
        }
        if (/^https:\/\/(t\.me|telegram\.me)\//i.test(href)) {
            track("telegram_click", { location: "link" });
            return;
        }
        if (href.indexOf("#form") !== -1 || href.indexOf("#lead") !== -1 || link.classList.contains("header-cta") || link.classList.contains("form-submit")) {
            track("cta_click", { label: label });
            return;
        }

        if (href.indexOf("http") === 0) {
            try {
                var url = new URL(href, window.location.href);
                if (url.hostname !== window.location.hostname && url.protocol.indexOf("http") === 0) {
                    track("outbound_click", { link_domain: url.hostname, link_path: url.pathname, label: label });
                }
            } catch (error) {
                /* Некорректный href не отправляем в аналитику. */
            }
            return;
        }

        var path = href.split(/[?#]/)[0].replace(/^.*\//, "");
        if (servicePages.test(path)) {
            track("service_click", { service: path.replace(".html", ""), label: label });
        }
    });
})();
