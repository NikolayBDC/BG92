# Bavarian Garage 92 — аудит миграции на Cloudflare Worker

**Снимок состояния:** 19 декабря 2026 года, 20:30–20:42 UTC (23:30–23:42 МСК).
**Статус:** миграция **не завершена**; production-трафик уже частично попадает на Worker, но обязательные проверки не пройдены. Изменения DNS, SSL, Zone Settings, Worker и GitHub Pages в рамках этого аудита не выполнялись.

## 1. Краткий вывод

На момент проверки система уже находилась в промежуточном состоянии: оба домена (`bavarian-garage.ru` и `www.bavarian-garage.ru`) привязаны как включённые Custom Domains Worker `bg92`, публичный DNS отдаёт адреса Cloudflare, а GitHub Pages одновременно остаётся включённым. Это не чистый исходный сценарий «сайт на Pages, Worker готовится к переключению».

Свежий DNS-кэш и публичные резолверы приводят на Cloudflare Worker. Локальный кэш Windows ещё может отдавать старые адреса GitHub Pages, поэтому результаты без привязки к edge-адресу Cloudflare нестабильны.

| Область | Результат |
|---|---|
| HTTPS apex → Worker | Работает; 22/22 URL из `sitemap.xml` возвращают итоговый `200`, HTML совпадает с локальным после удаления одного автоматически внедрённого скрипта |
| HTTPS `www` → apex | Работает: `308` на `https://bavarian-garage.ru/...` |
| HTTP apex → HTTPS | **Не работает:** `http://bavarian-garage.ru/` отдаёт `200` по HTTP, редиректа нет |
| HTTP `www` | **Не работает корректно:** `308` на `http://bavarian-garage.ru/`, а не сразу на HTTPS |
| Безопасные заголовки | CSP, HSTS, `X-Content-Type-Options`, `X-Frame-Options`, Referrer-Policy и Permissions-Policy присутствуют на 22/22 HTML |
| CSP и Cloudflare Web Analytics | **Конфликт:** Cloudflare внедряет beacon во все 22 HTML, но CSP его блокирует; в браузере зафиксировано CSP violation |
| 404 | Работает: статус `404`, сервер `cloudflare`, CSP есть, разметка совпадает с локальной `404.html` |
| RSS | **Сломан на Worker:** `/rss.xml` → `404`, потому что файла нет в `dist/client`; на GitHub Pages файл отдаётся с `200` |
| Текстовые ассеты | 9/9 проверенных файлов отданы с `200` и байт-в-байт совпали с локальными |
| Изображения и favicon | `HEAD 200` для трёх файлов; ETag совпал с `workers.dev`. Полная побайтовая загрузка больших файлов локально не завершилась из-за обрыва соединения |
| GitHub Pages | Всё ещё включены: legacy-сборка из `main/`, CNAME `bavarian-garage.ru`, HTTPS enforced |
| Права на DNS и Zone Settings | **Недостаточны:** API возвращает `403` на чтение DNS-записей и настроек HTTPS/TLS |

**Итог:** переключать оставшиеся части «начисто» и отключать GitHub Pages сейчас нельзя. Сначала нужны права/выгрузка DNS-записей, исправление HTTP→HTTPS, решение по внедряемому Cloudflare beacon и исправление сборки RSS. До этого GitHub Pages следует оставить включённым как страховку для клиентов со старым DNS.

## 2. Архитектура и источники истины

### 2.1. Cloudflare

- Зона: `bavarian-garage.ru`, статус `active`, `paused=false`, тип `full`, план `Free Website` (не менялся), NS: `ines.ns.cloudflare.com`, `trace.ns.cloudflare.com`.
- Worker-скрипт: `bg92`, окружение `production`; Worker subdomain: `nikolai040206` (`bg92.nikolai040206.workers.dev`).
- Последний успешный deployment: `d90fc66b-ce96-4fe6-b1ac-1a72a8c1297f`, версия `7e3c5195-bb18-46fa-8dd2-13af1fd6671a`, создан `2026-12-19T20:15:43.272133Z`.
- Настройки скрипта: `compatibility_date=2026-12-19`, binding `ASSETS` типа assets, observability включена (logs enabled, traces disabled).
- Custom Domains (оба `enabled=true`, `environment=production`, `previews_enabled=false`):
  - `bavarian-garage.ru`, zone `e012c6fcdc19be6f1d7d716603197bc1`, cert `9168f00d-3e7a-48e2-832c-b678073b378a`;
  - `www.bavarian-garage.ru`, cert `3b57e905-45a0-4e76-ac48-b802e749dee6`.
- В `wrangler.jsonc` репозитория маршрутов/custom domains нет; привязки существуют на стороне Cloudflare. В текущей рабочей копии `zone_id`/`account_id` в конфиге не заданы. Маршрутов в `/zones/.../workers/routes` нет — используются именно Custom Domains.

### 2.2. Код Worker

Источник: `worker/index.js` (71 строка). Логика:

- `securityHeaders` и `secureResponse` добавляют CSP, HSTS `max-age=31536000`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, Referrer-Policy, Permissions-Policy; для HTML выставляют `Cache-Control: no-cache`, для assets — `public, max-age=3600, stale-while-revalidate=86400`.
- При `hostname === "www.bavarian-garage.ru"` Worker делает `Response.redirect(url.toString(), 308)` на apex, **сохраняя исходную схему**. Отдельного перехода `http:` → `https:` в Worker нет.
- Далее `env.ASSETS.fetch(request)`. Для 404 Worker повторно запрашивает `/404.html`, возвращает тело с `status=404`, `statusText="Not Found"` и заголовками fallback-ответа.
- Проверки `npm run check:worker` проходят, но они проверяют исходный Worker локально и не обнаруживают отсутствие HTTPS-редиректа или нехватку `rss.xml` в уже развёрнутом бандле.

### 2.3. GitHub Pages

- Репозиторий: `NikolayBDC/BG92`, ветка `main`, на момент аудита HEAD `678a2ee`.
- Pages: `build_type=legacy`, источник `main/`, CNAME `bavarian-garage.ru`, `https_enforced=true`, `custom_404=true`, последняя сборка успешна (тот же коммит, около `2026-12-19T20:15:27Z`).
- Workflow `pages-build-deployment` остаётся активным. Каталога `.github/workflows` в репозитории нет — сборку Pages инициирует сам GitHub.
- После push документов в `main` Pages публикуется автоматически; именно этот механизм уже проверялся в предыдущем системном аудите.
- Старые адреса GitHub Pages для apex — `185.199.108.153`…`185.199.111.153`; локальный DNS-кэш Windows всё ещё иногда возвращал их. Это наблюдение кэша, а не текущий авторитетный ответ DNS.

### 2.4. Авторитетный DNS (Cloudflare DoH)

На момент проверки apex и `www`:

- A: `104.21.30.199`, `172.67.173.147`, TTL 300;
- AAAA: `2606:4700:3036::ac43:ad93`, `2606:4700:3037::6815:1ec7`.

Публичные резолверы Cloudflare/Google отдавали адреса Cloudflare. Локальный резолвер Windows из-за кэша и раздельного обновления A/AAAA мог отдавать GitHub Pages. Все детерминированные проверки Worker выполнялись с `curl --resolve` на `104.21.30.199` и с соответствующими `Host`/SNI; это проверка edge Cloudflare, а не локального кэша. Пользователи с истёкшим кэшем уже попадут на Cloudflare; пользователи со старым кэшем — ещё временно на Pages, поэтому сосуществование двух версий сайта сейчас реально.

## 3. Что обнаружено до наших изменений

1. **Custom Domains уже включены.** Это обнаружено первым чтением Cloudflare API; в этом сеансе привязки не создавались. Точные даты их создания API в ответе не раскрывает.
2. **GitHub Pages не выключен.** Два независимых источника production-контента активны одновременно.
3. **Публичный DNS уже указывает на Cloudflare.** Старый сценарий отката «просто оставить Pages» не гарантирует трафик, пока DNS-записи не возвращены.
4. **Локальная ОС всё ещё может отдавать старые адреса Pages.** Это объясняет разные ответы при обычном `curl`/`fetch`; при проверке через закреплённый IPv4 Cloudflare ответы стабильны.
5. **Нет прав на чтение DNS-записей и настроек HTTPS.** Без них нельзя ни точно описать текущую зону, ни гарантировать откат DNS.

## 4. Проверка HTTPS, редиректов, заголовков и контента

### 4.1. Редиректы и HTTPS

Фактические ответы через edge Cloudflare:

| Запрос | Ответ |
|---|---|
| `https://bavarian-garage.ru/` | `200` от Worker |
| `https://www.bavarian-garage.ru/` | `308`, `Location: https://bavarian-garage.ru/` |
| `http://bavarian-garage.ru/` | **`200`, без `Location`; HTTPS не принудительный** |
| `http://www.bavarian-garage.ru/` | **`308`, `Location: http://bavarian-garage.ru/`** |

Принудительное HTTPS отсутствует: вероятно, в зоне не включён Always Use HTTPS (проверить и изменить настройку через API не удалось — `403`), а Worker не выполняет собственный HTTPS-редирект. Требование «весь трафик на HTTPS» сейчас не выполнено. Для `www` по HTTP получается небезопасная цепочка `http://www → http://apex → 200`.

При попадании по старому кэшу на GitHub Pages ранее наблюдались `301`/некорректный сертификат для `www`; это дополнительный риск смешанного состояния, а не ответ Worker.

### 4.2. Sitemap и HTML

- `sitemap.xml`: 22 production URL.
- Все 22 после переходов завершились `200`, `Server: cloudflare`.
- 21 URL из sitemap указан с `.html`; Worker/Assets отвечает `307` на URL без расширения, затем `200`. Итоговый контент совпадает с локальным HTML. Корневой `/` отвечает `200` без редиректа.
- Итоговые 22/22: CSP, HSTS, Cache-Control `no-cache`; во всех 22 ответах присутствует автоматически внедрённый Cloudflare beacon.
- Полный набор заголовков на HTML включает также `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` с отключёнными camera/microphone/geolocation/payment/usb.
- После удаления ровно одного внедрённого `<script type="module" ...>...</script>` все 22 HTML байт-в-байт совпали с локальными. Размеры: локальный `index.html` 45 583 байта, живой ответ с beacon 45 950 байт.

### 4.3. 404

Запрос `/__bg92-missing-page-check__` через Cloudflare: `404`, `Server: cloudflare`, заголовок CSP присутствует, `<title>` — `Страница не найдена — Bavarian Garage 92`. Тело совпадает с локальным `404.html` после удаления beacon-скрипта. Брендированная страница работает.

### 4.4. Автоматически внедряемый Cloudflare beacon

Во всех 22 HTML перед `</body>` Cloudflare добавляет:

`<script type="module" src="https://static.cloudflareinsights.com/beacon.min.js/vce701823e78c4301a35b7e07294d87301792088814092" integrity="sha512-UKNk8GbxkABxKcXYuLkO16EleLGUkcvJWtpSNmExE0Too3ZaFAxTscNWEc1OdAv5BikHawapSCaiD2XCmp+Bw==" data-cf-beacon='{"version":"2024.11.0","token":"9d412e6eec044f9fbbdc436805cf110b","r":1,"spa":2}' crossorigin="anonymous"></script>`.

На `workers.dev` этого скрипта нет. Текущая CSP разрешает скрипты с `self`, `mc.yandex.ru` и других перечисленных источников, но не с `static.cloudflareinsights.com`. В live-проверке Edge: `Loading the script ... violates the following Content Security Policy directive: "script-src ..."`, ресурс заблокирован. Это автоматическое внедрение Cloudflare (Web Analytics/RUM) конфликтует со строгой CSP. Варианты решения требуют решения владельца: отключить автоматическую вставку на уровне Cloudflare либо осознанно расширить CSP (и проверить необходимые `connect-src`), сохранив существующие Яндекс/Google-аналитику и приватность.

### 4.5. Ассеты

Полностью скачаны через Cloudflare, распакованы из gzip и совпали с локальными по SHA-256:

| Файл | Байт | Статус |
|---|---:|---|
| `/assets/site.css` | 34 101 | `200`, identical |
| `/assets/site.js` | 11 254 | `200`, identical |
| `/assets/analytics.js` | 4 834 | `200`, identical |
| `/assets/analytics-config.js` | 829 | `200`, identical |
| `/assets/boot.js` | 46 | `200`, identical |
| `/assets/inner.css` | 14 494 | `200`, identical |
| `/assets/seo.css` | 18 179 | `200`, identical |
| `/robots.txt` | 71 | `200`, identical |
| `/sitemap.xml` | 3 517 | `200`, identical |
| `/rss.xml` | 7 172 локально | **`404` на Worker**, файла нет в `dist/client` |

Для `/rss.xml` причина подтверждена: `scripts/build-static.mjs` копирует только `*.html` из корня и жёстко перечисленные `requiredFiles = ["robots.txt","sitemap.xml","favicon.ico","CNAME"]`; `rss.xml` в этот список не входит. На GitHub Pages файл отдаётся `200 application/xml`. Живой Worker вернул `404` с HTML-телом. Это функциональная регрессия на production-домене. Минимальное исправление после одобрения — включить `rss.xml` в `requiredFiles` и проверку сборки, пересобрать и убедиться в наличии файла в `dist/client`. В рамках аудита не применялось.

Сайт-верификационные файлы `/google7650b878060df945.html` и `/yandex_1ffbf852440864db.html` отдаются Worker через `307` на имя без расширения, затем `200`; содержимое совпадает с локальным. Это не 404, хотя первичный `307` нужно учитывать в мониторинге.

Для двоичных файлов получен только `HEAD 200`:

- `/assets/hero-garage.webp` — 105 596 байт, `image/webp`, ETag `"1705b23330857523ca7889b1c8abe11c"`;
- `/assets/og.jpg` — 154 706 байт, `image/jpeg`, ETag `"475fb2a74aebfa6e319f731420863646"`;
- `/favicon.ico` — 16 743 байта, ETag `W/"6145db62a4a72a79c8f46b92fba50b8f"`.

ETag каждого совпал с тем же Worker по `workers.dev`, `Cache-Control` корректный. Полную побайтовую загрузку больших бинарных файлов локальный канал не завершил (обрывы около 22–23 КБ даже при увеличенном таймауте). Range-запрос вернул полный `200`, а не `206`. Поэтому для трёх двоичных файлов прямую проверку локального SHA-256 через production-домен считать завершённой нельзя; это ограничение проверки, а не подтверждённая ошибка Worker. Следует перепроверить из другой сети/на CI и убедиться в полной загрузке изображения браузером.

## 5. Функциональные проверки

Инструментарий: headless Microsoft Edge по CDP, закреплённый через `--host-resolver-rules=MAP bavarian-garage.ru 104.21.30.199`, принудительно HTTP/1.1. Проверялась главная страница; HTML остальных 22 URL проверены отдельно по сети.

Пройдено:

- HTML, `site.css`, `seo.css`, `site.js`, `boot.js`, `analytics.js`, `analytics-config.js` загружены с `200`; шрифты Google Fonts — `200`.
- `window.BG92Analytics.enabled=true`; включена Яндекс.Метрика id `115215580` с webvisor; Google Analytics id пустой и потому отключён. Загружен `mc.yandex.ru/metrika/tag.js?id=115215580`, `window.ym` является функцией, очередь инициализации присутствует. В очередь целей попали `lead_form_submit`, `lead_form_success`, `lead_form_start`, `lead_form_error`.
- Форма: проверка невалидного телефона и VIN, нормализация VIN, обязательные поля работали. При подменённом `fetch` (реальная заявка **не отправлялась**) успешный сценарий показал `form-message is-visible success`, сбросил поля, вернул кнопку; ошибка отправки показала класс `error` и телефонную ссылку `tel:+79786835691`. Сформирован POST на `https://formspree.io/f/xdaqqnlz` с `Accept: application/json`.
- Карта: до клика iframe не имеет `src`, `hidden=true`; после нажатия на постер `map-wrap is-loaded`, iframe видим, запрос на `yandex.ru/map-widget` ушёл.

Единственная ошибка в HTTP/1.1-прогоне — CSP-блокировка внедрённого Cloudflare beacon, описанная выше.

Отдельно при стандартном HTTP/2 headless Edge один раз получил `net::ERR_CONNECTION_CLOSED` для `/assets/seo.css`, `/assets/hero-garage.webp`, `/assets/boot.js`; повтор с принудительным HTTP/1.1 прошёл без этих ошибок. Причина не локализована: это может быть особенность локального сетевого пути/HTTP-2, а не дефект Worker; на момент отчёта однозначно классифицировать нельзя. Перед снятием Pages нужен повторный браузерный прогон из независимой сети/через CI.

## 6. Права доступа и чего не хватает

### GitHub

`gh` авторизован как `NikolayBDC`, имеет scopes `gist`, `read:org`, `repo`, `workflow`; права администратора репозитория есть. Ограничение по GitHub для аудита репозитория и документации не выявлено. Pages намеренно не выключались.

### Cloudflare

Токен Wrangler OAuth привязан к аккаунту `nikolai040206@gmail.com`; доступны чтение зоны/Worker, Custom Domains, routes, settings и запись Worker-скриптов. Успешно работают, в частности, `GET /zones`, `/workers/domains`, `/workers/routes`, `/workers/scripts/bg92/settings`, `/workers/scripts/bg92/deployments`.

Зафиксированные отказы:

| API | HTTP | Ответ |
|---|---:|---|
| `/zones/<zone>/dns_records?per_page=100` | 403 | `code=10000 Authentication error` |
| `/zones/<zone>/settings/always_use_https` | 403 | `code=10000` |
| `/zones/<zone>/settings/automatic_https_rewrites` | 403 | `code=10000` |
| `/zones/<zone>/settings/ssl` | 403 | `code=9109 Unauthorized to access requested resource` |

Следовательно, текущий вход **не даёт** прочитать/изменить DNS-записи и настройки HTTPS/TLS зоны. Не требуется создавать новый токен «вслепую»; владелец должен сам выдать минимальные права либо выполнить соответствующие действия в Cloudflare Dashboard. Ориентир по правам для отдельного scoped API token Cloudflare: для аудита/бэкапа — Zone:Read + DNS:Read; для изменения и отката DNS — DNS:Edit; для Always Use HTTPS/Automatic HTTPS Rewrites и TLS-политик — Zone Settings:Read/Edit и SSL/TLS:Read/Edit в нужной комбинации; Worker routes/scripts изменения — Workers Scripts:Edit / Workers Routes:Edit. Учётные данные в отчёт не попадают.

Без DNS:Read нельзя даже выгрузить реальный набор записей для точечного отката, а без DNS:Edit — выполнить его через API. Альтернатива владельца — экспортировать зону через Dashboard (Import/Export) и внести изменения вручную. Создание новых платных ресурсов не требуется; план зоны остаётся Free.

## 7. Риски

### Критические

1. **HTTP не принудительно переводится в HTTPS.** Возможны открытые HTTP-сессии и небезопасная цепочка `www`. Нужно включить Always Use HTTPS на зоне (владелец/права) и/или добавить в Worker явный перевод `http` → `https` с `308` до канонизации `www`. После изменения — повторить запросы без `--location` и проверить итоговую цепочку.
2. **Два активных источника контента.** GitHub Pages остаётся включённым, а свежий DNS уже отправляет на Worker. Это обязательно для отката, но пока состояние не завершено: часть клиентов использует старый кэш и видит Pages/ошибки сертификата `www`. Нужно держать это под мониторингом до истечения TTL и подтверждения стабильности.
3. **Нет возможности гарантировать DNS-откат.** API не читает DNS-записи. До дальнейших действий нужен экспорт зоны/права.

### Высокие

4. **Beacon внедряется, но блокируется CSP на 22/22 страницах.** Решить: отключить автоматическое внедрение Cloudflare Web Analytics для зоны либо согласовать расширение CSP; не отключать существующие Метрику/GA и не ослаблять политику без решения владельца.
5. **RSS 404 на Worker.** Причина в белом списке `scripts/build-static.mjs`; на Pages работает. Исправление минимально, но требует нового билда/деплоя после одобрения.
6. **Недостаточный доступ к Cloudflare API.** Без него нельзя менять настройки зоны, читать DNS и выполнять штатный откат.

### Средние / ограничения

7. Переходы `.html` → URL без расширения (`307`) для 21 страницы — штатное поведение Assets, но нужно отслеживать в мониторинге, чтобы не принять за ошибку.
8. Локальная сеть медленно/нестабильно отдаёт большие несжатые бинарные ответы. Три двоичных ассета проверены только по заголовкам/ETag; требуется повторная полная проверка из другой сети или CI.
9. HTTP/2-прогон браузера один раз дал обрывы трёх статических ресурсов, HTTP/1.1 — нет. Нужен независимый повторный прогон, прежде чем считать функциональность полностью подтверждённой.
10. Реальная доставка заявки Formspree не проверялась, чтобы не создавать тестовый лид; проверены валидация и оба UI-сценария с mock-fetch.

## 8. Рекомендуемый безопасный план завершения

**Фаза 0. Заморозить изменения и сделать резервные копии (до любых правок).**

- Владелец экспортирует DNS-зону (BIND/zone file) или выдаёт ограниченный токен с DNS:Read; отдельно фиксируются TTL, proxied-статус, A/AAAA/CNAME/MX/TXT и любые не-веб записи. Не удалять и не менять записи без сравнения с экспортом.
- Зафиксировать текущий Worker deployment `d90fc66b…`/version `7e3c5195…` как точку Worker-отката; сохранить текущие Custom Domains и их ID.
- Не отключать GitHub Pages и не удалять Pages-сборку. Убедиться, что произвольные изменения DNS не затронут почту/верификации.

**Фаза 1. Устранить критические дефекты Worker (после одобрения).**

- Добавить HTTPS-нормализацию (или включить Always Use HTTPS после получения прав), проверить обе схемы для apex/www.
- Принять решение по Cloudflare beacon: выключить auto-injection либо точечно разрешить его в CSP (с проверкой `script-src` и `connect-src`).
- После одобрения добавить `rss.xml` в `requiredFiles` `scripts/build-static.mjs`, пересобрать, проверить `dist/client/rss.xml`, `npm run check`, `npm run check:worker`, выполнить тесты.
- Деплой делать через штатный путь репозитория/автодеплой; перед push желательно иметь возможность откатить Worker version.

**Фаза 2. Повторная приёмка на production.**

- Через независимую сеть/CI проверить 22 sitemap URL (`200`), 404, HTTPS/HTTP-цепочки, все заголовки, отсутствие CSP-ошибок, RSS, все ассеты включая побайтовую загрузку изображений, работу форм/карты/аналитики в браузере.
- Мониторить 24–72 часа (или согласованный период), учитывая TTL DNS 300 с и старые кэши. Только после стабильных проверок отключать GitHub Pages. Даже после отключения Pages оставить его историю/артефакты для возможного возврата.

**Фаза 3. Документальное завершение.**

- Зафиксировать итоговую архитектуру, фактические DNS-записи, версии Worker/Pages, дату отключения Pages и результаты приёмки. Добавить повторяемую проверку (CI-скрипт), чтобы RSS/HTTPS/заголовки/ассеты проверялись при каждом деплое.

## 9. План отката

### Немедленный откат Worker-кода при неудачном будущем деплое

- Владелец откатывает `bg92` на предыдущую проверенную версию через Cloudflare Dashboard/API (**текущая версия для отката до новых правок:** deployment `d90fc66b-ce96-4fe6-b1ac-1a72a8c1297f`, version `7e3c5195-bb18-46fa-8dd2-13af1fd6671a`).
- GitHub Pages при этом остаётся включённым.

### Возврат на GitHub Pages

- Предусловие: иметь экспортированные DNS-записи исходного состояния и права DNS:Edit (или владелец делает вручную в Dashboard).
- Вернуть исходные apex/www записи (для проверки использовать экспорт, а не догадки): типичный ориентир — исходные A/AAAA для apex и CNAME `www` → `<username>.github.io`; **подставлять их можно только после сверки с экспортом**.
- После смены DNS дождаться TTL 300 с и проверить apex/www по HTTPS; Pages уже обслуживает предыдущий релиз.
- Важно: просто удалить Custom Domains, оставив DNS в Cloudflare на старых проксированных записях, не является откатом и может привести к недоступности. Сначала нужно понимать текущие записи/источник.

## 10. Что фактически изменено в рамках аудита

- Production (DNS, Cloudflare settings/routes/Worker script, GitHub Pages, код сайта) — **без изменений**.
- Локально созданы только вспомогательные read-only скрипты/логи аудита в `.local/bg92-migration-audit`: `cf-read.mjs`, `verify-worker.mjs`, отчёты `worker-url-audit.json`, `functional-live.json`, `functional-live-http2.json`, снимки ответов.
- В репозиторий добавлен только этот отчёт; он не влияет на dist/Worker/Pages.
- Временный каталог `.wrangler/` (кэш изучения) не является частью исходников и не должен попадать в коммит.

## 11. Воспроизводимость проверок

Все проверки выполнены для текущего HEAD `678a2ee`; дата снимка — 19.12.2026, 20:30–20:42 UTC. Перед итогом:

- `npm run check` → `Static checks passed: 23 HTML files, 792 local references, 22 production links, strict CSP and externalized scripts`;
- `npm run check:worker` → `Worker checks passed: headers, strict CSP, cache policy, redirect and branded 404`;
- HTTP(request) проверка: 22 sitemap URL, 22/22 итоговых `200`, 22/22 оболочек/заголовков; 22/22 отличий только внедрённый beacon; 1/22 отсутствующий RSS;
- HTTP браузер: главная, формы (mock), карта, Метрика, Яндекс.Карты iframe, шрифты, 6 текстовых ассетов главной;
- GET HTTPS через `curl --resolve ... 104.21.30.199`; публичный DNS — DoH Cloudflare и Google.

Ограничения: проверки Worker через API/curl отражают состояние edge на момент снимка; исторические DNS-кэши у пользователей могут давать другой результат до истечения TTL. Для окончательного вывода о миграции требуется повторить приёмку после устранения дефектов и из независимой сети.
