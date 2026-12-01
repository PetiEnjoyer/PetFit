(() => {
    const speciesLabels = {
        dog: 'Kutyáknak', cat: 'Macskáknak', reptile: 'Hüllőknek', fish: 'Halaknak', rodent: 'Rágcsálóknak'
    };
    const sizeLabels = { small: 'Kicsi', medium: 'Közepes', large: 'Nagy' };
    const activityLabels = { low: 'Alacsony', medium: 'Közepes', high: 'Magas' };
    const money = new Intl.NumberFormat('hu-HU', {
        style: 'currency', currency: 'HUF', minimumFractionDigits: 0, maximumFractionDigits: 2
    });

    async function api(path, options = {}) {
        const { body, ...init } = options;
        const response = await fetch(path, {
            ...init,
            credentials: 'same-origin',
            headers: body === undefined ? init.headers : { 'Content-Type': 'application/json', ...init.headers },
            body: body === undefined ? undefined : JSON.stringify(body)
        });
        if (response.status === 204) return null;
        const data = await response.json().catch(() => null);
        if (!response.ok) {
            const error = new Error(data?.error || 'A művelet nem sikerült. Próbáld újra később.');
            error.status = response.status;
            error.field = data?.field;
            throw error;
        }
        return data;
    }

    let userRequest;
    function getUser() {
        userRequest ??= api('/api/auth/me').then(data => data?.user ?? null);
        return userRequest;
    }

    function element(tag, className = '', text = '') {
        const result = document.createElement(tag);
        if (className) result.className = className;
        if (text !== '') result.textContent = text;
        return result;
    }

    function setStatus(node, message = '', state = 'error') {
        node.dataset.state = state;
        node.textContent = message;
        node.hidden = !message;
    }

    function link(href, text, className = '') {
        const result = element('a', className, text);
        result.href = href;
        return result;
    }

    function loginUrl() {
        return '/login.html?return=' + encodeURIComponent(window.location.pathname + window.location.search);
    }

    function image(url, alt = '') {
        if (!url) return null;
        let parsed;
        try {
            parsed = new URL(url, window.location.href);
        } catch {
            return null;
        }
        if (!['http:', 'https:'].includes(parsed.protocol)) return null;

        const result = element('img');
        result.alt = alt;
        result.loading = 'lazy';
        result.addEventListener('error', () => { result.hidden = true; }, { once: true });
        result.src = parsed.href;
        return result;
    }

    window.PetFit = {
        api, getUser, element, setStatus, link, loginUrl, image,
        formatMoney: value => money.format(Number(value)),
        speciesLabels, sizeLabels, activityLabels
    };

    const header = document.querySelector('#site-header');
    if (header) {
        header.className = 'site-header';
        header.innerHTML = `
            <a class="skip-link" href="#main-content">Ugrás a tartalomra</a>
            <div class="header-inner">
                <a class="site-brand PetFit" href="/index.html" aria-label="PetFit főoldal"><img src="/images/logo.png" alt=""><span>PetFit</span></a>
                <form class="search-form" action="/termekek.html" method="get" role="search">
                    <label class="sr-only" for="site-search">Termék keresése</label>
                    <input type="search" id="site-search" name="search" placeholder="Keress a termékek között…" maxlength="120">
                    <button type="submit">Keresés</button>
                </form>
                <div class="header-actions">
                    <a href="/kedvencek.html" class="header-icon" aria-label="Kedvencek"><span class="heart-icon" aria-hidden="true">♡</span></a>
                    <a href="/fiok.html" class="header-icon" id="account-link" aria-label="Fiókom"><img src="/images/profile_picture.png" alt=""></a>
                    <a href="/kosar.html" class="header-icon" aria-label="Kosár"><img src="/images/cart.png" alt=""></a>
                    <button class="menu-toggle" type="button" aria-expanded="false" aria-controls="site-nav">Menü</button>
                </div>
            </div>
            <nav class="navbar" id="site-nav" aria-label="Fő navigáció">
                <div class="nav-inner">
                    <a href="/termekek.html">Összes termék</a>
                    <a href="/kutyaknak.html">Kutyák</a>
                    <a href="/macskaknak.html">Macskák</a>
                    <a href="/hulloknek.html">Hüllők</a>
                    <a href="/halaknak.html">Halak</a>
                    <a href="/ragcsaloknak.html">Rágcsálók</a>
                    <a href="/rolunk.html">Rólunk</a>
                    <a href="/admin.html" id="site-admin-link" hidden>Admin</a>
                </div>
            </nav>`;

        const toggle = header.querySelector('.menu-toggle');
        const nav = header.querySelector('#site-nav');
        function closeMenu() {
            toggle.setAttribute('aria-expanded', 'false');
            nav.classList.remove('is-open');
        }
        toggle.addEventListener('click', () => {
            const open = nav.classList.toggle('is-open');
            toggle.setAttribute('aria-expanded', String(open));
        });
        nav.addEventListener('keydown', event => {
            if (event.key === 'Escape') {
                closeMenu();
                toggle.focus();
            }
        });
        nav.querySelectorAll('a').forEach(item => {
            if (item.pathname === window.location.pathname) item.setAttribute('aria-current', 'page');
        });
        header.querySelector('#site-search').value = new URLSearchParams(location.search).get('search') || '';
        getUser().then(user => {
            if (!user) {
                const account = header.querySelector('#account-link');
                account.href = '/login.html';
                account.setAttribute('aria-label', 'Bejelentkezés');
            }
            if (user?.role === 'admin') header.querySelector('#site-admin-link').hidden = false;
        }).catch(() => {});
    }

    const footer = document.querySelector('#site-footer');
    if (footer) {
        footer.className = 'site-footer';
        footer.innerHTML = `
            <div class="page-content footer-inner">
                <a class="footer-brand" href="/index.html">PetFit</a>
                <nav aria-label="Lábléc navigáció">
                    <a href="/termekek.html">Termékek</a>
                    <a href="/fiok.html">Kisállat-profilok</a>
                    <a href="/rendelesek.html">Rendeléseim</a>
                    <a href="/rolunk.html">Rólunk</a>
                </nav>
            </div>`;
    }
})();
