# Bavarian Garage 92

Статический сайт Bavarian Garage 92 — автомобильной инженерно-технической компании из Севастополя. Исходный архив — `BG92-main.zip`; проект прошёл технический аудит, федеральную SEO-фазу, миграцию публикации на Cloudflare Worker, первый этап корпоративного позиционирования и релизную полировку 19–20.12.2026. Сторонних npm-зависимостей нет.

## Что внутри

- `index.html` — главная: корпоративный оффер, шесть направлений (девять страниц услуг), инженерный метод, форматы работы, процесс, сценарии, журнал, FAQ и форма. Карта Яндекса подключается по нажатию, без автоматической загрузки стороннего iframe.
- `about.html` — страница компании: инженерные принципы, опыт, шесть направлений, границы ответственности и запрос. URL добавлен в `sitemap.xml`.
- `remote.html` — удалённая работа по России; `fdl-coding.html`, `vo-coding.html`, `bmw-programming.html`, `diagnostic.html`, `coding.html`, `carplay.html`, `chiptuning.html`, `retrofit.html` — страницы услуг.
- `blog.html`, `blog/*.html` — журнал из 10 статей; `rss.xml`, `sitemap.xml` генерируются из контента.
- `assets/` — стили, изображения и скрипты: `site.css`, `inner.css`, `seo.css`, `corporate.css`, `theme.css` (визуальная доработка 2027, подключается последней), `site.js`, `analytics.js`, `analytics-config.js`, `boot.js`, `seasonal.js` (сезонное оформление и необязательный промоблок по московской дате), `hero-garage.webp`, `og.jpg`.
- `scripts/seo/*.mjs` — данные услуг/статей, шаблоны (общие шапка, подвал, меню «Направления», формы) и генератор страниц, RSS и sitemap.
- `scripts/build-static.mjs` — сборка в `dist/`; `scripts/check-static.mjs`, `scripts/check-worker.mjs` — проверки.
- `worker/index.js` — Cloudflare Worker: CSP и заголовки безопасности, HTTPS-редиректы apex/www, корневой rewrite, однократное gzip-сжатие HTML, кеш и брендированная 404.
- `wrangler.jsonc` — конфигурация Worker `bg92` и Static Assets (`dist/client`, привязка `ASSETS`, `run_worker_first: true`, `html_handling: "none"`). Custom Domains apex и `www` привязаны на стороне Cloudflare; DNS-записи и настройки зоны не изменялись. Актуальная схема и доказательства — [итоговый отчёт](docs/cloudflare-migration/09_FINAL_REPORT.md).
- `docs/` — `corporate/FINAL_RELEASE_REPORT.md` (финальный релиз и production-проверка), `corporate/PHASE1_IMPLEMENTATION.md` (реализация корпоративного этапа), `cloudflare-migration/` (комплект миграции), `AUDIT_REPORT.md` (исторический аудит до миграции), `seo/` (документация федеральной SEO-фазы).
- `dist/` — результат сборки, вручную не редактировать.

## Сборка и проверки

Нужен Node.js; проверено на Node v26.13.1 и npm 11.20.0. `npm install` не требуется.

```powershell
npm run seo:generate   # обязательно после правок данных/шаблонов SEO-страниц
npm run build
npm run check
```

`npm run build` создаёт `dist/client` (статика) и `dist/server/index.js` (Worker). `npm run check` проверяет HTML, локальные ссылки, внешние скрипты, CSP (включая разрешения Метрики/Вебвизора и исключение полей заявки из записи), затем загруженный Worker с тестовым ASSETS-хранилищем: заголовки, кеширование, www-редирект и 404.

Предпросмотр статики без Worker (CSP появится только через Worker):

```powershell
python -m http.server 8787 --bind 127.0.0.1 --directory dist/client
```

После правок контента в `scripts/seo/services.mjs` или `scripts/seo/articles.mjs` сначала запускайте `npm run seo:generate`, затем сборку и проверки. Не редактируйте сгенерированные карточки услуг, статьи, `blog.html`, `rss.xml` вручную — изменения перезапишутся. Ручные страницы: `index.html`, `about.html`, `privacy.html`, `404.html`; общие шаблоны — `scripts/seo/render.mjs`, `scripts/seo/render-blog.mjs`. `sitemap.xml` и `robots.txt` — статические файлы.

## Корпоративный этап 1

Реализованы согласованные решения корпоративного позиционирования без запуска новых услуг и без изменения тарифов: единая шапка с раскрывающимся меню «Направления» на всех страницах, новый подвал, страница `about.html`, переработанная главная с шестью направлениями и инженерным методом, единый корпоративный тон текстов услуг и журнала. Визуальные изменения собраны в `assets/corporate.css`; существующие фотоматериалы сохранены, новые изображения и внешние зависимости не добавлялись.

Ссылки на прежние 22 URL и структура `blog/*.html` сохранены; добавлена одна страница — `about.html`. Отчёт с перечнем изменений, проверок и ограничений: [docs/corporate/PHASE1_IMPLEMENTATION.md](docs/corporate/PHASE1_IMPLEMENTATION.md).

Перед релизом 20.12.2026 палитра приведена к графиту, стали и приглушённому бордовому, карточки направлений объединены единым нейтральным акцентом, контакты Telegram разделены на персонального специалиста `@Nikolay_BDC` и официальный канал `@BavarianGarage92BMW`, добавлено сезонное приветствие с управляемым периодом. Код релиза — `83df485`; production проверен независимым CI. Подробности и откат: [docs/corporate/FINAL_RELEASE_REPORT.md](docs/corporate/FINAL_RELEASE_REPORT.md).

## Визуальная доработка 2027 — локальный preview

Ветка `codex/bg92-visual-refinement-2027` создана от `main` (`0a3ff82`). Она **не объединена с `main` и не опубликована**: production, Worker, DNS, SSL, формы, аналитика, тарифы и SEO URL не изменялись. Визуальный слой `assets/theme.css` подключается последним после прежних стилей; скрипт `assets/seasonal.js` содержит два независимых выключателя.

Финальная итерация (Final Art Direction 2027, коммит `0e7aac8`) — не смена палитры, а новая визуальная система: единственный шрифт Manrope для заголовков и текста (Unbounded сохранён только для знака BG92), весовая иерархия `800 / 700`, плоские графитовые поверхности без свечений, градиентов, бегущей строки и декоративных «ghost»-номеров. Заголовки направлений и H2 переведены из контура в сплошной металл; только hero H1 сохраняет контурную строку. Primary CTA — сплошная светлая сталь, акцентный оксблад оставлен для тонких линий, стрелок и hover. Сетка направлений на `≥1201px` — асимметричная (2 крупные карточки + 4 компактные), их описания переписаны вокруг задачи клиента. Сезонный знак сокращён до маленького hallmark у монограммы в шапке; отдельного приветствия в подвале нет. Проверка: 24 страницы × 10 ширин, 240 состояний, 0 overflow и ошибок браузера; 0 разорванных слов в заголовках на 11 ширинах; 10 сценариев сезонного скрипта; build, static check и Worker check пройдены. Подробности, дизайн-токены и before/after — в [docs/corporate/FINAL_ART_DIRECTION_REPORT.md](docs/corporate/FINAL_ART_DIRECTION_REPORT.md).

Сезонный период включается в `assets/seasonal.js`: `SEASON.enabled` — общий выключатель украшений на `2026-12-20`–`2027-01-11` (Москва, обе даты включительно). Промоблок по умолчанию выключен: `SEASON.promo.enabled: false`, коммерческие поля пусты. Для запуска нужны подтверждённые владельцем заголовок, описание, цены, срок, текст и ссылка кнопки; неподтверждённые старую цену/скидку не показывать. В production эти значения не вносились. Отчёт, дизайн-токены, результаты проверок и скриншоты: [docs/corporate/FINAL_ART_DIRECTION_REPORT.md](docs/corporate/FINAL_ART_DIRECTION_REPORT.md). Прежняя итерация сохранена как история в [docs/corporate/VISUAL_REFINEMENT_2027.md](docs/corporate/VISUAL_REFINEMENT_2027.md).

## Аналитика, Вебвизор и заявки

1. В `assets/analytics-config.js` указан действующий счётчик Яндекс Метрики `115215580`; `webvisor: true` включает запись Вебвизора. `googleAnalyticsId` намеренно пуст — GA загрузится только после появления реального `G-...` идентификатора. `debug:true` выводит события в консоль и `CustomEvent('bg92:analytics')` для локальной проверки; на продакшене оставляйте `false`.
2. `assets/analytics.js` один раз инициализирует счётчик и передаёт только обезличенные события: `cta_click`, `service_click`, `telegram_click`, `phone_click`, `faq_open`, `lead_form_start`, `service_select`, `lead_form_submit`, `lead_form_success`, `lead_form_error`, `outbound_click` (внешние ссылки; открытие собственными обработчиками, например карты по кнопке, не дублируется). Ошибка аналитики не прерывает отправку формы. Цели настраиваются в кабинете Метрики.
3. Поля заявки, выбор услуги, комментарий и кнопка отправки размечены классами `ym-disable-keys` / `ym-disable-submit`, чтобы имя, телефон, модель, VIN и текст не попадали в запись Вебвизора и события. После изменения формы эти классы нужно сохранять; статическая проверка это контролирует.
4. CSP Worker разрешает только необходимые источники Метрики/Вебвизора (включая `blob:`-фреймы), карту Яндекса, Formspree, Google Fonts и GA-домены; `'unsafe-inline'` и `'unsafe-eval'` запрещены. При изменении счётчиков или виджетов проверяйте консоль браузера.
5. Форма отправляет данные на существующий Formspree endpoint `https://formspree.io/f/xdaqqnlz`. Валидация: телефон — 10–30 допустимых символов, VIN — 17 латинских букв/цифр без I, O, Q (или пусто). Двойное нажатие блокируется, таймаут 15 с, ошибки показывают телефон. Реальная тестовая заявка в ходе аудита не отправлялась — проверьте доставку и уведомления после деплоя.
6. Политика конфиденциальности обновлена: указан фактически подключённый счётчик Метрики и Вебвизор, описывается исключение содержимого формы из записи. Перед публикацией владельцу стоит проверить реквизиты оператора.

## Развёртывание и проверка

Проверенная схема на 20.12.2026:

- Публичный DNS apex и `www` указывает на Cloudflare, и основной домен обслуживает **Worker `bg92`**. HTTPS apex отвечает `200`; HTTP apex, HTTP `www` и HTTPS `www` отдают `308` на `https://bavarian-garage.ru/`. При проверке 20.12.2026 DoH возвращал Cloudflare A `188.114.96.0` / `188.114.97.0` (старый локальный DNS-кэш мог ещё отдавать GitHub Pages).
- `npm run build && npm run check` собирает и локально проверяет сайт. Публикация релиза 20.12.2026 выполнена `npx --yes wrangler@4.81.0 deploy --config wrangler.jsonc` из ветки `codex/bg92-corporate-phase1`. Активны Worker-версия `cb0996a1-bc4c-4481-b446-f390e76cb496` и deployment `ecea576d-c109-4770-bf12-5c79181d100c`. После деплоя обязательна `npm run verify:production -- --output production-verification.json`.
- Production-проверка также запускается GitHub Actions `.github/workflows/verify.yml`. Успешный запуск `50557854909` (run `50557854909`, артефакт `production-verification-50557854909`) подтвердил: 23 HTML совпадают с локальной сборкой, 15/15 ассетов по SHA-256, 6/6 редиректов, RSS, брендированная 404, CSP и заголовки безопасности, ошибок нет. CI использует независимую сеть и подходит для проверки полной передачи крупных файлов.
- **GitHub Pages пока намеренно оставлен включённым** как резерв для старых DNS-кэшей. Не отключайте его до завершения 24–72-часового наблюдения; этот шаг в рамках технической миграции ещё не выполнялся.
- Wrangler OAuth не имеет прав читать DNS-записи и настройки зоны. DNS, SSL, маршруты и Custom Domains в этом цикле не изменялись. Откат и мониторинг описаны в [08_ROLLBACK_AND_MONITORING.md](docs/cloudflare-migration/08_ROLLBACK_AND_MONITORING.md).
- При локальной проверке из сети с обрывами крупных файлов учитывайте: зависание WebP/JPEG около 20–23 КБ не доказывает дефект Worker, если независимый CI подтверждает SHA-256. Технический релиз **опубликован и подтверждён**; владельцу остаются приёмочная проверка заявки/аналитики и решение по сохранению legacy GitHub Pages.

## Документация

- [Финальный релиз корпоративной версии](docs/corporate/FINAL_RELEASE_REPORT.md)
- [Final Art Direction 2027 — финальная визуальная итерация](docs/corporate/FINAL_ART_DIRECTION_REPORT.md)
- [Визуальная доработка 2027 — preview-ветка и сезонная кампания](docs/corporate/VISUAL_REFINEMENT_2027.md)
- [Корпоративный этап 1: реализация и проверка](docs/corporate/PHASE1_IMPLEMENTATION.md)
- [Аудит и итоги технической модернизации](docs/AUDIT_REPORT.md)
- [Итоговый отчёт о миграции Cloudflare](docs/cloudflare-migration/09_FINAL_REPORT.md)
- [Инвентаризация инфраструктуры](docs/cloudflare-migration/01_INFRASTRUCTURE_INVENTORY.md)
- [Диагностика исходного состояния](docs/cloudflare-migration/02_BASELINE_DIAGNOSTICS.md)
- [Журнал реализации](docs/cloudflare-migration/03_IMPLEMENTATION_LOG.md)
- [Проверка production](docs/cloudflare-migration/04_PRODUCTION_VERIFICATION.md)
- [Маршрутизация и URL](docs/cloudflare-migration/05_FUNCTIONAL_ROUTING_URLS.md)
- [Формы, аналитика и карты](docs/cloudflare-migration/06_FORMS_ANALYTICS_MAPS.md)
- [Производительность и ограничения](docs/cloudflare-migration/07_PERFORMANCE_AND_LIMITATIONS.md)
- [Откат и мониторинг](docs/cloudflare-migration/08_ROLLBACK_AND_MONITORING.md)
- [Системный аудит инфраструктуры и публикации](BG92_SYSTEM_AUDIT.md)
- [SEO-аудит и семантика предыдущей фазы](docs/seo/SEO_AUDIT.md)
- [Семантическое ядро](docs/seo/SEMANTIC_CORE.md)
- [Контент-план](docs/seo/CONTENT_PLAN.md)
- [Отчёт о федеральной SEO-фазе](docs/seo/IMPLEMENTATION_REPORT.md)

Оригинальный `BG92-main.zip` и первая фаза (`BG92-work`, `BG92-modernized.zip`, `BG92-REPORT.md`) не изменялись.
