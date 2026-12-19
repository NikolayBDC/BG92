import { SITE, OG_IMAGE, head, siteHeader, siteFooter, jsonLd, analyticsScripts, breadcrumbList, businessRef, esc, TODAY } from "./render.mjs";

export function renderBlogIndex(articles) {
  const pageUrl = `${SITE}/blog.html`;
  const canonical = `${SITE}/blog.html`;
  const categories = [...new Set(articles.map(article => article.category))];
  const cards = articles.map((article, index) => `<article class="journal-card">
            <div class="journal-meta"><span>${String(index + 1).padStart(2, "0")} / ${esc(article.category)}</span><span>≈ ${article.readingTime} мин</span></div>
            <h2><a href="blog/${article.slug}.html">${esc(article.title)}</a></h2>
            <p>${esc(article.description)}</p>
            <div class="journal-bottom"><span>${esc(article.categoryCode)} · ${esc(article.level)}</span><a class="journal-link" href="blog/${article.slug}.html">Читать материал <span aria-hidden="true">↗</span></a></div>
          </article>`).join("\n");
  const schema = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Blog",
        "@id": `${canonical}#blog`,
        name: "Журнал Bavarian Garage 92",
        description: "Практические материалы о кодировании, диагностике и электронике BMW.",
        url: canonical,
        publisher: businessRef,
        inLanguage: "ru-RU",
        blogPost: articles.map(article => ({
          "@type": "BlogPosting",
          "@id": `${SITE}/blog/${article.slug}.html#post`,
          headline: article.title,
          url: `${SITE}/blog/${article.slug}.html`,
          datePublished: TODAY,
          dateModified: TODAY,
          author: businessRef
        }))
      },
      breadcrumbList([
        { name: "Главная", url: `${SITE}/` },
        { name: "Блог", url: canonical }
      ])
    ]
  };
  const meta = `<meta name="robots" content="index,follow">\n    <link rel="alternate" type="application/rss+xml" title="Журнал BG92" href="rss.xml">`;
  return `${head({ title: "Блог BG92: электроника, кодирование и диагностика BMW", description: "Журнал Bavarian Garage 92: как работает кодирование BMW, чем отличается программирование блоков, как проверить BMW перед покупкой и подготовить удалённый сеанс.", canonical, root: "", extraMeta: meta })}
<body class="inner-page" data-page="blog">
    <a class="skip-link" href="#main">Перейти к содержанию</a>
    ${siteHeader({ current: "blog" }).replaceAll('href="#lead"', 'href="index.html#form"')}

    <main id="main">
        <section class="detail-hero blog-hero" aria-labelledby="pageTitle">
            <div class="detail-gridlines" aria-hidden="true"></div>
            <div class="shell">
                <nav class="breadcrumbs" aria-label="Хлебные крошки"><a href="index.html">Главная</a><i aria-hidden="true"></i><span aria-current="page">Блог</span></nav>
                <div class="article-hero-inner">
                    <div class="article-hero-copy">
                        <span class="detail-kicker">Журнал · электроника BMW · практика</span>
                        <h1 id="pageTitle">Блог о BMW:<br>электроника без мифов</h1>
                        <p class="detail-lead">Кодирование, диагностика, программирование и дооснащение BMW. Объясняю, как устроены функции, что можно проверить по VIN и где заканчиваются возможности одной настройки. Без обещаний «включить всё» и инструкций наугад.</p>
                    </div>
                    <aside class="detail-summary" aria-label="О журнале">
                        <div class="detail-summary-head"><span>BG92 / JOURNAL</span><span>${articles.length} материалов</span></div>
                        <dl>
                            <div><dt>Направление</dt><dd>Электроника BMW</dd></div>
                            <div><dt>Подход</dt><dd>Практика и ограничения</dd></div>
                            <div><dt>Проверка</dt><dd>По VIN и конфигурации</dd></div>
                            <div><dt>Обновлено</dt><dd><time datetime="${TODAY}">19.12.2026</time></dd></div>
                        </dl>
                        <p class="detail-summary-note">Материалы объясняют принципы и не заменяют диагностику конкретного автомобиля. Перед изменениями сохраняются исходные данные.</p>
                    </aside>
                </div>
            </div>
        </section>

        <section class="blog-index-section" aria-labelledby="materialsTitle">
            <div class="shell">
                <div class="section-heading reveal">
                    <div><span class="section-kicker">01 / Библиотека</span><h2 id="materialsTitle">Что важно знать<br>до работ</h2></div>
                    <p>Темы: ${categories.map(esc).join(", ")}. Начните с вопроса, который ближе к вашей задаче, а затем проверьте применимость к своему BMW.</p>
                </div>
                <div class="journal-grid">
${cards}
                </div>
            </div>
        </section>

        <section class="detail-section blog-topics" aria-labelledby="topicsTitle">
            <div class="shell detail-section-grid">
                <div class="detail-intro reveal"><span class="section-kicker">02 / С чего начать</span><h2 id="topicsTitle">Выберите<br>направление</h2><p>Не уверены, нужна ли прошивка, кодирование или ремонт? Начните с понимания разницы.</p></div>
                <div class="seo-prose reveal">
                    <h3>Хочу включить функцию</h3>
                    <p>Сначала проверьте, есть ли нужное оборудование и параметр. Это задачи <a href="fdl-coding.html">FDL-кодирования</a> или, после дооснащения, <a href="vo-coding.html">VO-кодирования</a>.</p>
                    <h3>Купил деталь и хочу установить</h3>
                    <p>Проект начинается с проверки совместимости, а не с заказа детали. Общий порядок описан на странице <a href="retrofit.html">ретрофита BMW</a>.</p>
                    <h3>Автомобиль работает нестабильно</h3>
                    <p>Сначала диагностика и устранение причины. Кодирование не должно маскировать существующую неисправность. Смотрите <a href="diagnostic.html">диагностику BMW</a>.</p>
                    <h3>Хочу больше мощности</h3>
                    <p>Это отдельное направление — <a href="chiptuning.html">чип-тюнинг</a>, и оно требует проверки состояния двигателя. Обновление заводского ПО к нему не относится.</p>
                </div>
            </div>
        </section>
    </main>

    ${siteFooter({ leadHref: "index.html#form" })}
    ${jsonLd(schema)}
    ${analyticsScripts()}
</body>
</html>
`;
}

export function renderRss(articles) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>Журнал Bavarian Garage 92</title>
    <link>${SITE}/blog.html</link>
    <atom:link href="${SITE}/rss.xml" rel="self" type="application/rss+xml"/>
    <description>Кодирование, диагностика и электроника BMW.</description>
    <language>ru-RU</language>
${articles.map(article => `    <item>
      <title>${esc(article.title)}</title>
      <link>${SITE}/blog/${article.slug}.html</link>
      <guid isPermaLink="true">${SITE}/blog/${article.slug}.html</guid>
      <description>${esc(article.description)}</description>
      <category>${esc(article.category)}</category>
    </item>`).join("\n")}
  </channel>
</rss>
`;
}
