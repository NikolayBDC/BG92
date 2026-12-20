export const SITE = "https://bavarian-garage.ru";
export const OG_IMAGE = `${SITE}/assets/og.jpg`;
export const PHONE = "+79786835691";
export const PHONE_LABEL = "+7 (978) 683-56-91";
export const TELEGRAM = "https://t.me/Nikolay_BDC";
export const TELEGRAM_LABEL = "Nikolay BDC";
export const TELEGRAM_CHANNEL = "https://t.me/BavarianGarage92BMW";
export const TELEGRAM_CHANNEL_LABEL = "BG92 BMW — Telegram";
export const TODAY = "2026-12-20";
export const TODAY_LABEL = TODAY.split("-").reverse().join(".");

export const serviceOptions = [
  "Диагностика",
  "Кодинг",
  "FDL-кодирование",
  "VO-кодирование",
  "Программирование блоков BMW",
  "Активация CarPlay",
  "Чип-тюнинг",
  "Ретрофит",
  "Выезд / удалённо"
];

export const esc = value => String(value)
  .replaceAll("&", "&amp;")
  .replaceAll('"', "&quot;")
  .replaceAll("<", "&lt;")
  .replaceAll(">", "&gt;");

export const jsonLd = value => `<script type="application/ld+json">\n${JSON.stringify(value, null, 2).replaceAll("<", "\\u003c")}\n    </script>`;

export const businessRef = {
  "@id": `${SITE}/#business`,
  "@type": ["Organization", "ProfessionalService"],
  name: "Bavarian Garage 92",
  url: `${SITE}/`
};

export const breadcrumbList = items => ({
  "@type": "BreadcrumbList",
  "@id": `${items.at(-1).url}#breadcrumb`,
  itemListElement: items.map((item, index) => ({
    "@type": "ListItem",
    position: index + 1,
    name: item.name,
    item: item.url
  }))
});

export function siteHeader({ root = "", current = "", leadHref = "#lead" } = {}) {
  const currentAttr = key => current === key ? ' aria-current="page"' : "";
  const directionKeys = ["diagnostic", "coding", "fdl-coding", "vo-coding", "bmw-programming", "chiptuning", "retrofit", "carplay", "remote"];
  const directionsCurrent = directionKeys.includes(current) ? ' aria-current="true"' : "";
  return `<header class="site-header" id="siteHeader">
        <div class="shell header-inner">
            <a class="brand" href="${root}index.html"><span class="brand-mark">BG<span>92</span></span><span class="brand-name">Bavarian Garage<small>Инженерные решения · Севастополь</small></span></a>
            <button class="nav-toggle" id="navToggle" type="button" aria-controls="navMenu" aria-expanded="false" aria-label="Открыть меню"><span></span><span></span></button>
            <nav class="nav-menu" id="navMenu" aria-label="Основная навигация">
                <div class="nav-group" data-nav-group>
                    <button class="nav-group-toggle" type="button" aria-expanded="false" aria-controls="directionsMenu"${directionsCurrent}>Направления <span aria-hidden="true">⌄</span></button>
                    <div class="nav-group-panel" id="directionsMenu">
                        <div class="nav-group-inner">
                            <a href="${root}diagnostic.html"><span>01 / Diagnostics</span><strong>Диагностика</strong><small>Понять состояние электроники</small></a>
                            <a href="${root}coding.html"><span>02 / Coding</span><strong>Кодирование</strong><small>FDL, VO и программирование</small></a>
                            <a href="${root}chiptuning.html"><span>03 / Performance</span><strong>Чип-тюнинг</strong><small>Калибровка под двигатель</small></a>
                            <a href="${root}retrofit.html"><span>04 / Retrofit</span><strong>Ретрофит</strong><small>Штатные функции и оборудование</small></a>
                            <a href="${root}carplay.html"><span>05 / Multimedia</span><strong>Мультимедиа</strong><small>CarPlay и Android Auto</small></a>
                            <a href="${root}remote.html"><span>06 / Remote</span><strong>Удалённо</strong><small>Работа по России</small></a>
                            <a class="nav-group-all" href="${root}index.html#services">Все направления <span aria-hidden="true">↗</span></a>
                        </div>
                    </div>
                </div>
                <a href="${root}about.html"${currentAttr("about")}>О компании</a>
                <a href="${root}index.html#process">Как мы работаем</a>
                <a href="${root}blog.html"${currentAttr("blog")}>Блог</a>
                <a href="${root}index.html#contacts">Контакты</a>
            </nav>
            <a class="header-cta" href="${leadHref}">Обсудить задачу <span aria-hidden="true">↗</span></a>
        </div>
    </header>`;
}

export function siteFooter({ root = "", leadHref = "#lead" } = {}) {
  return `<footer class="site-footer">
        <div class="shell footer-top">
            <a class="brand" href="${root}index.html"><span class="brand-mark">BG<span>92</span></span><span class="brand-name">Bavarian Garage<small>Инженерные решения · Севастополь</small></span></a>
            <p>Автомобильная инженерно-техническая компания</p>
            <div class="footer-contact-links">
                <a class="footer-contact" href="${TELEGRAM}" target="_blank" rel="noopener"><small>Специалист · Telegram</small><span>${TELEGRAM_LABEL} ↗</span></a>
                <a class="footer-contact is-channel" href="${TELEGRAM_CHANNEL}" target="_blank" rel="noopener"><small>Официальный канал</small><span>${TELEGRAM_CHANNEL_LABEL} ↗</span></a>
                <a href="${root}privacy.html">Конфиденциальность</a>
            </div>
        </div>
        <nav class="shell footer-directory" aria-label="Направления BG92">
            <a href="${root}diagnostic.html">Diagnostics</a>
            <a href="${root}coding.html">Coding</a>
            <a href="${root}chiptuning.html">Performance</a>
            <a href="${root}retrofit.html">Retrofit</a>
            <a href="${root}carplay.html">Multimedia</a>
            <a href="${root}remote.html">Remote</a>
            <a href="${root}blog.html">Журнал</a>
            <a href="${root}about.html">О компании</a>
        </nav>
        <div class="shell footer-bottom"><span>© <span id="year">2026</span> Bavarian Garage 92</span><span>Не является официальным дилером BMW AG. BMW и названия моделей — товарные знаки правообладателей.</span></div>
    </footer>
    <nav class="mobile-actions" aria-label="Быстрые действия"><a href="tel:${PHONE}">Позвонить</a><a href="${leadHref}">Обсудить задачу</a></nav>
    <button class="back-top" id="backTop" type="button" aria-label="Наверх">↑</button>`;
}

export function analyticsScripts(root = "") {
  return `<script src="${root}assets/analytics-config.js" defer></script>
    <script src="${root}assets/analytics.js" defer></script>
    <script src="${root}assets/site.js" defer></script>`;
}

export function leadForm(defaultService = "") {
  const options = serviceOptions.map(label => {
    const selected = label === defaultService ? " selected" : "";
    return `<option value="${esc(label)}"${selected}>${esc(label)}</option>`;
  }).join("\n                                        ");
  return `<div class="form-panel">
                        <div class="form-top"><span>Запрос в BG92</span><small>Ответ ≈ 15 минут</small></div>
                        <form id="leadForm" action="https://formspree.io/f/xdaqqnlz" method="POST" class="ym-disable-keys" data-analytics-form="lead">
                            <input type="hidden" name="_subject" value="Новая заявка с сайта Bavarian Garage 92">
                            <input type="hidden" name="_language" value="ru">
                            <div class="field-row">
                                <label>Ваше имя<input type="text" name="name" autocomplete="name" maxlength="60" placeholder="Александр" required class="ym-disable-keys"></label>
        <label>Телефон<input type="tel" name="phone" autocomplete="tel" inputmode="tel" minlength="10" maxlength="30" pattern="[0-9\\(\\)\\-\\+ ]{10,30}" title="Укажите телефон в формате +7 900 000-00-00" placeholder="+7 900 000-00-00" required class="ym-disable-keys"></label>
                            </div>
                            <div class="field-row">
                                <label>BMW и год <small>необязательно</small><input type="text" name="car" autocomplete="off" maxlength="60" placeholder="F30 · 2017" class="ym-disable-keys"></label>
                                <label>VIN-код <small>необязательно</small><input type="text" name="vin" autocomplete="off" autocapitalize="characters" spellcheck="false" minlength="17" maxlength="17" pattern="[A-HJ-NPR-Za-hj-npr-z0-9]{17}" title="VIN состоит из 17 латинских букв и цифр (без I, O и Q) или оставьте поле пустым" placeholder="WBA..." class="ym-disable-keys"></label>
                            </div>
                            <label>Что нужно сделать?
                                <select name="service" required class="ym-disable-keys">
                                        <option value="">Выберите услугу</option>
                                        ${options}
                                </select>
                            </label>
                            <label>Комментарий <small>необязательно</small><textarea name="message" rows="4" maxlength="1000" placeholder="Модель, город, желаемый результат или симптомы" class="ym-disable-keys"></textarea></label>
                            <div id="formMessage" class="form-message" role="status" aria-live="polite" tabindex="-1"></div>
                            <button class="button button-primary form-submit ym-disable-submit" type="submit">Отправить заявку <span>↗</span></button>
                            <p class="form-note">Нажимая кнопку, вы соглашаетесь с <a href="privacy.html">условиями обработки данных</a> для связи по заявке.</p>
                        </form>
                    </div>`;
}

export function head({ title, description, canonical, ogType = "website", root = "", extraMeta = "" }) {
  return `<!DOCTYPE html>
<html lang="ru">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="theme-color" content="#080a0d">
    <title>${esc(title)}</title>
    <meta name="description" content="${esc(description)}">
    <link rel="canonical" href="${canonical}">
    <meta property="og:type" content="${ogType}">
    <meta property="og:locale" content="ru_RU">
    <meta property="og:site_name" content="Bavarian Garage 92">
    <meta property="og:title" content="${esc(title)}">
    <meta property="og:description" content="${esc(description)}">
    <meta property="og:url" content="${canonical}">
    <meta property="og:image" content="${OG_IMAGE}">
    <meta property="og:image:type" content="image/jpeg">
    <meta property="og:image:width" content="1731">
    <meta property="og:image:height" content="909">
    <meta property="og:image:alt" content="Bavarian Garage 92 — инженерные решения для электроники BMW в Севастополе">
    <meta name="twitter:card" content="summary_large_image">
    <meta name="twitter:image:alt" content="Bavarian Garage 92 — инженерные решения для электроники BMW в Севастополе">
    ${extraMeta}
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700;800&amp;family=Unbounded:wght@500;600;700&amp;display=swap" rel="stylesheet">
    <link rel="icon" href="${root}favicon.ico" type="image/x-icon">
    <script src="${root}assets/boot.js"></script>
    <link rel="stylesheet" href="${root}assets/site.css">
    <link rel="stylesheet" href="${root}assets/inner.css">
    <link rel="stylesheet" href="${root}assets/seo.css">
    <link rel="stylesheet" href="${root}assets/corporate.css">
    <link rel="stylesheet" href="${root}assets/theme.css">
    <link rel="stylesheet" href="${root}assets/newyear-2027.css">
    <link rel="stylesheet" href="${root}assets/refinement-2027.css">
    <script src="${root}assets/seasonal.js" defer></script>
</head>`;
}

export function leadSection({ id = "lead", service, kicker, title, text, points, defaultService }) {
  return `<section class="detail-section lead-section" id="${id}">
            <div class="shell">
                <div class="section-heading reveal">
                    <div><span class="section-kicker">${kicker}</span><h2>${title}</h2></div>
                    <p>${text}</p>
                </div>
                <div class="contact-shell reveal">
                    ${leadForm(defaultService)}
                    <div class="lead-copy">
                        <span class="detail-kicker">${service}</span>
                        <h3>Что помогает быстрее<br>ответить на заявку</h3>
                        <ul class="lead-checks">${points.map(point => `<li>${point}</li>`).join("")}</ul>
                        <div class="lead-contacts">
                            <a href="tel:${PHONE}">${PHONE_LABEL}</a>
                            <a href="${TELEGRAM}" target="_blank" rel="noopener">Telegram специалиста · ${TELEGRAM_LABEL} ↗</a>
                        </div>
                        <a class="channel-card" href="${TELEGRAM_CHANNEL}" target="_blank" rel="noopener" aria-label="Официальный канал BG92 BMW — Telegram: подписаться">
                            <span><small>Официальный канал</small><strong>${TELEGRAM_CHANNEL_LABEL}</strong></span>
                            <span>Подписаться <span aria-hidden="true">↗</span></span>
                        </a>
                        <p class="lead-note">Ежедневно 10:00—20:00. Очно — Севастополь и Крым; подходящие задачи — удалённо по России.</p>
                    </div>
                </div>
            </div>
        </section>`;
}

export function renderAccordion(items, numberStart = 1) {
  return `<div class="accordion">${items.map((item, index) => `<article class="accordion-item">
                        <button class="accordion-question" type="button"><span class="item-number">${String(index + numberStart).padStart(2, "0")}</span><span>${item.title}</span></button>
                        <div class="accordion-answer"><div>${item.html}</div></div>
                    </article>`).join("")}</div>`;
}

export function renderServiceSection(section, index) {
  if (section.kind === "steps") {
    return `<section class="detail-section" id="${section.id}"><div class="shell"><div class="section-heading reveal"><div><span class="section-kicker">${section.kicker}</span><h2>${section.title}</h2></div><p>${section.text}</p></div><div class="detail-steps reveal">${section.items.map((item, i) => `<article class="detail-step"><span>${String(i + 1).padStart(2, "0")} / ${item.tag}</span><h3>${item.title}</h3><p>${item.text}</p></article>`).join("")}</div></div></section>`;
  }
  if (section.kind === "prose") {
    return `<section class="detail-section" id="${section.id}"><div class="shell detail-section-grid"><div class="detail-intro reveal"><span class="section-kicker">${section.kicker}</span><h2>${section.title}</h2><p>${section.intro}</p></div><div class="seo-prose reveal">${section.html}</div></div></section>`;
  }
  if (section.kind === "accordion") {
    return `<section class="detail-section" id="${section.id}"><div class="shell detail-section-grid"><div class="detail-intro reveal"><span class="section-kicker">${section.kicker}</span><h2>${section.title}</h2><p>${section.intro}</p></div><div class="reveal">${renderAccordion(section.items)}${section.note ? `<div class="detail-note"><span>${section.note.mark}</span><div><strong>${section.note.title}</strong><p>${section.note.text}</p></div></div>` : ""}</div></div></section>`;
  }
  throw new Error(`Unknown section kind: ${section.kind}`);
}

export function serviceGraph(service) {
  const pageUrl = `${SITE}/${service.slug}`;
  const schemas = [
    {
      "@type": "Service",
      "@id": `${pageUrl}#service`,
      name: service.serviceName,
      serviceType: service.serviceType,
      description: service.metaDescription,
      url: pageUrl,
      mainEntityOfPage: pageUrl,
      provider: businessRef,
      areaServed: service.areas,
      inLanguage: "ru-RU"
    },
    breadcrumbList([
      { name: "Главная", url: `${SITE}/` },
      { name: service.crumb, url: pageUrl }
    ])
  ];
  if (service.faq?.length) {
    schemas.push({
      "@type": "FAQPage",
      "@id": `${pageUrl}#faq`,
      mainEntity: service.faq.map(item => ({
        "@type": "Question",
        name: item.question,
        acceptedAnswer: { "@type": "Answer", text: item.answer }
      }))
    });
  }
  return { "@context": "https://schema.org", "@graph": schemas };
}

export function renderServicePage(service) {
  const pageUrl = `${SITE}/${service.slug}`;
  const meta = `<meta name="robots" content="index,follow">`;
  const sections = service.sections.map((section, i) => renderServiceSection(section, i + 1)).join("\n");
  const navLinks = service.sections.filter(section => section.nav).map(section => `<a href="#${section.id}">${section.nav}</a>`).join("");
  const summaryRows = service.summary.map(row => `<div><dt>${row.label}</dt><dd>${row.value}</dd></div>`).join("");
  const related = service.related.map(link => `<a href="${link.href}">${link.label}</a>`).join("");
  return `${head({ title: service.title, description: service.metaDescription, canonical: pageUrl, root: "", extraMeta: meta })}
<body class="inner-page" data-page="${service.key}">
    <a class="skip-link" href="#main">Перейти к содержанию</a>
    ${siteHeader({ current: service.key, leadHref: "#lead" })}

    <main id="main">
        <section class="detail-hero" aria-labelledby="pageTitle">
            <div class="detail-gridlines" aria-hidden="true"></div>
            <div class="shell">
                <nav class="breadcrumbs" aria-label="Хлебные крошки"><a href="index.html">Главная</a><i aria-hidden="true"></i><span aria-current="page">${service.crumb}</span></nav>
                <div class="detail-hero-layout">
                    <div>
                        <span class="detail-kicker">${service.kicker}</span>
                        <h1 id="pageTitle">${service.h1}</h1>
                        <p class="detail-lead">${service.lead}</p>
                        <div class="detail-actions"><a class="button button-primary" href="#lead">${service.cta} <span aria-hidden="true">↗</span></a><a class="button button-ghost" href="${TELEGRAM}" target="_blank" rel="noopener">Telegram · ${TELEGRAM_LABEL} ↗</a></div>
                    </div>
                    <aside class="detail-summary" aria-label="Кратко об услуге">
                        <div class="detail-summary-head"><span>${service.console}</span><span>${service.status}</span></div>
                        <dl>${summaryRows}</dl>
                        <p class="detail-summary-note">${service.summaryNote}</p>
                    </aside>
                </div>
            </div>
        </section>

        <nav class="detail-nav" aria-label="Навигация по странице"><div class="shell"><strong>${service.navNumber}</strong>${navLinks}</div></nav>

        ${sections}

        ${leadSection({ kicker: service.leadKicker, title: service.leadTitle, text: service.leadText, service: service.serviceName, points: service.leadPoints, defaultService: service.formService })}

        <section class="detail-cta">
            <div class="shell detail-cta-box reveal">
                <div>
                    <span class="detail-kicker">${service.ctaKicker}</span>
                    <h2>${service.ctaTitle}</h2>
                    <p>${service.ctaText}</p>
                    <div class="related-services">${related}</div>
                </div>
                <div class="detail-cta-actions"><a class="button button-ghost" href="${TELEGRAM}" target="_blank" rel="noopener">Telegram · ${TELEGRAM_LABEL} ↗</a><a class="button button-ghost" href="tel:${PHONE}">Позвонить</a></div>
            </div>
        </section>
    </main>

    ${siteFooter()}
    ${jsonLd(serviceGraph(service))}
    ${analyticsScripts()}
</body>
</html>
`;
}

export function wordCount(html) {
  return html.replace(/<[^>]+>/g, " ").replace(/&[a-z]+;/gi, " ").split(/\s+/).filter(word => word.length > 1).length;
}

export function articleGraph(article) {
  const pageUrl = `${SITE}/blog/${article.slug}.html`;
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": ["BlogPosting", "Article"],
        "@id": `${pageUrl}#post`,
        headline: article.title,
        description: article.description,
        url: pageUrl,
        mainEntityOfPage: pageUrl,
        datePublished: TODAY,
        dateModified: TODAY,
        inLanguage: "ru-RU",
        author: businessRef,
        publisher: businessRef,
        image: [OG_IMAGE],
        articleSection: article.category,
        keywords: article.keywords,
        wordCount: wordCount(article.sections.map(section => section.html).join(" ")),
        isPartOf: { "@id": `${SITE}/blog.html#blog` },
        about: article.about
      },
      breadcrumbList([
        { name: "Главная", url: `${SITE}/` },
        { name: "Блог", url: `${SITE}/blog.html` },
        { name: article.title, url: pageUrl }
      ])
    ]
  };
}

export function renderArticlePage(article, relatedArticles) {
  const root = "../";
  const pageUrl = `${SITE}/blog/${article.slug}.html`;
  const meta = `<meta name="robots" content="index,follow">\n    <meta property="article:published_time" content="${TODAY}">\n    <meta property="article:modified_time" content="${TODAY}">\n    <meta property="article:section" content="${esc(article.category)}">`;
  const toc = article.sections.map(section => `<li><a href="#${section.id}">${section.toc || section.title}</a></li>`).join("");
const articleServiceSlugs = new Set(["coding.html", "diagnostic.html", "carplay.html", "chiptuning.html", "retrofit.html", "remote.html", "fdl-coding.html", "vo-coding.html", "bmw-programming.html"]);
const body = article.sections.map(section => `<section class="article-part" aria-labelledby="${section.id}"><h2 id="${section.id}">${section.title}</h2>${section.html.replace(/href="([^"#]+\.html)"/g, (link, target) => articleServiceSlugs.has(target) ? `href="../${target}"` : link)}</section>`).join("\n");
  const asideRelated = relatedArticles.map(item => `<li><a href="${item.slug}.html">${item.title}</a></li>`).join("");
  const serviceLinks = article.relatedServices.map(item => `<a href="../${item.href}">${item.label}</a>`).join("");
  const ctaService = article.relatedServices[0]?.serviceKey || "";
  const ctaHref = ctaService ? `../index.html?service=${ctaService}#form` : "../index.html#form";
  return `${head({ title: article.seoTitle, description: article.description, canonical: pageUrl, ogType: "article", root, extraMeta: meta })}
<body class="inner-page" data-page="article">
    <a class="skip-link" href="#main">Перейти к содержанию</a>
    ${siteHeader({ root, current: "blog", leadHref: ctaHref })}

    <main id="main">
        <section class="detail-hero article-hero" aria-labelledby="pageTitle">
            <div class="detail-gridlines" aria-hidden="true"></div>
            <div class="shell">
                <nav class="breadcrumbs" aria-label="Хлебные крошки"><a href="../index.html">Главная</a><i aria-hidden="true"></i><a href="../blog.html">Блог</a><i aria-hidden="true"></i><span aria-current="page">${article.crumb}</span></nav>
                <div class="article-hero-inner">
                    <div class="article-hero-copy">
                        <span class="detail-kicker">${article.category} · практический разбор</span>
                        <h1 id="pageTitle">${article.h1}</h1>
                        <p class="detail-lead">${article.lead}</p>
                    </div>
                    <aside class="detail-summary" aria-label="Сведения о материале">
                        <div class="detail-summary-head"><span>BG92 / JOURNAL</span><span>${article.categoryCode}</span></div>
 <dl><div><dt>Тема</dt><dd>${article.category}</dd></div><div><dt>Чтение</dt><dd>≈ ${article.readingTime} минут</dd></div><div><dt>Обновлено</dt><dd><time datetime="${TODAY}">${TODAY_LABEL}</time></dd></div><div><dt>Уровень</dt><dd>${article.level}</dd></div></dl>
                        <p class="detail-summary-note">Материал объясняет принципы и не заменяет проверку конкретного автомобиля по VIN и считанной конфигурации.</p>
                    </aside>
                </div>
            </div>
        </section>

        <section class="article-layout">
            <div class="shell article-shell">
                <article class="article-content">
                    <nav class="article-toc" aria-label="Содержание статьи"><strong>В этой статье</strong><ol>${toc}</ol></nav>
                    ${body}
                    <div class="detail-note article-disclaimer"><span>VIN</span><div><strong>Проверьте применимость к своему автомобилю</strong><p>${article.disclaimer}</p></div></div>
                </article>
                <aside class="article-aside" aria-label="Полезные ссылки">
                    <div class="aside-card aside-cta">
                        <span class="detail-kicker">${article.asideKicker}</span>
                        <h2>${article.asideTitle}</h2>
                        <p>${article.asideText}</p>
                        <a class="button button-primary" href="../${article.relatedServices[0].href}">${article.asideButton} <span aria-hidden="true">↗</span></a>
                        <a class="text-link" href="${ctaHref}">Оставить заявку <span aria-hidden="true">↗</span></a>
                    </div>
                    <div class="aside-card">
                        <h2>По теме</h2>
                        <div class="related-services">${serviceLinks}</div>
                    </div>
                    <div class="aside-card">
                        <h2>Читать далее</h2>
                        <ul class="aside-links">${asideRelated}</ul>
                    </div>
                </aside>
            </div>
        </section>
    </main>

    ${siteFooter({ root, leadHref: ctaHref })}
    ${jsonLd(articleGraph(article))}
    ${analyticsScripts(root)}
</body>
</html>
`;
}
