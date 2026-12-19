# 01. Инвентаризация инфраструктуры

**Срез:** 20.12.2026, 00:40–00:57 МСК (19.12.2026, 21:40–21:57 UTC).
**Рабочая копия:** `.local/bg92-repo-audit/stage`, ветка `codex/bg92-cloudflare-migration`.
**Последний проверенный коммит кода:** `8f075de`; последующий коммит — только документация.

## Репозиторий и сборка

| Компонент | Фактическое состояние |
|---|---|
| GitHub | `NikolayBDC/BG92`, публичный, `main`; рабочая ветка миграции отделена от `main` |
| Исходная точка | тег `pre-audit-20261219` → `835e51fed22089ecd041f804c981d46c96e613e1` |
| Стек | статический HTML/CSS/JS; генератор `scripts/seo/*.mjs`; Cloudflare Worker; внешних npm-зависимостей нет |
| Сборка | `npm run seo:generate`, `npm run build`, `npm run check`; дополнительные проверки `npm run verify:production` и GitHub Actions |
| Результат сборки | `dist/client` — статика; `dist/server/index.js` — Worker; оба каталога отслеживаются Git |
| Исходники | корневые HTML, `assets/`, `scripts/`, `worker/`, `wrangler.jsonc`; сгенерированные статьи и страницы услуг не редактировать вручную |

## Cloudflare

- Зона `bavarian-garage.ru`, ID `e012c6fcdc19be6f1d7d716603197bc1`, статус `active`, план Free Website; NS `ines.ns.cloudflare.com`, `trace.ns.cloudflare.com`.
- Worker `bg92`, окружение `production`. Развёрнута версия `ddadbcef-2dea-44a5-bc48-ff1fa280b58f`, deployment `339b992d-c4dc-4b19-8126-05ba0f12050d`, создан 19.12.2026 21:36:27 UTC.
- Исходная версия до работ: `7e3c5195-bb18-46fa-8dd2-13af1fd6671a`, deployment `d90fc66b-ce96-4fe6-b1ac-1a72a8c1297f`.
- Оба Custom Domain привязаны к Worker и включены: apex и `www.bavarian-garage.ru`. Маршрутов (`workers/routes`) нет; используются Custom Domains.
- `wrangler.jsonc`: `assets.directory=./dist/client`, binding `ASSETS`, `run_worker_first=true`, `html_handling="none"`, main `./dist/server/index.js`, `compatibility_date=2026-12-19`, observability включена. Платные функции и новые зависимости не добавлялись.
- OAuth Wrangler позволил читать Worker и его deployments и выполнить deploy. **Чтение DNS-записей зоны и настроек SSL/TLS через API отклонено** с `Authentication error`/`Unauthorized` (коды 10000/9109). Поэтому выгрузка DNS и изменение zone settings не выполнялись; это ограничение доступа, а не доказательство отсутствия записей.

## DNS, TLS и источники трафика

- Публичный DNS (Cloudflare DoH): apex и `www` → A `104.21.30.199`, `172.67.173.147`; AAAA Cloudflare. Это адреса Cloudflare, а не GitHub Pages.
- Локальный кэш Windows в начале работ мог возвращать старые адреса GitHub Pages; поэтому детерминированные проверки выполнялись через закреплённый edge IPv4 и/или DoH. DoH и браузер — разные пути, и их ответы следует различать.
- GitHub Pages остаётся включённым: legacy build из `main/`, CNAME `bavarian-garage.ru`, HTTPS enforced. Его последняя сборка на момент отчёта — успешная. Pages не отключался: это резерв на время наблюдения, а не второй канонический ответ публичного DNS.
- Наблюдение: при обычном HTTPS-запросе Worker сейчас отвечает на apex; HTTPS `www` и оба HTTP-варианта отдают `308` на канонический HTTPS apex. Ранее наблюдавшийся TLS-сбой `www` относился к периоду, когда HTTPS enforcement Pages был выключен.

## Доступы и границы

Работа с GitHub велась через уже авторизованный `gh`, с Cloudflare — через локально авторизованный Wrangler OAuth. Секреты, токены и пароль не записывались в отчёт, исходники, коммиты или артефакты. Права на изменение DNS/SSL зоны не предоставлены; ничего в этих разделах не менялось. Публикация Worker выполнена через Wrangler из рабочей копии, без подключения сторонних проектов и без изменения исходного ZIP.

## Связанные артефакты

- Текущая конфигурация: `wrangler.jsonc`, `worker/index.js`, `scripts/verify-production.mjs`, `.github/workflows/verify.yml`.
- Снимок состояния до работ: `BG92_CLOUDFLARE_MIGRATION_REPORT.md` и `BG92_SYSTEM_AUDIT.md` — исторические документы; их начальные разделы не переписывались.
- Машинные доказательства: `.local/bg92-migration-audit/baseline-deployments.json`, `worker-url-audit.json`, `ci-production-verification-fixed/production-verification.json`.
