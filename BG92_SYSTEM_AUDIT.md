# BG92_SYSTEM_AUDIT.md — системный аудит инфраструктуры и публикации

**Дата проверки:** 19.12.2026, 23:03–23:12 MSK (20:03–20:12 UTC).  
**Рабочая копия:** отдельный клон BG92 в `.local/bg92-repo-audit/stage`; исходный архив и исходный каталог не изменялись.  
**Основной коммит этого цикла:** `87c9e666c28f1c2b823c2487937de24b49307205` (`docs: add system audit and record actual publication topology`).

## Краткий вывод

Сайт доступен, собран и синхронизирован с `main`: все 22 URL из sitemap отвечают 200, побайтно совпадают с локальными файлами; GitHub Pages собирает `main` автоматически. Сборка и полный `npm run check` проходят. Исходники, зависимости и генератор полны; внешних npm-зависимостей нет.

**Критическое расхождение:** боевой домен `bavarian-garage.ru` сейчас обслуживает GitHub Pages, а не Cloudflare Worker `bg92`. Worker развёрнут и работает на `workers.dev`, но в `wrangler.jsonc` нет маршрутов/Custom Domains, и на основном домене нет его CSP, HSTS и остальных заголовков. Часть выводов предыдущего аудита о CSP, кеше и 404 верна для конфигурации Worker и Workers.dev, но не для того, что получают посетители основного домена.

Безопасное исправление в этом цикле: включён `https_enforced` для GitHub Pages; после этого `www` получил валидный сертификат и перенаправляет на apex по HTTPS. Документация приведена в соответствие с фактами. Изменение DNS/маршрутов Worker не выполнялось — по условию задачи оно требует отдельного согласия. Обычный HTTP на apex всё ещё отдаёт 200: настройка GitHub Pages не изменила поведение проксированного запроса, а OAuth Wrangler не имеет прав на изменение настроек зоны.

## 1. Инвентаризация

| Компонент | Состояние на 23:05 MSK |
|---|---|
| Локальный репозиторий | `main`, рабочее дерево чистое до правок этого цикла; `HEAD` = `6130d609b3a852ece379207d49a84a86b196ac04`; remote `origin` — `https://github.com/NikolayBDC/BG92.git`; тег исходного состояния `pre-audit-20261219` существует локально. |
| GitHub | Репозиторий `NikolayBDC/BG92` публичный, default branch `main`, права текущего пользователя — `ADMIN`. `gh` авторизован как `NikolayBDC` (keyring, HTTPS, автоматическое обновление токена). |
| GitHub Actions | Единственный workflow — `pages-build-deployment` (id `326283375`), active. Последний запуск `50528779116` на `6130d60`: completed/success. Сборка Pages `1482977630`: built, commit `6130d60`. Workflow сборки Worker в репозитории нет. |
| GitHub Pages | `status: built`, `build_type: legacy`, source `main` /, `CNAME: bavarian-garage.ru`, `custom_404: true`. `https_enforced` до цикла был `false`, после изменения — `true`. Сертификат apex был approved, `expires_at: 2027-02-08`. После push `424a6a9` сборка `424a6a9e8c47654cd31a5cd528e6348b8c2dbbfa` завершилась `built` в 20:13:26 UTC; run `50534344703` — success. |
| Cloudflare / Wrangler | CLI 4.176.0, OAuth авторизован, аккаунт `Nikolai040206@gmail.com's Account` (id `e6ef19f174d2c2e3ce65722609cb4323`). Worker `bg92`. На момент первой инвентаризации `wrangler deployments status`: версия `8b7f2154-cfe4-42d2-a4e7-eac2e397f17f` (100%), deployment `d3feb7d7-6375-4a1d-9a3c-d2642dc6dc93`, created `2026-12-19T19:19:05.222654Z`; всего было 6 deployment. После push `424a6a9` появился седьмой deployment `b9509cb3-1e51-46e3-b8fe-fb1170febbfe`, created `2026-12-19T20:13:13.48029Z`, source `wrangler` (100%). |
| Конфигурация Worker | `wrangler.jsonc`: `name: bg92`, `main: ./dist/server/index.js`, `compatibility_date: 2026-12-19`, assets `./dist/client`/`ASSETS`, `run_worker_first: true`, observability enabled. Полей `routes` и `custom_domains` нет. |
| DNS и TLS | Публичный apex и `www` резолвятся в Cloudflare (`104.21.30.199`, `172.67.173.147` и др.). До правки: apex-сертификат валиден (Let's Encrypt, SAN только apex), `www` — ошибка `ERR_TLS_CERT_ALTNAME_INVALID` (сертификат `*.github.io`). После включения `https_enforced`: apex валиден, `www` — Google Trust Services, SAN `bavarian-garage.ru`, `www.bavarian-garage.ru`, `*.www.bavarian-garage.ru`, срок до 2027-02-17; `www` по HTTPS отдаёт 308 → `https://bavarian-garage.ru/`. Wrangler OAuth не имеет прав читать DNS-записи и настройки зоны (API 403), поэтому исходные DNS-записи напрямую не проверены. |
| Основной домен | `https://bavarian-garage.ru/` → 200, `Server: GitHub.com`, `Last-Modified` 19:18:20 GMT, SHA-256 HTML `a7a390d5ba0d4f56b908cc23fca763b8bb99ce6e61f66d9264595221771a2526` совпадает с локальным `index.html`. Нет CSP, HSTS, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`. `Cache-Control: max-age=600`. HTTP apex → 200 без редиректа. |
| Worker URL | `https://bg92.nikolai040206.workers.dev/` → 200, `Server: cloudflare`, тот же HTML (SHA-256 совпадает). Есть строгий CSP, HSTS `max-age=31536000`, `nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`, `Cache-Control: no-cache`. Несуществующий путь → 404 с брендированной страницей и CSP. `/remote` → 200, содержимое совпадает с локальным `remote.html`. |
| Документация | README утверждал, что Worker обслуживает основной домен, а деплой идёт из GitHub без ручного Wrangler; отчёт аудита перечислял отсутствующие `_headers` и `_redirects` и оставлял публикацию непроверенной. Исправлено; см. раздел 2. |
| Сборка и тесты | `npm run build` проходит без npm install. `npm run check` проходит полностью. Подробности — раздел 4. |

## 2. Что обнаружено

### Критично — C-01: основной домен не обслуживается Worker

Доказательства: `Server: GitHub.com` и отсутствие security-заголовков на apex; `wrangler.jsonc` без маршрутов; `wrangler deployments` содержит только версию Worker, доступную на `workers.dev`; GitHub Pages активен, его последняя сборка соответствует `HEAD`. В результате посетители основного домена не получают CSP, HSTS, защиту от кликджекинга, `no-cache` для HTML, обработку 404 и редирект Worker. Страница работает и HTML совпадает, но security-модель предыдущего аудита фактически не применяется к боевому домену.

**Статус:** не исправлено; нужно отдельное согласие на изменение DNS/Custom Domains/маршрутов Worker. Рекомендуемый вариант — назначить `bavarian-garage.ru` и `www.bavarian-garage.ru` Custom Domains Worker `bg92` в Cloudflare и убрать конфликтующую привязку GitHub Pages. Альтернатива — оставить GitHub Pages, но тогда нельзя ожидать CSP/HSTS Worker на основном домене.

### Исправлено — H-01: невалидный HTTPS для `www`

До цикла `https://www.bavarian-garage.ru/` завершался ошибкой проверки имени в сертификате (`ERR_TLS_CERT_ALTNAME_INVALID`). После включения `https_enforced` для GitHub Pages (`PUT /repos/NikolayBDC/BG92/pages`, `https_enforced=true`, подтверждено GET) сертификат `www` стал валидным и покрывает apex/`www`, а HTTPS-запрос — 308 на apex. Изменение настройки обратимо, выполнено без изменения кода сайта.

### Открыто — H-02: HTTP apex не перенаправляется на HTTPS

До и после включения `https_enforced` `http://bavarian-garage.ru/` отвечает 200; `http://www` отдаёт 308 на HTTP apex. Включение HTTPS на GitHub Pages не изменило обработку запроса на проксируемом apex. Wrangler OAuth не может менять настройки зоны Cloudflare (API вернул 403 на `always_use_https` и `ssl`). Нужно включить **Always Use HTTPS** для зоны в Cloudflare или перевести apex на Worker с его политикой; оба действия требуют прав/согласия и в этом цикле не выполнялись.

### Подтверждено наблюдением — M-01: после push обновляются оба контура

После push `6130d60` в 19:17:37 UTC Cloudflare показывает новые deployment в 19:17:35, 19:18:18, 19:19:05 UTC. После следующего push `424a6a9` (Pages build создан в 20:12:37 UTC) `wrangler deployments` показывает ровно один новый deployment в 20:13:13 UTC. Два последовательных push оба привели к обновлению Worker, поэтому автоматическая цепочка публикации фактически работает. При этом в Git-репозитории есть только workflow GitHub Pages, а `wrangler deployments` помечает источник как `wrangler`/`deployment`; конкретный механизм Cloudflare↔GitHub из CLI не виден и требует подтверждения в Cloudflare Dashboard. Ручной `wrangler deploy` в этом цикле не запускался.

### Низкий приоритет / ограничения проверки

- Ветка `main` не защищена; Dependabot security updates выключены. Внешних зависимостей нет, поэтому риск по цепочке поставок низкий. Включать protection/PR-flow без решения владельца не стал: это изменило бы текущий процесс прямой публикации.
- Из текущей сети ответы `workers.dev` иногда обрывались по тайм-ауту (в частности `favicon.ico`), тогда как повторы через curl для HTML/CSS были успешны, а содержимое совпадало. Это не доказывает дефект Worker; независимую проверку из другой сети стоит выполнить после маршрутизации домена.
- Реальная тестовая заявка Formspree не отправлялась. Настройки счётчика Метрики/Вебвизора и факт получения целей в кабинете Яндекса требуют ручной проверки владельцем; фиктивных данных не создавалось.

## 3. Что изменено

1. **Настройка GitHub Pages:** включён `https_enforced=true`; проверено, что `www` получил валидный сертификат и HTTPS-редирект. Код сайта и DNS при этом не менялись.
2. **README.md:** исправлены утверждения о Worker как владельце домена и об автоматическом деплое; добавлена ссылка на этот отчёт и описание фактических двух контуров публикации.
3. **docs/AUDIT_REPORT.md:** добавлено уточнение о фактической публикации; удалены несуществующие `_headers` и `_redirects`; обновлён раздел ограничений.
4. **BG92_SYSTEM_AUDIT.md:** добавлен этот отчёт.
5. Исходные HTML/CSS/JS/Worker, сгенерированные страницы, `dist`, зависимости и история Git не переписывались; принудительного push, изменения DNS, маршрутов Worker, удаления файлов и платных ресурсов не было.

## 4. Что проверено и результаты тестов

- `npm run build` → `Static site built: 15 root HTML pages + 10 blog pages + 4 root files + assets + worker`.
- `npm run check` → `Static checks passed: 23 HTML files, 792 local references, 22 production links, strict CSP and externalized scripts`; `Worker checks passed: headers, strict CSP, cache policy, redirect and branded 404`.
- GitHub: `gh auth status`, `gh repo view`, `gh api .../commits/main`, `gh run list`, `gh workflow list`, `gh api .../pages`, `gh api .../pages/builds/latest`; состояния приведены в разделе 1.
- Cloudflare: `npx wrangler whoami`, `wrangler deployments list --name bg92 --json`, `wrangler deployments status --name bg92 --json`; версии, количество и время до/после push указаны выше. После публикации `424a6a9` активна версия `b9509cb3-1e51-46e3-b8fe-fb1170febbfe`.
- Production: 22/22 URL из `sitemap.xml` — HTTP 200, тело побайтно равно соответствующему локальному файлу. Дополнительно 200 и побайтное совпадение: `robots.txt`, `rss.xml`, `assets/hero-garage.webp` (105 596 B), `assets/og.jpg` (154 706 B), `assets/site.css` (34 101 B), `assets/site.js` (11 254 B), `assets/analytics.js` (4 834 B), `assets/analytics-config.js` (829 B), `favicon.ico` (16 743 B), оба файла верификации поисковиков. `robots.txt` разрешает обход и указывает sitemap на apex.
- 404 основного домена: HTTP 404, заголовок `Страница не найдена — Bavarian Garage 92`; Worker 404: HTTP 404 + CSP.
- TLS: проверены цепочка/имя через Node TLS и `curl`; результаты для apex, `www`, `workers.dev` — в разделе 1.
- Итоговый повтор `npm run check` после правок и коммита — см. статус ниже.

## 5. Git-коммит

Основной коммит этого цикла: `87c9e666c28f1c2b823c2487937de24b49307205` — исправление документации и системный отчёт. Он не меняет исполняемый код сайта. Последующий docs-only коммит фиксирует хеш в самом отчёте; оба коммита отправляются fast-forward в `origin/main` без force push. Состояние `HEAD`, remote и публикации после push проверяется отдельно.

## 6. Статус публикации

На момент первой инвентаризации `origin/main` и последняя успешная сборка GitHub Pages соответствовали `6130d609b3a852ece379207d49a84a86b196ac04`; все 22 страницы sitemap и ключевые ассеты совпадали с ним. Cloudflare Worker с той же статикой развёрнут на `workers.dev` (тогда версия `8b7f2154-cfe4-42d2-a4e7-eac2e397f17f`), но не на apex. Основной коммит этого цикла `87c9e66` и фиксирующий хеш docs-only коммит `424a6a9e8c47654cd31a5cd528e6348b8c2dbbfa` отправлены fast-forward в `origin/main`. GitHub Pages пересобрал `424a6a9` успешно, Cloudflare развернул `b9509cb3-1e51-46e3-b8fe-fb1170febbfe`; runtime-файлы сайта не изменились. Последний docs-only коммит с этой финальной сверкой запускает такую же обычную публикацию.

## 7. Что осталось и что требуется от владельца

1. **Отдельное согласие и доступ:** выбрать, должен ли apex обслуживаться Cloudflare Worker. Для рекомендуемого переключения нужны права на DNS/Custom Domains/маршруты Worker (текущий OAuth Wrangler не читает DNS-записи зоны и не имеет доступа к настройкам зоны). Без согласия маршрутизация не менялась.
2. **HTTP→HTTPS на apex:** включить Always Use HTTPS в Cloudflare либо завершить переключение на Worker; после этого проверить 301/308, HSTS и отсутствие смешанного контента.
3. **Cloudflare Dashboard:** подтвердить, что фактически работающий GitHub→Cloudflare авто-деплой настроен намеренно; при необходимости защитить ветку и прямые ручные деплои.
4. **Владелец/бизнес:** проверить получение одной тестовой заявки Formspree, настройки целей Вебвизора/Метрики, юридический текст политики и необходимость cookie-баннера. Это не технические дефекты сборки; тестовые заявки и персональные данные без согласия не создавались.
5. **После переключения:** повторить production-проверку CSP/заголовков/404/`www`/SSL и, при желании, независимо проверить доступность `workers.dev` из внешней сети.

**Дополнительные ресурсы:** новых платных сервисов, npm-зависимостей, подписок или увеличения тарифа не потребовалось; все действия выполнены существующими инструментами. Единственное изменение вне Git — включение уже доступной настройки GitHub Pages `https_enforced`.
