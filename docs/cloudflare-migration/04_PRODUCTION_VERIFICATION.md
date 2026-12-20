# 04. Проверка production

**Основное доказательство:** успешный GitHub Actions run `50544114842` для коммита `8f075de`, job production. Отчёт `production-verification.json` скачан из artifact; `checkedAt=2026-12-19T21:50:34.849Z`. CI использует независимую от локальной сети инфраструктуру GitHub.

## Итог CI

`pages=22`, `assets=13`, `redirects=6`, `rss.items=10`, `notFoundStatus=404`, `failures=0`.

| Проверка | Результат |
|---|---|
| 22 URL из sitemap | Все `200`; `Content-Type: text/html`; HTML совпадает с `dist/client` байт-в-байт |
| Content-Encoding | Все 22 HTML приходят в `gzip`; после декодирования — ожидаемые байты |
| Cache-Control HTML | `no-cache,no-transform`; автоматически внедряемого Cloudflare beacon нет |
| RSS `/rss.xml` | `200`, XML, RSS 2.0, 10 элементов, канонические ссылки |
| 13 ассетов | Все `200`, SHA-256 совпал с локальными файлами |
| 404 | Несуществующий путь: `404 text/html`, `no-cache,no-transform` |
| Редиректы | 6 сценариев завершились `308` на нужный `https://bavarian-garage.ru/...`, затем `200`; query-string сохранён |

**Шесть редиректов:** HTTP apex → HTTPS apex; HTTP `www` → HTTPS apex; HTTPS `www` → HTTPS apex; и те же три для пути с query `remote.html?service=diagnostic&utm_source=bg92-verify`.

## Заголовки и маршрутизация

На HTTPS apex через свежий DNS/закреплённый edge:

```text
HTTP/1.1 200
Content-Encoding: gzip
Cache-Control: no-cache,no-transform
Strict-Transport-Security: max-age=31536000
X-Content-Type-Options: nosniff
X-Frame-Options: DENY
Referrer-Policy: strict-origin-when-cross-origin
Content-Security-Policy: (строгий, без 'unsafe-inline'/'unsafe-eval'; разрешения перечислены в Worker)
Vary: Accept-Encoding
```

HTTP apex больше не отдаёт сайт: `308` → `https://bavarian-garage.ru/`. HTTP и HTTPS `www` также `308` на HTTPS apex. Двойного gzip нет: ровно один слой `gzip`, после однократного декодирования получается валидный HTML. Это проверено и распакованными байтами, и совпадением с эталоном.

Наблюдение `curl`: локальный curl 8.23 не поддерживает HTTP/2, поэтому локально проверен HTTP/1.1. Браузерный прогон также принудительно выполнялся по HTTP/1.1. HTTP/2/3 не подтверждены и не выдаются за проверенные.

## Ассеты в CI-отчёте

Размеры указаны как `передано по сети → после декодирования`, байты:

| Файл | Передано | Декодировано |
|---|---:|---:|
| `assets/site.css` | 7 582 | 34 101 |
| `assets/site.js` | 3 340 | 11 254 |
| `assets/analytics.js` | 1 703 | 4 834 |
| `assets/analytics-config.js` | 502 | 829 |
| `assets/inner.css` | 3 629 | 14 494 |
| `assets/seo.css` | 4 171 | 18 179 |
| `assets/boot.js` | 46 | 46 |
| `assets/hero-garage.webp` | 105 596 | 105 596 |
| `assets/og.jpg` | 154 706 | 154 706 |
| `favicon.ico` | 16 645 | 16 743 |
| `robots.txt` | 68 | 71 |
| `sitemap.xml` | 394 | 3 517 |
| `rss.xml` | 2 012 | 7 172 |

Все 13 прошли SHA-256. HTML, CSS и JS сжимаются; уже сжатые WebP/JPEG передаются как есть. Cache-Control ассетов — `public,max-age=3600,stale-while-revalidate=86400`; для HTML — `no-cache,no-transform`.

## Финальный браузерный прогон после исправления

`node .local/bg92-migration-audit/functional-live.mjs`, headless Edge, закреплённый IPv4 edge Cloudflare, HTTP/1.1. Результат: `.local/bg92-migration-audit/functional-live.json`, `checkedAt=2026-12-19T21:56:07.137Z`, 37 сетевых запросов, все полученные ответы `200`, `errors=[]`, `failedRequests=[]`, `failure=null`, длительность 15,1 с.

Проверены загрузка страницы, шрифты, Метрика, карта по нажатию и обе ветки формы с подменой fetch. Подробности — `06_FORMS_ANALYTICS_MAPS.md`. Прошлый прогон до исправления содержал CSP-нарушения beacon и сетевые обрывы; он заменён фактическим повтором после финальной версии.

## Ограничения доказательств

- Локальные попытки скачать крупные WebP/JPEG зависали на ~20 КБ; локальный `verify:production` поэтому не является полным подтверждением бинарных ассетов. Этот пробел закрыт успешным CI-отчётом, а не подменой фактов.
- Проверки — точечные на момент прогона. Непрерывный 24–72-часовой мониторинг не завершён; см. `08_ROLLBACK_AND_MONITORING.md`.
- Реальный Formspree POST и получение целей в кабинете Метрики требуют участия владельца.

## Машинные доказательства

`.local/bg92-migration-audit/ci-production-verification-fixed/production-verification.json`, `.local/bg92-migration-audit/production-verification-fixed.log`, `.local/bg92-migration-audit/functional-live.json`, `.local/bg92-migration-audit/functional-postfix.log`.
