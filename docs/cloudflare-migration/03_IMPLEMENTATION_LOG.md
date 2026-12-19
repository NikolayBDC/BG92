# 03. Журнал реализации

## Хронология и принятые решения

1. **Снят исходный снимок и зафиксирован тег** `pre-audit-20261219`. Исходный ZIP и первый исторический отчёт не изменялись. Все правки — в отдельной рабочей копии репозитория.
2. **Первый вариант Worker:** добавлены canonical host/origin, HTTPS-редиректы, `html_handling="none"`, изменение маршрута `/`→`/index.html`, RSS в списке ассетов, `no-cache, no-transform` для HTML, усиление CSP без Cloudflare beacon.
3. **Промежуточные ошибки не скрывались.** После `html_handling="none"` корень `/` стал `404`, это исправлено rewrite в Worker. Затем production-пробы показали `404 /rss.xml` и двойное gzip-сжатие: `identity`-запрос к Assets всё ещё возвращал сжатые байты, Worker сжимал их повторно. Диагностический заголовок временно подтвердил причину; в итоговой версии он удалён.
4. **Итоговая политика тела ответа:** Worker читает тело Asset-ответа в `ArrayBuffer`, проверяет gzip-magic (`1f 8b`) и при необходимости сам сжимает `CompressionStream`, после чего выставляет `encodeBody: "manual"`. Это исключает автоматическое повторное сжатие. Проверка закрепляет наличие ровно двух `encodeBody: "manual"` в собранном Worker. Для HTML удаляются `Content-Length`/`ETag`, добавляются `Content-Encoding: gzip` и `Vary: Accept-Encoding`; для уже сжатого тела сжатие не применяется повторно.
5. **Добавлена автоматизация:** единая команда `npm run verify:production`, отчёт JSON, GitHub Actions workflow и artifact. Локальные production-пробы из сети с нестабильным крупным трафиком дополнены независимым запуском CI на GitHub-hosted runner.
6. **Финальные проверки:** CI успешно подтвердил 22 HTML, 13 ассетов, 6 редиректов, RSS, 404 и совпадение байтов. После успешного CI выполнен браузерный функциональный прогон без ошибок. Финальный перечень коммитов и публикаций — в `04` и `09`.

## Изменённые компоненты

| Область | Файлы/результат |
|---|---|
| Worker | `worker/index.js`: безопасные заголовки, redirect policy, root rewrite, branded 404, аккуратное gzip-сжатие; собранный `dist/server/index.js` |
| Конфигурация | `wrangler.jsonc`: assets binding, `html_handling:none`, `run_worker_first:true`; без маршрутов и платных опций |
| Проверки | `scripts/verify-production.mjs` (новый), `scripts/check-worker.mjs`, `scripts/check-static.mjs`, `scripts/build-static.mjs`, `.github/workflows/verify.yml` |
| Сайт/SEO | общие HTML-шаблоны, canonical/analytics, 9 страниц услуг, 10 статей, `blog.html`, `rss.xml`, `sitemap.xml`, `dist/`; генератор `scripts/seo/render.mjs` |
| Производительность | `assets/og.png` заменён на `assets/og.jpg` (1731×909; 1 680 062 → 154 706 байт); ссылки обновлены |
| Аналитика | `assets/analytics.js`, `assets/analytics-config.js`: Метрика 115215580, Webvisor, обезличенные события, исключение полей заявки |
| Документация | этот комплект в `audit/BG92-CLOUDFLARE-FINAL-MIGRATION/`; README рабочей копии обновлён |

Каталог `dist/` — результат `npm run build`, не редактировался вручную. После изменения исходников сначала `seo:generate`, затем build/check. Новых внешних npm-зависимостей нет.

## Безопасность

CSP остаётся строгой: без `'unsafe-inline'` и `'unsafe-eval'` в скриптах; разрешены только нужные Яндекс Карты/Метрика/Formspree/Google Fonts. HTML-ответы не кешируются браузером надолго и не модифицируются Cloudflare (`no-transform`). Cookie/consent-баннер не добавлялся; политика конфиденциальности уже содержит сведения о Метрике/Вебвизоре, но её окончательную юридическую проверку должен выполнить владелец. Секреты в репозиторий не добавлялись.

## Что было отвергнуто или отменено

- Не отключали GitHub Pages: до завершения окна наблюдения это резервная копия для кэшированных DNS-ответов.
- Не меняли DNS и SSL-настройки зоны: API не дал прав; кроме того, не было необходимости менять записи для текущего Worker.
- Не добавляли Cloudflare Web Analytics/beacon и не ослабляли CSP ради него.
- Не публиковали «улучшение Core Web Vitals»: измерены только технические размеры и доступность, не полевые метрики.
- Не выполняли тестовую отправку Formspree с реальными данными.

## Воспроизводимость

```powershell
cd .local\bg92-repo-audit\stage
npm run seo:generate
npm run build
npm run check
npm run verify:production -- --output production-verification.json
```

Локальные артефакты: `.local/bg92-migration-audit/deploy-*.log`, `production-verification-fixed.log`, `ci-production-verification-fixed/production-verification.json`.
