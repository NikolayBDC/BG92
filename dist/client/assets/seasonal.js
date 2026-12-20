/*
 * BG92 seasonal greeting.
 * To disable it early, set enabled to false or remove this script from the
 * pages. The window is expressed as Moscow calendar dates; the end date is
 * exclusive, so the greeting is shown through 10 January 2027 inclusive.
 */
(() => {
    'use strict';

    const SEASON = {
        enabled: true,
        startsOn: '2026-12-20',
        endsOn: '2027-01-11'
    };
    if (!SEASON.enabled) return;

    const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Moscow' }).format(new Date());
    if (today < SEASON.startsOn || today >= SEASON.endsOn) return;

    const brand = document.querySelector('.site-header .brand');
    if (brand) {
        const badge = document.createElement('span');
        badge.className = 'brand-season';
        badge.setAttribute('aria-hidden', 'true');
        badge.textContent = 'Season’s Greetings · 2027';
        brand.appendChild(badge);
    }

    const footer = document.querySelector('.site-footer');
    if (footer) {
        const greeting = document.createElement('div');
        greeting.className = 'shell season-footer';
        greeting.setAttribute('role', 'note');
        greeting.setAttribute('aria-label', 'Сезонное поздравление');

        const english = document.createElement('span');
        english.textContent = 'Season’s Greetings · 2027';
        const russian = document.createElement('span');
        russian.textContent = 'С наступающим Новым годом';
        greeting.append(english, russian);
        footer.prepend(greeting);
    }
})();
