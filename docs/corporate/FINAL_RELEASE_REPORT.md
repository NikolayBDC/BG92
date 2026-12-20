# BG92 — финальный релиз корпоративной версии: отчёт

- Дата: 20.12.2026
- Публичный сайт: https://bavarian-garage.ru/
- Ветка: `codex/bg92-corporate-phase1` → `origin/codex/bg92-corporate-phase1`
- Код релиза: `83df485ec40c64f6d4b2d07de445dfcacdd5cd80` — `feat: polish corporate release and update Telegram contacts`
- Исходный архив: `C:\Users\BG92\Desktop\BG92-main.zip` — не изменялся; SHA-256 `682A4B1338A2DC8CB97AD02867FFF652DB0682EA36CEEE3D49B779415092E175`.

## 1. Итог

Корпоративная версия сайта опубликована в Cloudflare Worker `bg92` и независимо проверена в production. Изменения касаются финальной подачи и контактов; архитектура статического сайта, генераторы, формы, аналитика и прежние URL сохранены.

- **Worker-версия:** `cb0996a1-bc4c-4481-b446-f390e76cb496`, создана `2026-12-20T00:02:05.157Z`.
- **Deployment ID:** `ecea576d-c109-4770-bf12-5c79181d100c`, создан `2026-12-20T00:02:06.177Z`, 100% трафика.
- **GitHub Actions:** run `50557854909` — оба job `success`; артефакт `production-verification-50557854909` (id `17337409034`), `failures: []`.
- **Локальная проверка релиза:** `npm run check` — успех; Edge/CDP-регрессия — 240 проверок страниц/ширин, 0 нарушений переполнения, 0 ошибок браузера.

## 2. Что изменено в релизной полировке

### 2.1. Палитра и акценты

В `assets/corporate.css` добавлен и применён финальный слой «graphite, brushed steel and restrained oxblood»:

- фон `#0e1012`, поверхности `#15181b` / `#1b1f23`, основной текст `#f0efeb`, вторичный `#a3a9af`;
- основной красный приглушён до `#9a3d49`, бордовые акценты — `#a6505b` / `#d2a8ad`, металлический акцент — `#b4bdc7`;
- карточки направлений больше не раскрашены в яркие синие/фиолетовые/красные тона: единый графитовый стиль, локализованный приглушённый акцент оставлен только у динамики (чип-тюнинг);
- внутренние страницы услуг, подвалы, формулировки и CTA приведены к одной спокойной палитре;
- геометрия, типографика Unbounded/Manrope, сетки, фотографии и все прежние контентные блоки сохранены.

### 2.2. Telegram: личный контакт и официальный канал разделены

- специалист — **Nikolay BDC**, `@Nikolay_BDC` → https://t.me/Nikolay_BDC;
- официальный канал **BG92 BMW — Telegram**, `@BavarianGarage92BMW` → https://t.me/BavarianGarage92BMW;
- `scripts/seo/render.mjs`: обновлены константы, ссылки в общей шапке CTA/подвале, блоке заявки и сервисных hero/final CTA; добавлена отдельная карточка канала в `leadSection()`;
- вручную обновлены `index.html`, `about.html`, `privacy.html`, `404.html`; после изменений шаблонов и данных выполнена регенерация `npm run seo:generate`;
- в видимых контактах, подвале, карточках канала и `sameAs` JSON-LD (главная и `about.html`) используются новые адреса; старый `@NikolayBDC` в актуальных страницах больше не встречается;
- восстановлен контент `404.html` (страница присутствует в сборке), без изменения назначения HTTP-статуса.

### 2.3. Сезонное приветствие

- добавлен `assets/seasonal.js` (без inline-кода и без новых зависимостей, совместим со strict CSP);
- на дату Москвы в диапазоне **20.12.2026–11.01.2027 включительно** добавляет в шапку бейдж `Season’s Greetings · 2027` и в подвал — строку `Season’s Greetings · 2027 / С НАСТУПАЮЩИМ НОВЫМ ГОДОМ`;
- по умолчанию `SEASON.enabled = true`; отключение — изменить `enabled` на `false` или сроки в `assets/seasonal.js`. Вне периода скрипт ничего не добавляет;
- на мобильном бейдж шапки скрыт, чтобы не перегружать компактную шапку; поздравление в подвале остаётся;
- бейдж показывается в шапке только на 821–1160 px и от 1400 px: там, где видна горизонтальная навигация (1161–1399 px), он скрыт, поэтому CTA `Обсудить задачу` не переносится.

### 2.4. Основные файлы

- исходники: `assets/corporate.css`, `assets/seasonal.js`, `scripts/seo/render.mjs`, `assets/site.js`, `README.md`, `docs/seo/SEMANTIC_CORE.md`, `docs/corporate/PHASE1_IMPLEMENTATION.md`;
- ручные страницы: `index.html`, `about.html`, `privacy.html`, `404.html`;
- регенерированные: `diagnostic.html`, `coding.html`, `fdl-coding.html`, `vo-coding.html`, `bmw-programming.html`, `carplay.html`, `chiptuning.html`, `retrofit.html`, `remote.html`, `blog.html`, 10 страниц `blog/*.html`, `rss.xml`, `sitemap.xml`;
- `dist/client/**` — собранная статика;
- этот отчёт: `docs/corporate/FINAL_RELEASE_REPORT.md` и копия `BG92_CORPORATE_RELEASE_REPORT.md` в корне рабочей области.

Итого коммит `83df485`: 54 файла, +888 / −124 строк. Сторонние npm-зависимости не добавлялись.

## 3. Проверки до публикации

| Проверка | Результат |
| --- | --- |
| `npm run seo:generate` | шаблоны/страницы/ленты регенерированы |
| `npm run build` | `16 root HTML + 10 blog pages + 5 root files + assets + worker` |
| `npm run check` | 23 HTML, 1046 локальных ссылок, 22 production-ссылки, strict CSP, внешние скрипты; Worker: headers, CSP, cache policy, gzip HTML, redirect, branded 404 — успех |
| JSON-LD (dist) | 26 HTML-файлов, 23 JSON-LD блока, ошибок парсинга 0 |
| Telegram-ссылки | новые ссылки на всех содержательных 24 страницах; старый handle — 0 вхождений |
| Edge/CDP `probe-corp.mjs` | 24 страницы × 10 ширин (320–1920): 240 строк, 0 переполнений, 0 ошибок браузера; меню, форма `?service=diagnostic`, FAQ-аккордеон работают |
| Граничные ширины шапки | 18 ширин от 320 до 1920: scrollWidth шапки равен clientWidth; бейдж не сжимает CTA на 1280/1366 |
| Визуальная регрессия | просмотрены 1440/1280/1024/768/390/320: hero, about, услуги, журнал, 404, контактные блоки, карточки канала, подвал, открытое меню |

Скриншоты финального прогона и JSON находятся в `.local/bg92-corp-audit/screenshots-release/`, `.local/bg92-corp-audit/probe-release.json`, `.local/bg92-corp-audit/release-boundary.json` (временные материалы вне публикации).

## 4. Публикация и независимая production-проверка

1. Коммит `83df485` отправлен в `origin/codex/bg92-corporate-phase1`; remote SHA совпал с локальным.
2. Deploy: `npx --yes wrangler@4.81.0 deploy --config wrangler.jsonc` из `.local/bg92-repo-audit/stage`; загружено 30 изменённых assets, Worker `bg92` задеплоен.
3. Производственная страница через Cloudflare edge (пин `188.114.96.0`, `188.114.97.0` по актуальному DoH, а также `104.21.30.199`) вернула 200, `contentEncoding: gzip`, `CF-Cache-Status: HIT`; в HTML присутствуют новый H1, `t.me/Nikolay_BDC`, `t.me/BavarianGarage92BMW`, `assets/seasonal.js`; старый handle отсутствует. `assets/seasonal.js` через edge совпадает с локальной сборкой по SHA-256.
4. GitHub Actions `Verify BG92` run `50557854909` выполнен на `83df485`:
   - `Build and offline checks` — success;
   - `Deployed production checks` — success;
   - artifact `production-verification-50557854909` (id `17337409034`, digest `sha256:7853495485451775375489dd45bb7477790f358b2da84b505ba0e228caecbf7f`).
5. Отчёт CI (скачан заново из artifact API): `checkedAt=2026-12-20T00:11:40.729Z`, `edgePinned=false` (независимая сеть GitHub), `failures=[]`;
   - 23/23 HTML: status 200, gzip, `matchesLocal=true`, без RUM beacon, CSP `default-src 'self'`, HSTS, nosniff, DENY, no-transform;
   - 15/15 assets: status 200, `sameHash=true` по SHA-256 (включая новый `seasonal.js`, `corporate.css`, `site.js`, шрифты/картинки/ленты);
   - 6/6 redirects: HTTP/HTTPS apex и www → `https://bavarian-garage.ru/` (308 → 200);
   - RSS, sitemap, `robots.txt`, favicon и брендированная 404 (корректный HTML/тип) проверены; ошибок нет.

### Сетевое примечание

Локальный DNS/маршрут в этой среде мог ещё отдавать GitHub Pages (ответ `Server: GitHub.com`) или обрывать скачивание крупных WebP около 20–23 КБ; прямой локальный `npm run verify:production` поэтому не завершил проверку ассетов. Это не дефект сайта: DoH Cloudflare возвращал актуальные адреса Cloudflare, через них получена новая версия, а независимый CI полностью прошёл SHA-проверку всех файлов. Для локального детерминированного повтора используйте `BG92_EDGE_IP=<актуальный Cloudflare IP>`.

## 5. Резервная точка и откат

- **Cloudflare-версия до релиза:** `ddadbcef-2dea-44a5-bc48-ff1fa280b58f` (создана `2026-12-19T21:36:26.100Z`).
- Git-тег фактической pre-corporate кодовой базы production: `production-pre-corporate-release-2026-12-20` → `8f075de`.
- Git-тег предрелизной подготовки (уже с корпоративным этапом, без финальной полировки): `release-pre-polish-2026-12-20` → `7847bd7`.
- Быстрый откат Worker на прежнюю версию:

  ```powershell
  cd .local\bg92-repo-audit\stage
  npx --yes wrangler@4.81.0 rollback ddadbcef-2dea-44a5-bc48-ff1fa280b58f --config wrangler.jsonc --yes --message "BG92 rollback to pre-release"
  ```

- Прежний production HTML до релиза отдавался с `Server: cloudflare`/CSP и старым hero; часть снимка из-за локального обрыва не скачана полностью. Решающая точка возврата — версия Worker выше, а не локальный файл.
- Журналы: `.local/bg92-release-evidence/deploy.log`, `deploy-status-after.txt`, `deployments.json`, `production-rollback-point.txt`, `ci-artifact/production-verification.json`.

## 6. Границы и что осталось владельцу

- Реальная тестовая заявка через Formspree в этом релизе не отправлялась — доставка и уведомления требуют приёмочной проверки владельцем.
- Счётчик Яндекс Метрики `115215580`, Вебвизор, Google Analytics ID (намеренно пуст) и разметка событий не менялись.
- DNS, SSL, Custom Domains, маршруты Cloudflare, GitHub Pages настройки не изменялись; legacy GitHub Pages остаётся включённым как резерв по прежнему решению.
- Новые фотографии, отзывы, кейсы, цены или гарантии не добавлялись; тексты опираются на подтверждённые данные проекта.
- Юридическую редакцию политики конфиденциальности и реквизиты оператора по-прежнему стоит согласовать с владельцем.
- Автоматические проверки не заменяют визуальную приёмку на реальном устройстве владельца; скриншоты Edge/CDP и production CI являются техническим подтверждением.
