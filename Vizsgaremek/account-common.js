(() => {
    const { api, getUser, loginUrl, setStatus } = window.PetFit;

    function returnPage() {
        const fallback = new URL('/fiok.html', location.origin);
        const returnPath = new URLSearchParams(location.search).get('return');
        if (!returnPath?.startsWith('/')) return fallback;
        try {
            const page = new URL(returnPath, location.origin);
            if (page.origin === location.origin && !['/login.html', '/register.html'].includes(page.pathname.toLowerCase())) {
                return page;
            }
        } catch {
            return fallback;
        }
        return fallback;
    }

    function bindAuthForm() {
        const form = document.querySelector('#auth-form');
        const status = document.querySelector('#page-status');
        const button = form.querySelector('button[type="submit"]');
        const destination = returnPage();
        const alternate = document.querySelector('#alternate-auth');
        if (new URLSearchParams(location.search).has('return')) {
            const link = new URL(alternate.href);
            link.searchParams.set('return', destination.pathname + destination.search + destination.hash);
            alternate.href = link.href;
        }

        form.addEventListener('submit', async event => {
            event.preventDefault();
            button.disabled = true;
            setStatus(status, 'Ellenőrzés folyamatban…', 'loading');
            try {
                const body = Object.fromEntries(new FormData(form));
                await api(new URL(form.action).pathname, { method: 'POST', body });
                location.replace(destination.href);
            } catch (error) {
                setStatus(status, error.message);
                button.disabled = false;
            }
        });
    }

    function reportError(node, error) {
        if (error.status === 401) location.replace(loginUrl());
        else setStatus(node, error.message || 'A művelet nem sikerült.');
    }

    async function withUser(render) {
        const status = document.querySelector('#page-status');
        try {
            const user = await getUser();
            if (!user) return location.replace(loginUrl());
            await render(user);
        } catch (error) {
            reportError(status, error);
        }
    }

    window.PetFitAccount = { bindAuthForm, withUser, reportError };
})();
