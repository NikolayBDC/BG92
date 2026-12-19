(() => {
    const root = document.documentElement;
    const body = document.body;
    const header = document.getElementById('siteHeader');
    const navToggle = document.getElementById('navToggle');
    const navMenu = document.getElementById('navMenu');
    const main = document.getElementById('main');
    const backTop = document.getElementById('backTop');
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const track = (name, params) => {
        try {
            return window.BG92Analytics?.track?.(name, params);
        } catch {
            return undefined;
        }
    };

    const menuIsOpen = () => navMenu?.classList.contains('is-open') === true;
    const navGroup = navMenu?.querySelector('[data-nav-group]');
    const navGroupToggle = navGroup?.querySelector('.nav-group-toggle');
    const setDirections = open => {
        if (!navGroup || !navGroupToggle) return;
        navGroup.classList.toggle('is-open', open);
        navGroupToggle.setAttribute('aria-expanded', String(open));
    };

    const closeMenu = (returnFocus = false) => {
        if (!navToggle || !navMenu) return;
        setDirections(false);
        navToggle.setAttribute('aria-expanded', 'false');
        navToggle.setAttribute('aria-label', 'Открыть меню');
        navMenu.classList.remove('is-open');
        navMenu.toggleAttribute('inert', window.innerWidth <= 1160);
        body.classList.remove('menu-open');
        main?.removeAttribute('inert');
        if (returnFocus) navToggle.focus();
    };

    navToggle?.addEventListener('click', () => {
        const willOpen = navToggle.getAttribute('aria-expanded') !== 'true';
        navToggle.setAttribute('aria-expanded', String(willOpen));
        navToggle.setAttribute('aria-label', willOpen ? 'Закрыть меню' : 'Открыть меню');
        navMenu?.classList.toggle('is-open', willOpen);
        navMenu?.toggleAttribute('inert', !willOpen);
        body.classList.toggle('menu-open', willOpen);
        main?.toggleAttribute('inert', willOpen);
    });

    navMenu?.querySelectorAll('a').forEach(link => link.addEventListener('click', () => closeMenu()));
    navGroupToggle?.addEventListener('click', () => setDirections(!navGroup.classList.contains('is-open')));
    document.addEventListener('keydown', event => {
        if (event.key === 'Escape' && navGroup?.classList.contains('is-open') && !menuIsOpen()) {
            setDirections(false);
            navGroupToggle.focus();
            return;
        }
        if (!menuIsOpen()) return;
        if (event.key === 'Escape') {
            closeMenu(true);
            return;
        }
        if (event.key === 'Tab' && navToggle && navMenu) {
            const focusable = [navToggle, navGroupToggle, ...navMenu.querySelectorAll('a')]
                .filter(element => element && (element !== navToggle && element.closest('.nav-group-panel') && window.innerWidth <= 1160 && !navGroup?.classList.contains('is-open') ? false : true));
            const first = focusable[0];
            const last = focusable[focusable.length - 1];
            if (event.shiftKey && document.activeElement === first) {
                event.preventDefault();
                last.focus();
            } else if (!event.shiftKey && document.activeElement === last) {
                event.preventDefault();
                first.focus();
            }
        }
    });
    document.addEventListener('click', event => {
        if (navGroup?.classList.contains('is-open') && !navGroup.contains(event.target)) setDirections(false);
        if (!menuIsOpen() || !navToggle || !navMenu) return;
        if (!navToggle.contains(event.target) && !navMenu.contains(event.target)) closeMenu();
    });
    window.addEventListener('resize', () => {
        if (window.innerWidth > 1160) closeMenu();
    }, { passive: true });

    const updateScrollState = () => {
        const scrolled = window.scrollY > 30;
        header?.classList.toggle('is-scrolled', scrolled);
        backTop?.classList.toggle('is-visible', window.scrollY > 700);
    };
    updateScrollState();
    window.addEventListener('scroll', updateScrollState, { passive: true });

    backTop?.addEventListener('click', () => window.scrollTo({
        top: 0,
        behavior: reduceMotion ? 'auto' : 'smooth'
    }));

    const mapWrap = document.querySelector('[data-map]');
    const mapFrame = mapWrap?.querySelector('iframe[data-map-src]');
    const mapTrigger = mapWrap?.querySelector('[data-map-load]');
    mapTrigger?.addEventListener('click', event => {
        if (event.button !== 0 || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
        if (!mapFrame || !mapFrame.dataset.mapSrc) return;
        event.preventDefault();
        mapFrame.src = mapFrame.dataset.mapSrc;
        mapFrame.hidden = false;
        mapWrap.classList.add('is-loaded');
        mapFrame.focus({ preventScroll: true });
    });

    const setupAccordion = (selector, openClass) => {
        document.querySelectorAll(selector).forEach((button, index) => {
            const item = button.parentElement;
            const answer = button.nextElementSibling;
            if (!item || !answer) return;

            const answerId = answer.id || `accordion-answer-${openClass}-${index + 1}`;
            answer.id = answerId;
            button.setAttribute('aria-controls', answerId);
            const initiallyOpen = item.classList.contains(openClass);
            button.setAttribute('aria-expanded', String(initiallyOpen));
            answer.setAttribute('aria-hidden', String(!initiallyOpen));

            button.addEventListener('click', () => {
                const open = item.classList.toggle(openClass);
                button.setAttribute('aria-expanded', String(open));
                answer.setAttribute('aria-hidden', String(!open));
                answer.inert = !open;
            });
            answer.inert = !initiallyOpen;
        });
    };
    setupAccordion('.faq-question', 'is-open');
    setupAccordion('.accordion-question', 'active');

    const revealItems = document.querySelectorAll('.reveal');
    if (!reduceMotion && 'IntersectionObserver' in window) {
        const revealObserver = new IntersectionObserver(entries => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('is-visible');
                    revealObserver.unobserve(entry.target);
                }
            });
        }, { threshold: 0.08, rootMargin: '0px 0px -32px' });
        revealItems.forEach(item => revealObserver.observe(item));
    } else {
        revealItems.forEach(item => item.classList.add('is-visible'));
    }

    if (!reduceMotion && window.matchMedia('(pointer:fine)').matches) {
        window.addEventListener('pointermove', event => {
            root.style.setProperty('--mouse-x', `${event.clientX}px`);
            root.style.setProperty('--mouse-y', `${event.clientY}px`);
        }, { passive: true });

        document.querySelectorAll('.tilt').forEach(card => {
            card.addEventListener('pointermove', event => {
                const rect = card.getBoundingClientRect();
                const rx = ((event.clientY - rect.top) / rect.height - 0.5) * -3;
                const ry = ((event.clientX - rect.left) / rect.width - 0.5) * 3;
                card.style.setProperty('--rx', `${rx}deg`);
                card.style.setProperty('--ry', `${ry}deg`);
            });
            card.addEventListener('pointerleave', () => {
                card.style.setProperty('--rx', '0deg');
                card.style.setProperty('--ry', '0deg');
            });
        });
    }

    const serviceNames = {
        diagnostic: 'Диагностика',
        coding: 'Кодинг',
        'fdl-coding': 'FDL-кодирование',
        'vo-coding': 'VO-кодирование',
        'bmw-programming': 'Программирование блоков BMW',
        carplay: 'Активация CarPlay',
        chiptuning: 'Чип-тюнинг',
        retrofit: 'Ретрофит',
        remote: 'Выезд / удалённо'
    };
    const requestedService = new URLSearchParams(window.location.search).get('service');
    const serviceSelect = document.querySelector('select[name="service"]');
    if (serviceSelect && requestedService && serviceNames[requestedService]) {
        serviceSelect.value = serviceNames[requestedService];
    }

    const form = document.getElementById('leadForm');
    const message = document.getElementById('formMessage');
    const vin = form?.querySelector('input[name="vin"]');
    let formStarted = false;
    const markFormStart = () => {
        if (formStarted) return;
        formStarted = true;
        track('lead_form_start', { form: 'lead' });
    };
    form?.addEventListener('focusin', markFormStart);
    form?.addEventListener('change', event => {
        if (event.target instanceof HTMLSelectElement && event.target.name === 'service') {
            track('service_select', { service: event.target.value });
        }
    });
    vin?.addEventListener('input', () => {
        const cleaned = vin.value.toUpperCase().replace(/[^A-HJ-NPR-Z0-9]/g, '').slice(0, 17);
        if (vin.value !== cleaned) vin.value = cleaned;
    });

    form?.addEventListener('submit', async event => {
        event.preventDefault();
        if (form.getAttribute('aria-busy') === 'true') return;
        ['name', 'phone', 'car', 'vin'].forEach(fieldName => {
            const field = form.elements.namedItem(fieldName);
            if (field instanceof HTMLInputElement) field.value = field.value.trim();
        });
        const selectedService = form.elements.namedItem('service')?.value || '';
        track('lead_form_submit', { service: selectedService || 'not_selected' });
        const submit = form.querySelector('button[type="submit"]');
        const originalText = submit?.innerHTML;
        const controller = new AbortController();
        const timeout = window.setTimeout(() => controller.abort(), 15000);
        if (submit) {
            submit.disabled = true;
            submit.textContent = 'Отправляем…';
        }
        form.setAttribute('aria-busy', 'true');

        try {
            const data = new FormData(form);
            const response = await fetch(form.action, {
                method: 'POST',
                body: data,
                headers: { Accept: 'application/json' },
                signal: controller.signal
            });
            if (!response.ok) throw new Error('Form response was not successful');
            track('lead_form_success', { service: selectedService || 'not_selected' });
            if (message) {
                message.className = 'form-message is-visible success';
                message.setAttribute('role', 'status');
                message.textContent = `Спасибо, ${data.get('name')}! Запрос получен — BG92 свяжется с вами в ближайшее время.`;
                message.setAttribute('tabindex', '-1');
                message.focus({ preventScroll: true });
            }
            form.reset();
            formStarted = false;
        } catch {
            track('lead_form_error', { service: selectedService || 'not_selected' });
            if (message) {
                message.className = 'form-message is-visible error';
                message.setAttribute('role', 'alert');
                message.innerHTML = 'Не получилось отправить заявку. Позвоните: <a href="tel:+79786835691">+7 (978) 683-56-91</a>';
                message.setAttribute('tabindex', '-1');
                message.focus({ preventScroll: true });
            }
        } finally {
            window.clearTimeout(timeout);
            form.setAttribute('aria-busy', 'false');
            if (submit) {
                submit.disabled = false;
                submit.innerHTML = originalText;
            }
        }
    });

    const year = document.getElementById('year');
    if (year) year.textContent = String(new Date().getFullYear());
})();
