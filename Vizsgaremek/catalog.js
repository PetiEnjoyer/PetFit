(() => {
    const { api, element, setStatus, link, image, formatMoney, speciesLabels } = window.PetFit;
    const container = document.querySelector('[data-catalog]');
    const list = document.querySelector('#catalog-products');
    const status = document.querySelector('#catalog-status');
    const form = document.querySelector('#catalog-filters');
    const query = new URLSearchParams(location.search);
    const popular = container.hasAttribute('data-popular');
    const params = new URLSearchParams();

    function productCard(product) {
        const card = element('article', 'product-card');
        card.dataset.productId = product.id;
        const productLink = link('/termek.html?id=' + encodeURIComponent(product.id), '', 'product-link');
        const photo = image(product.image_url);
        if (photo) productLink.append(photo);
        productLink.append(element(popular ? 'h3' : 'h2', 'product-name', product.name));
        card.append(productLink);

        const metadata = [product.category_name, speciesLabels[product.species]].filter(Boolean).join(' · ');
        if (metadata) card.append(element('p', 'product-meta', metadata));
        if (product.description) card.append(element('p', 'product-description', product.description));
        if (product.match) {
            card.append(element('p', 'match-badge', product.match.score + '% illeszkedés · ' + product.match.pet_name));
        }
        const stock = Number(product.available_stock ?? product.stock);
        card.append(
            element('p', 'product-price', formatMoney(product.price)),
            element('p', 'product-stock', stock > 0 ? 'Készleten: ' + stock + ' db' : 'Elfogyott')
        );

        const item = element('li');
        item.append(card);
        return item;
    }

    async function loadCategories() {
        const select = form.elements.category;
        const initial = query.get('category');
        try {
            const categories = await api('/api/categories');
            for (const category of categories) {
                const option = element('option', '', category.name);
                option.value = category.slug;
                if (initial === category.slug || initial === String(category.id)) option.selected = true;
                select.append(option);
            }
        } catch {
            select.title = 'A terméktípusok most nem tölthetők be.';
            select.disabled = true;
        }
    }

    const fixedSpecies = container.dataset.species;
    const search = query.get('search')?.trim();
    if (form) {
        form.elements.search.value = search || '';
        if (form.elements.species) form.elements.species.value = query.get('species') || '';
        form.elements.sort.value = query.get('sort') || '';
        const species = fixedSpecies || form.elements.species?.value;
        if (species) params.set('species', species);
        if (search) params.set('search', search);
        if (query.get('category')) params.set('category', query.get('category'));
        if (form.elements.sort.value) params.set('sort', form.elements.sort.value);
        void loadCategories();
    }
    if (popular) params.set('sort', 'popular');

    async function loadProducts() {
        setStatus(status, 'Termékek betöltése…', 'loading');
        list.setAttribute('aria-busy', 'true');
        try {
            const products = await api('/api/products' + (params.size ? '?' + params : ''));
            if (!Array.isArray(products)) throw new Error('Érvénytelen terméklista.');
            if (!products.length) {
                setStatus(status, 'Jelenleg nincs megjeleníthető termék.', 'empty');
                return;
            }

            const fragment = document.createDocumentFragment();
            for (const product of popular ? products.slice(0, 4) : products) fragment.append(productCard(product));
            list.append(fragment);
            setStatus(status, '', 'ready');
        } catch {
            setStatus(status, 'A termékeket nem sikerült betölteni. Frissítsd az oldalt az újrapróbálkozáshoz.', 'error');
        } finally {
            list.setAttribute('aria-busy', 'false');
        }
    }

    void loadProducts();
})();
