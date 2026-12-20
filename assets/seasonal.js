/*
 * BG92 seasonal layer.
 *
 * enabled switches every seasonal addition on or off. The window is expressed
 * as Moscow calendar dates and both ends are inclusive. The optional offer is
 * rendered only when the main switch is on and all commercial fields are set;
 * no prices or promises are invented by this script.
 */
(() => {
    'use strict';

    const SEASON = {
        enabled: true,
        startsOn: '2026-12-20',
        endsOn: '2027-01-11',
        promo: {
            enabled: false,
            title: '',
            text: '',
            oldPrice: '',
            newPrice: '',
            buttonText: 'Обсудить задачу',
            buttonUrl: '',
            note: ''
        }
    };
    if (!SEASON.enabled) return;

    const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Moscow' }).format(new Date());
    if (today < SEASON.startsOn || today > SEASON.endsOn) return;
    document.documentElement.classList.add('is-season');

    const element = (tag, className, text) => {
        const node = document.createElement(tag);
        if (className) node.className = className;
        if (text) node.textContent = text;
        return node;
    };

    const brand = document.querySelector('.site-header .brand');
    if (brand) {
        const badge = element('span', 'brand-season');
        badge.setAttribute('aria-hidden', 'true');
        badge.append(
            element('span', 'brand-season-full', 'Новогодний сезон · 2027'),
            element('span', 'brand-season-short', '’27')
        );
        brand.append(badge);
    }

    const footer = document.querySelector('.site-footer');
    if (footer) {
        const greeting = element('div', 'shell season-footer');
        greeting.setAttribute('role', 'note');
        greeting.setAttribute('aria-label', 'Новогодний сезон 2027');
        greeting.append(
            element('span', '', 'Новогодний сезон · 2027'),
            element('span', '', 'С наступающим Новым годом')
        );
        footer.prepend(greeting);
    }

    const promo = SEASON.promo;
    const hero = document.querySelector('.home-page .hero');
    if (hero && promo.enabled && promo.title && promo.newPrice && promo.buttonUrl) {
        const section = element('section', 'season-promo');
        section.id = 'seasonPromo';
        section.setAttribute('aria-labelledby', 'seasonPromoTitle');
        section.setAttribute('data-season-promo', '');

        const inner = element('div', 'shell season-promo-inner');
        const copy = element('div', 'season-promo-copy');
        const expiry = new Intl.DateTimeFormat('ru-RU', {
            day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC'
        }).format(new Date(`${SEASON.endsOn}T00:00:00Z`)).replace(' г.', '');
        copy.append(
            element('span', 'season-promo-kicker', `Новогодний сезон · до ${expiry}`),
            element('h2', '', promo.title),
            element('p', '', promo.text)
        );
        copy.querySelector('h2').id = 'seasonPromoTitle';

        const offer = element('div', 'season-promo-offer');
        if (promo.oldPrice) offer.append(element('span', 'season-promo-old', promo.oldPrice));
        offer.append(element('span', 'season-promo-new', promo.newPrice));
        const button = element('a', 'button button-primary', promo.buttonText);
        button.href = promo.buttonUrl;
        offer.append(button);
        if (promo.note) offer.append(element('p', 'season-promo-note', promo.note));

        inner.append(copy, offer);
        section.append(inner);
        hero.after(section);
    }
})();
