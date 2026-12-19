# Bavarian Garage 92

Статический сайт автосервиса BMW в Севастополе с федеральным направлением удалённого кодирования и программирования. Исходный архив — `BG92-main.zip`; проект прошёл две фазы модернизации. Сторонних npm-зависимостей нет.

## Что внутри

- `index.html` — главная с федеральным оффером, девятью направлениями, форматами работы, процессом, сценариями, FAQ и формой.
- `remote.html` — удалённая работа по России; `fdl-coding.html`, `vo-coding.html`, `bmw-programming.html`, `diagnostic.html`, `coding.html`, `carplay.html`, `chiptuning.html`, `retrofit.html` — страницы услуг.
- `blog.html`, `blog/*.html` — журнал из 10 статей; `rss.xml`, `sitemap.xml` генерируются из контента.
- `assets/` — исходные стили, изображения и скрипты, а также `boot.js`, `site.js`, `analytics.js`, `analytics-config.js`, `seo.css`, `og.png`.
- `scripts/seo/*.mjs` — данные услуг/статей, шаблоны и генератор страниц, RSS и sitemap.
- `scripts/build-static.mjs` — сборка в `dist/`; `scripts/check-static.mjs`, `scripts/check-worker.mjs` — проверки.
- `worker/index.js` — Cloudflare Worker: CSP и заголовки, редирект www, кеш, брендированная 404.
- `docs/seo/` — аудит, семантическое ядро, контент-план, отчёты о реализации и тестировании.
- `dist/` — результат сборки, вручную не редактировать.

## Сборка и проверки

Нужен Node.js; проверено на Node v26.13.1 и npm 11.20.0. `npm install` не требуется.

```powershell
npm run seo:generate   # только если менялись данные/шаблоны SEO-страниц
npm run build
npm run check
```

`npm run build` создаёт `dist/client` (статика) и `dist/server/index.js` (Worker). `npm run check` проверяет HTML, локальные ссылки, строгий CSP и внешние скрипты, затем загруженный Worker с тестовым ASSETS-хранилищем: заголовки, кеширование, www-редирект и 404.

Предпросмотр статики без Worker:

```powershell
python -m http.server 8787 --bind 127.0.0.1 --directory dist/client
```

После правок контента в `scripts/seo/services.mjs` или `scripts/seo/articles.mjs` сначала запускайте `npm run seo:generate`, затем сборку и проверки. Не редактируйте сгенерированные карточки услуг, статьи, `blog.html`, `rss.xml`, `sitemap.xml` вручную — изменения перезапишутся. Исключение для ручной правки шаблонов — соответствующие файлы в `scripts/seo/`.

## Аналитика и заявки

1. В `assets/analytics-config.js` заполните `yandexMetricaId` (только цифры) и/или `googleAnalyticsId` (формат `G-...`). Пока значения пусты, сторонние счётчики не загружаются; `debug:true` выводит события в консоль и `CustomEvent('bg92:analytics')` для локальной проверки. Не включайте debug на продакшене.
2. После заполнения пересоберите проект и задеплойте. Проверьте события `cta_click`, `service_click`, `telegram_click`, `phone_click`, `faq_open`, `lead_form_start`, `service_select`, `lead_form_submit`, `lead_form_success`, `lead_form_error` и настройте цели в кабинетах.
3. Форма отправляет данные на существующий Formspree endpoint `https://formspree.io/f/xdaqqnlz`. Нужно проверить реальную тестовую заявку и уведомления после деплоя. В тестовой среде отправка не выполнялась. В аналитику не передаются имя, телефон, VIN или текст заявки.
4. Политика конфиденциальности обновлена с учётом формы, Telegram и опциональной аналитики; перед публикацией владельцу стоит проверить реквизиты оператора.

## Развёртывание

Задеплоить `dist/client` как статические ресурсы, а `dist/server/index.js` — как Worker с привязкой `ASSETS` к этим ресурсам. Домен — `bavarian-garage.ru`. Готовой конфигурации CI/CD или Wrangler в исходном архиве не было, поэтому конкретная команда публикации не задана и деплой не выполнялся. Worker допускает только нужные домены Яндекс.Метрики/GA4 в CSP и не использует `unsafe-inline`.

После деплоя: подтвердить домен в Яндекс.Вебмастере и Google Search Console (в исходнике есть два разных Яндекс-маркера — meta и HTML-файл; нужно оставить актуальный), отправить `https://bavarian-garage.ru/sitemap.xml`, проверить 200/404, www-редирект, мобильный вид и тестовую заявку.

## Документация

- [SEO-аудит и сравнение с исходником](docs/seo/SEO_AUDIT.md)
- [Семантическое ядро и карта интентов](docs/seo/SEMANTIC_CORE.md)
- [Контент-план](docs/seo/CONTENT_PLAN.md)
- [Отчёт о реализации](docs/seo/IMPLEMENTATION_REPORT.md)
- [Отчёт о тестировании](docs/seo/TEST_REPORT.md)

Краткий итоговый отчёт передаётся рядом с архивом — `BG92-FEDERAL-REPORT.md` (вне папки проекта). Первая фаза сохранена отдельно (`BG92-work`, `BG92-modernized.zip`, `BG92-REPORT.md`); оригинальный `BG92-main.zip` не изменялся.
