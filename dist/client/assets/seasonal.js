/*
 * BG92 · Новогодний сезон 2027.
 *
 * ЕДИНАЯ КОНФИГУРАЦИЯ СЕЗОНА И АКЦИЙ.
 * Даты — московские календарные дни, оба конца включительно.
 * enabled: false выключает весь сезонный слой: знак, блок и акционные цены.
 *
 * Для акции услуги: enabled: true, укажите согласованные regularPrice и
 * salePrice (числа в рублях), даты и promoLabel. discountPercent не задаётся
 * вручную: скрипт рассчитает его из цен. Пока enabled: false или цены пусты,
 * акционная цена, старая цена и скидка не выводятся.
 */
(() => {
    'use strict';

    const SEASON = {
        enabled: true,
        startsOn: '2026-12-20',
        endsOn: '2027-01-11',
        label: 'NEW YEAR 2027',
        promotions: {
            diagnostic: {
                enabled: false, regularPrice: null, salePrice: null, discountPercent: null,
                startDate: '2026-12-20', endDate: '2027-01-11', promoLabel: 'Новогоднее предложение'
            },
            coding: {
                enabled: false, regularPrice: null, salePrice: null, discountPercent: null,
                startDate: '2026-12-20', endDate: '2027-01-11', promoLabel: 'Новогоднее предложение'
            },
            'fdl-coding': {
                enabled: false, regularPrice: null, salePrice: null, discountPercent: null,
                startDate: '2026-12-20', endDate: '2027-01-11', promoLabel: 'Новогоднее предложение'
            },
            'vo-coding': {
                enabled: false, regularPrice: null, salePrice: null, discountPercent: null,
                startDate: '2026-12-20', endDate: '2027-01-11', promoLabel: 'Новогоднее предложение'
            },
            'bmw-programming': {
                enabled: false, regularPrice: null, salePrice: null, discountPercent: null,
                startDate: '2026-12-20', endDate: '2027-01-11', promoLabel: 'Новогоднее предложение'
            },
            chiptuning: {
                enabled: false, regularPrice: null, salePrice: null, discountPercent: null,
                startDate: '2026-12-20', endDate: '2027-01-11', promoLabel: 'Новогоднее предложение'
            },
            retrofit: {
                enabled: false, regularPrice: null, salePrice: null, discountPercent: null,
                startDate: '2026-12-20', endDate: '2027-01-11', promoLabel: 'Новогоднее предложение'
            },
            carplay: {
                enabled: false, regularPrice: null, salePrice: null, discountPercent: null,
                startDate: '2026-12-20', endDate: '2027-01-11', promoLabel: 'Новогоднее предложение'
            },
            remote: {
                enabled: false, regularPrice: null, salePrice: null, discountPercent: null,
                startDate: '2026-12-20', endDate: '2027-01-11', promoLabel: 'Новогоднее предложение'
            }
        }
    };

    const SVG_NS = 'http://www.w3.org/2000/svg';
    const dayFormatter = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Moscow' });
    const priceFormatter = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 0 });
    const today = dayFormatter.format(new Date());

    const isCalendarDate = value => {
        if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
        const parsed = new Date(`${value}T00:00:00Z`);
        return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
    };

    const windowIncludes = (date, startDate, endDate) =>
        isCalendarDate(date) && isCalendarDate(startDate) && isCalendarDate(endDate) &&
        startDate <= endDate && date >= startDate && date <= endDate;

    const dateText = value => value.split('-').reverse().join('.');
    const periodText = promo => `${dateText(promo.startDate)} — ${dateText(promo.endDate)}`;
    const formatPrice = value => `${priceFormatter.format(value)} ₽`;

    const element = (tag, className, text) => {
        const node = document.createElement(tag);
        if (className) node.className = className;
        if (text !== undefined) node.textContent = text;
        return node;
    };

    const snowflake = className => {
        const svg = document.createElementNS(SVG_NS, 'svg');
        svg.setAttribute('viewBox', '0 0 48 48');
        svg.setAttribute('aria-hidden', 'true');
        svg.setAttribute('focusable', 'false');
        if (className) svg.setAttribute('class', className);
        const group = document.createElementNS(SVG_NS, 'g');
        group.setAttribute('fill', 'none');
        group.setAttribute('stroke', 'currentColor');
        group.setAttribute('stroke-width', '1.35');
        group.setAttribute('stroke-linecap', 'round');
        group.setAttribute('stroke-linejoin', 'round');
        const addPath = (d, parent = group) => {
            const path = document.createElementNS(SVG_NS, 'path');
            path.setAttribute('d', d);
            parent.append(path);
        };
        for (let angle = 0; angle < 360; angle += 60) {
            const arm = document.createElementNS(SVG_NS, 'g');
            arm.setAttribute('transform', `rotate(${angle} 24 24)`);
            addPath('M24 23V5', arm);
            addPath('M19.2 16.7 24 19.5l4.8-2.8M20.5 10.5 24 12.5l3.5-2M24 10V5', arm);
            group.append(arm);
        }
        const center = document.createElementNS(SVG_NS, 'circle');
        center.setAttribute('cx', '24');
        center.setAttribute('cy', '24');
        center.setAttribute('r', '2.1');
        center.setAttribute('fill', 'currentColor');
        center.setAttribute('stroke', 'none');
        svg.append(group, center);
        return svg;
    };

    const normalizePromotion = key => {
        const promo = SEASON.promotions && SEASON.promotions[key];
        if (!promo || promo.enabled !== true) return null;
        const regularPrice = Number(promo.regularPrice);
        const salePrice = Number(promo.salePrice);
        if (!Number.isFinite(regularPrice) || !Number.isFinite(salePrice) ||
            regularPrice <= 0 || salePrice <= 0 || salePrice >= regularPrice) return null;
        if (!windowIncludes(today, promo.startDate, promo.endDate)) return null;
        const discountPercent = Math.round((1 - salePrice / regularPrice) * 100);
        if (discountPercent < 1) return null;
        if (promo.discountPercent !== null && promo.discountPercent !== discountPercent) {
            console.warn(`BG92: discountPercent для «${key}» пересчитан из цен.`);
        }
        promo.discountPercent = discountPercent;
        return {
            key,
            regularPrice,
            salePrice,
            discountPercent,
            startDate: promo.startDate,
            endDate: promo.endDate,
            promoLabel: typeof promo.promoLabel === 'string' && promo.promoLabel.trim() ?
                promo.promoLabel.trim() : 'Новогоднее предложение'
        };
    };

    if (!SEASON.enabled || !windowIncludes(today, SEASON.startsOn, SEASON.endsOn)) return;
    if (!isCalendarDate(today)) return;

    const promotionKeys = Object.keys(SEASON.promotions || {});
    const activePromotions = promotionKeys.map(normalizePromotion).filter(Boolean);
    document.documentElement.classList.add('is-season');
    document.documentElement.dataset.season = '2027';

    const priceBlock = promo => {
        const box = element('span', 'ny-price');
        const oldPrice = element('span', 'ny-price-old');
        const oldCaption = element('span', 'ny-price-caption', 'Старая цена');
        const struck = element('del', 'ny-price-strike', formatPrice(promo.regularPrice));
        struck.dateTime = promo.startDate;
        oldPrice.append(oldCaption, struck);

        const newPrice = element('span', 'ny-price-new');
        newPrice.append(
            element('span', 'ny-price-caption', 'Новая цена'),
            element('span', 'ny-price-value', formatPrice(promo.salePrice))
        );

        const discount = element('span', 'ny-discount', `−${promo.discountPercent}%`);
        discount.setAttribute('aria-label', `Скидка ${promo.discountPercent}%`);
        box.append(oldPrice, newPrice, discount);
        return box;
    };

    // Зимняя сцена живёт только внутри шапки и всегда остаётся под её содержимым.
    const header = document.querySelector('.site-header');
    if (header && !header.querySelector('.ny-atmosphere')) {
        const atmosphere = element('div', 'ny-atmosphere');
        atmosphere.setAttribute('aria-hidden', 'true');

        const snow = element('div', 'ny-snow');
        let seed = 92027;
        const random = () => {
            seed = (seed * 1664525 + 1013904223) >>> 0;
            return seed / 4294967296;
        };
        for (let i = 0; i < 20; i += 1) {
            const flake = element('i');
            flake.style.setProperty('--x', `${(3 + random() * 94).toFixed(2)}%`);
            flake.style.setProperty('--y', `${(random() * 78).toFixed(2)}px`);
            flake.style.setProperty('--s', `${(0.8 + random() * 1.6).toFixed(2)}px`);
            flake.style.setProperty('--o', `${(0.24 + random() * 0.43).toFixed(2)}`);
            flake.style.setProperty('--t', `${(6.5 + random() * 6.5).toFixed(2)}s`);
            flake.style.setProperty('--d', `${(-random() * 12).toFixed(2)}s`);
            flake.style.setProperty('--drift', `${(-11 + random() * 22).toFixed(2)}px`);
            snow.append(flake);
        }
        atmosphere.append(snow);

        const art = (className, viewBox, paths) => {
            const svg = document.createElementNS(SVG_NS, 'svg');
            svg.setAttribute('class', className);
            svg.setAttribute('viewBox', viewBox);
            svg.setAttribute('aria-hidden', 'true');
            svg.setAttribute('focusable', 'false');
            svg.setAttribute('fill', 'none');
            svg.setAttribute('stroke', 'currentColor');
            svg.setAttribute('stroke-width', '1.25');
            svg.setAttribute('stroke-linecap', 'round');
            svg.setAttribute('stroke-linejoin', 'round');
            svg.innerHTML = paths;
            return svg;
        };

        const snowman = art('ny-snowman', '0 0 40 54',
            '<path d="M1 52h38" opacity=".45"/>' +
            '<circle cx="20" cy="38" r="11"/><circle cx="20" cy="21" r="8"/>' +
            '<path d="M12 15h16V9H12zM8 15h24M16 31h8"/>' +
            '<circle cx="17" cy="20" r=".85" fill="currentColor" stroke="none"/>' +
            '<circle cx="23" cy="20" r=".85" fill="currentColor" stroke="none"/>' +
            '<path d="M20 22l5 1.7M20 34v.2M20 39v.2"/>' +
            '<path d="M9 33 3 27M31 33l6-4M9 40l-5 2M31 40l5 2"/>');
        const ornament = art('ny-ornament', '0 0 28 32',
            '<path d="M14 2 5 14h6L4 24h20L17 14h6L14 2zM14 24v6M9 30h10"/>' +
            '<path d="M14 10v4M14 18v3" opacity=".5"/>');
        atmosphere.append(snowman, ornament);
        header.insertBefore(atmosphere, header.firstChild);
    }

    // Небольшой зимний знак у логотипа. Не перекрывает текст и элементы управления.
    const brandMark = document.querySelector('.site-header .brand-mark');
    if (brandMark) {
        const sign = element('span', 'brand-season ny-sign');
        sign.setAttribute('role', 'img');
        sign.setAttribute('aria-label', 'Новый год 2027');
        sign.append(
            snowflake('ny-sign-flake'),
            element('span', 'ny-sign-label', SEASON.label)
        );
        brandMark.append(sign);
    }

    const home = document.querySelector('.home-page');

    // Акционные цены на главной используют те же данные, что и страницы услуг.
    if (home) {
        for (const promo of activePromotions) {
            const link = home.querySelector(`.direction-services a[href="${promo.key}.html"]`);
            if (!link) continue;
            link.classList.add('is-promo');
            link.dataset.promo = promo.key;
            const regular = link.querySelector(':scope > strong');
            if (regular) regular.remove();
            link.append(priceBlock(promo));
            const card = link.closest('.direction-card');
            if (card) {
                card.classList.add('has-promo');
                const head = card.querySelector('.direction-head');
                if (head && !head.querySelector('.ny-card-flag')) {
                    const flag = element('span', 'ny-card-flag');
                    flag.append(snowflake('ny-card-flake'), element('span', '', 'Новый год'));
                    head.append(flag);
                }
            }
        }
    }

    // Компактный зимний блок на главной. Показывается в сезон даже без акций.
    const hero = home && home.querySelector('.hero');
    if (hero) {
        const section = element('section', 'ny-season');
        section.id = 'new-year-2027';
        section.setAttribute('aria-labelledby', 'ny-season-title');
        section.setAttribute('data-ny-season', '');

        const shell = element('div', 'shell');
        const panel = element('div', 'ny-season-panel');

        const symbol = element('div', 'ny-season-symbol');
        symbol.setAttribute('aria-hidden', 'true');
        symbol.append(snowflake('ny-season-flake'), element('span', 'ny-season-year', '2027'));

        const copy = element('div', 'ny-season-copy');
        const kicker = element('span', 'ny-season-kicker');
        kicker.append(snowflake('ny-season-kicker-flake'), element('span', '', 'Новогодний сезон · 2027'));
        const heading = element('h2', 'ny-season-title');
        heading.id = 'ny-season-title';
        heading.append('Новый год ', element('span', '', 'с точным расчётом.'));
        const lead = element('p', 'ny-season-lead',
            'В новогодний сезон — диагностика, кодирование, программирование и дооснащение BMW. ' +
            'Проверим применимость к вашему автомобилю и согласуем объём до начала работ.');
        copy.append(kicker, heading, lead);

        const aside = element('div', 'ny-season-aside');
        if (activePromotions.length) {
            aside.append(element('span', 'ny-season-aside-label', 'Предложения сезона'));
            const list = element('div', 'ny-season-offers');
            for (const promo of activePromotions) {
                const link = home.querySelector(`.direction-services a[href="${promo.key}.html"]`);
                const linkLabel = link ? link.querySelector(':scope > span') : null;
                const name = linkLabel ? linkLabel.textContent.trim() : promo.key;
                const row = element('a', 'ny-season-offer');
                row.href = `${promo.key}.html`;
                row.dataset.promo = promo.key;
                const rowName = element('span', 'ny-season-offer-name', name);
                const rowPrice = element('span', 'ny-season-offer-price');
                const old = element('del', 'ny-season-offer-old', formatPrice(promo.regularPrice));
                old.dateTime = promo.startDate;
                rowPrice.append(old, element('strong', 'ny-season-offer-new', formatPrice(promo.salePrice)),
                    element('span', 'ny-discount', `−${promo.discountPercent}%`));
                row.append(rowName, rowPrice);
                list.append(row);
            }
            aside.append(list, element('span', 'ny-season-deadline', `Предложения действуют: ${periodText(activePromotions[0])}`));
        } else {
            aside.append(element('span', 'ny-season-aside-label', 'Сезонная программа'));
            aside.append(element('p', 'ny-season-window', periodText({ startDate: SEASON.startsOn, endDate: SEASON.endsOn })));
            const formats = element('p', 'ny-season-formats');
            formats.append(
                element('span', 'ny-season-format', 'Очно — Севастополь'),
                element('span', 'ny-season-format', 'Выезд — Крым'),
                element('span', 'ny-season-format', 'Удалённо — Россия')
            );
            aside.append(formats);
            const link = element('a', 'ny-season-cta', 'Обсудить задачу');
            link.href = '#form';
            link.append(element('span', 'ny-season-arrow', '↗'));
            aside.append(link);
        }

        panel.append(symbol, copy, aside);
        shell.append(panel);
        section.append(shell);
        hero.after(section);
    }

    // Акционная цена на странице услуги. Старая цена остаётся настоящим <del>.
    if (!home && activePromotions.length) {
        const summary = document.querySelector('.detail-summary');
        const serviceKey = document.body.dataset.page;
        const serviceFile = decodeURIComponent(location.pathname.split('/').pop() || '');
        const promo = activePromotions.find(item => item.key === serviceKey || `${item.key}.html` === serviceFile);
        if (summary && promo) {
            summary.classList.add('has-promo');
            const costRow = [...summary.querySelectorAll('dl > div')].find(row => row.querySelector('dt')?.textContent.trim().startsWith('Стоимость'));
            if (costRow) {
                costRow.classList.add('ny-cost-row');
                const value = costRow.querySelector('dd');
                if (value) value.textContent = `от ${formatPrice(promo.salePrice)}`;
            }
            const offer = element('div', 'ny-service-offer');
            offer.dataset.promo = promo.key;
            const top = element('div', 'ny-service-offer-top');
            top.append(element('span', 'ny-service-offer-kicker', 'Новогодний сезон'),
                element('span', 'ny-discount', `−${promo.discountPercent}%`));
            offer.append(top, element('strong', 'ny-service-offer-title', promo.promoLabel), priceBlock(promo));
            offer.append(element('p', 'ny-service-offer-date', `Действует ${periodText(promo)}`));
            const button = element('a', 'ny-service-offer-link', 'Получить предложение');
            button.href = '#lead';
            button.append(element('span', 'ny-season-arrow', '↗'));
            offer.append(button);
            const note = summary.querySelector('.detail-summary-note');
            if (note) note.before(offer); else summary.append(offer);
        }
    }

    window.BG92Season = Object.freeze({
        label: SEASON.label,
        today,
        startsOn: SEASON.startsOn,
        endsOn: SEASON.endsOn,
        activePromotions: Object.freeze(activePromotions.map(item => Object.freeze({ ...item })))
    });
})();
