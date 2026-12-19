# Bavarian Garage 92

Статический сайт автосервиса BMW в Севастополе с федеральным направлением удалённого кодирования и программирования. Исходный архив — `BG92-main.zip`; проект прошёл две фазы модернизации и технический аудит 19.12.2026. Сторонних npm-зависимостей нет.

## Что внутри

- `index.html` — главная: федеральный оффер, девять направлений, форматы работы, процесс, сценарии, FAQ и форма. Карта Яндекса подключается по нажатию, без автоматической загрузки стороннего iframe.
- `remote.html` — удалённая работа по России; `fdl-coding.html`, `vo-coding.html`, `bmw-programming.html`, `diagnostic.html`, `coding.html`, `carplay.html`, `chiptuning.html`, `retrofit.html` — страницы услуг.
- `blog.html`, `blog/*.html` — журнал из 10 статей; `rss.xml`, `sitemap.xml` генерируются из контента.
- `assets/` — стили, изображения и скрипты: `site.css`, `inner.css`, `seo.css`, `site.js`, `analytics.js`, `analytics-config.js`, `boot.js`, `hero-garage.webp`, `og.jpg`.
- `scripts/seo/*.mjs` — данные услуг/статей, шаблоны и генератор страниц, RSS и sitemap.
- `scripts/build-static.mjs` — сборка в `dist/`; `scripts/check-static.mjs`, `scripts/check-worker.mjs` — проверки.
- `worker/index.js` — Cloudflare Worker: CSP и заголовки безопасности, редирект www, кеш, брендированная 404.
- `wrangler.jsonc` — конфигурация Worker `bg92` и Static Assets (`dist/client`, привязка `ASSETS`, `run_worker_first: true`). Маршрутов и Custom Domains в конфигурации нет: Worker доступен на `workers.dev`, но не обслуживает основной домен. Фактическая схема публикации и расхождения описаны в [BG92_SYSTEM_AUDIT.md](BG92_SYSTEM_AUDIT.md).
- `docs/` — `AUDIT_REPORT.md` (актуальный аудит и итоги), `seo/` (SEO-документация предыдущей фазы). Не путать исторические оценки `seo/TEST_REPORT.md` с результатами аудита 19.12.2026.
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

После правок контента в `scripts/seo/services.mjs` или `scripts/seo/articles.mjs` сначала запускайте `npm run seo:generate`, затем сборку и проверки. Не редактируйте сгенерированные карточки услуг, статьи, `blog.html`, `rss.xml`, `sitemap.xml` вручную — изменения перезапишутся. Ручные страницы: `index.html`, `privacy.html`, `404.html`; общие шаблоны — `scripts/seo/render.mjs`, `scripts/seo/render-blog.mjs`.

## Аналитика, Вебвизор и заявки

1. В `assets/analytics-config.js` указан действующий счётчик Яндекс Метрики `115215580`; `webvisor: true` включает запись Вебвизора. `googleAnalyticsId` намеренно пуст — GA загрузится только после появления реального `G-...` идентификатора. `debug:true` выводит события в консоль и `CustomEvent('bg92:analytics')` для локальной проверки; на продакшене оставляйте `false`.
2. `assets/analytics.js` один раз инициализирует счётчик и передаёт только обезличенные события: `cta_click`, `service_click`, `telegram_click`, `phone_click`, `faq_open`, `lead_form_start`, `service_select`, `lead_form_submit`, `lead_form_success`, `lead_form_error`, `outbound_click` (внешние ссылки; открытие собственными обработчиками, например карты по кнопке, не дублируется). Ошибка аналитики не прерывает отправку формы. Цели настраиваются в кабинете Метрики.
3. Поля заявки, выбор услуги, комментарий и кнопка отправки размечены классами `ym-disable-keys` / `ym-disable-submit`, чтобы имя, телефон, модель, VIN и текст не попадали в запись Вебвизора и события. После изменения формы эти классы нужно сохранять; статическая проверка это контролирует.
4. CSP Worker разрешает только необходимые источники Метрики/Вебвизора (включая `blob:`-фреймы), карту Яндекса, Formspree, Google Fonts и GA-домены; `'unsafe-inline'` и `'unsafe-eval'` запрещены. При изменении счётчиков или виджетов проверяйте консоль браузера.
5. Форма отправляет данные на существующий Formspree endpoint `https://formspree.io/f/xdaqqnlz`. Валидация: телефон — 10–30 допустимых символов, VIN — 17 латинских букв/цифр без I, O, Q (или пусто). Двойное нажатие блокируется, таймаут 15 с, ошибки показывают телефон. Реальная тестовая заявка в ходе аудита не отправлялась — проверьте доставку и уведомления после деплоя.
6. Политика конфиденциальности обновлена: указан фактически подключённый счётчик Метрики и Вебвизор, описывается исключение содержимого формы из записи. Перед публикацией владельцу стоит проверить реквизиты оператора.

## Развёртывание

Фактическая схема проверена 19.12.2026 и отличается от предполагавшейся ранее:

- `https://bavarian-garage.ru/` обслуживается **GitHub Pages** из ветки `main` (legacy build, каталог `/`, `CNAME`). GitHub Actions `pages-build-deployment` собирает сайт после push; последняя успешная сборка соответствовала `HEAD`. На домене отвечает `Server: GitHub.com` и **нет CSP и остальных заголовков Worker**.
- **Cloudflare Worker `bg92`** развёрнут и доступен на `https://bg92.nikolai040206.workers.dev/`: там есть строгий CSP, HSTS, `nosniff`, `X-Frame-Options: DENY`, `no-cache` для HTML и брендированная 404. В `wrangler.jsonc` нет маршрутов или Custom Domains, поэтому этот Worker не обслуживает `bavarian-garage.ru`.
- В репозитории нет workflow Cloudflare. В Cloudflare видны развёртывания Worker после push, но автоматический триггер GitHub→Cloudflare по локальным данным не подтверждается. Ручной `wrangler deploy` без необходимости не запускайте.
- Изменение DNS, маршрутов Worker или Custom Domains требует отдельного согласия владельца. Переключение основного домена на Worker — незавершённая задача; подробности, улики и рекомендации — в [BG92_SYSTEM_AUDIT.md](BG92_SYSTEM_AUDIT.md).

При публикации проверяйте оба контура: основной домен (сейчас GitHub Pages) и `workers.dev` (Worker). Проверьте `sitemap.xml`, `robots.txt`, HTTPS и HTTP, `www`, 404, CSP, ассеты, карту по нажатию, события Метрики/Вебвизора без данных формы и тестовую заявку Formspree. Для локального Worker-preview действуют строгий CSP и кеш из `worker/index.js`.

## Документация

- [Аудит и итоги технической модернизации](docs/AUDIT_REPORT.md)
- [Системный аудит инфраструктуры и публикации](BG92_SYSTEM_AUDIT.md)
- [SEO-аудит и семантика предыдущей фазы](docs/seo/SEO_AUDIT.md)
- [Семантическое ядро](docs/seo/SEMANTIC_CORE.md)
- [Контент-план](docs/seo/CONTENT_PLAN.md)
- [Отчёт о федеральной SEO-фазе](docs/seo/IMPLEMENTATION_REPORT.md)

Оригинальный `BG92-main.zip` и первая фаза (`BG92-work`, `BG92-modernized.zip`, `BG92-REPORT.md`) не изменялись.
