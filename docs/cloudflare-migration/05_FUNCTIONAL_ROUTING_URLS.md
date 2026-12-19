# 05. Функциональные проверки, маршрутизация и URL

## Канонический контур

Канонический origin — `https://bavarian-garage.ru`. Worker обслуживает apex и `www`; `www` всегда перенаправляется на apex, HTTP — на HTTPS. Проверенные правила:

| Вход | Ответ |
|---|---|
| `http://bavarian-garage.ru/...` | `308` → `https://bavarian-garage.ru/...` |
| `http://www.bavarian-garage.ru/...` | `308` → `https://bavarian-garage.ru/...` |
| `https://www.bavarian-garage.ru/...` | `308` → `https://bavarian-garage.ru/...` |
| `/` | переписывается на `/index.html`, итог `200` |
| `/index.html`, `/remote.html`, ... | прямой `200`, без промежуточного `307` |
| `/rss.xml` | `200 application/xml`, 10 записей |
| Несуществующий путь | брендированная `404.html` со статусом `404` и CSP |

Query-string в шести проверенных редиректных сценариях сохраняется. Канонические `<link rel="canonical">` на страницах указывают на `https://bavarian-garage.ru/<путь>`. 

## 22 индексируемых URL

Главная: `/`. Услуги: `diagnostic.html`, `coding.html`, `carplay.html`, `chiptuning.html`, `retrofit.html`, `remote.html`, `fdl-coding.html`, `vo-coding.html`, `bmw-programming.html`. Блог: `blog.html` и десять материалов в `blog/`: базовые статьи о FDL/VO, удалённом сеансе, диагностике, CarPlay, чип-тюнинге, ретрофите, E-SYS, программировании блоков и USB/Ethernet/ENET. Все 22 перечислены в `sitemap.xml` и возвращают `200` напрямую в финальном CI. `404.html` и `privacy.html` не входят в sitemap; политика доступна по прямой ссылке и в футере.

Все 22 HTML сверены с локальными `dist/client` побайтно. Ссылки проверяются статически: `npm run check:static` — 23 HTML, 792 локальные ссылки, 22 production-ссылки; `npm run check` дополнительно проверяет строгий CSP, внешние скрипты, запрет опасных inline-обработчиков, формы, Worker и gzip-регрессию.

## SEO/техническая разметка

- Создана/исправлена семантическая структура страниц услуг и блога, unique title/description, H1, canonical, Open Graph, JSON-LD (`Service`, `FAQPage`, `BlogPosting`, `BreadcrumbList` где применимо).
- `og.png` заменён оптимизированным `og.jpg`; это уменьшило размер встроенного превью-изображения и не меняло содержание. 
- `sitemap.xml` и `rss.xml` генерируются; RSS проверен по XML, Content-Type и 10 item.
- CSP не разрешает Cloudflare beacon и не содержит ослаблений `'unsafe-inline'`/`'unsafe-eval'` для скриптов. Внешние скрипты вынесены в разрешённые файлы/источники.
- Все HTML получают `Cache-Control: no-cache,no-transform`, ассеты — `max-age=3600, stale-while-revalidate=86400`.

## Ранее сломанные и исправленные маршруты

- `/` при неверной комбинации `html_handling:none` и старого Worker давал `404` — теперь rewrite на `/index.html` перед запросом Assets.
- `.html`-адреса ранее шли через `307` — теперь прямой `200`.
- `/rss.xml` ранее отсутствовал в `dist/client` для Worker — теперь собирается и возвращает `200`.
- Старый HTTP apex отдавал `200`; теперь `308` на HTTPS.
- Автоматически вставлявшийся beacon нарушал CSP; теперь отсутствует в теле и заголовках.

## Проверка ссылок и 404

Несуществующий путь возвращает `404` и HTML `404.html` с теми же защитными заголовками (CSP, HSTS, `no-cache,no-transform`). Проверено CI. Внутренние ссылки на 22 production-страницы проверены статически; относительные ассеты и изображения существуют. Внешние ссылки не обязаны отвечать в офлайн-тестах; SMS/мессенджеры и реальная почта не проверялись.

## Источники

`scripts/verify-production.mjs`, `.local/bg92-migration-audit/ci-production-verification-fixed/production-verification.json`, `audit/BG92-CLOUDFLARE-FINAL-MIGRATION/04_PRODUCTION_VERIFICATION.md` (в репозитории — `docs/cloudflare-migration/04_PRODUCTION_VERIFICATION.md`), `dist/client/sitemap.xml`, `dist/client/rss.xml`.
