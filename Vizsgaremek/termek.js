(() => {
    const { api, getUser, element, setStatus, image, formatMoney, speciesLabels, loginUrl } = window.PetFit;
    const find = id => document.getElementById(id);
    const id = new URLSearchParams(location.search).get('id');
    const detail = find('product-detail');
    const detailStatus = find('detail-status');
    const cartForm = find('add-to-cart');
    const cartButton = cartForm.querySelector('button[type="submit"]');
    const sizeSelect = cartForm.elements.product_size_id;
    const quantity = cartForm.elements.quantity;
    const favoriteButton = find('favorite-button');
    const purchaseStatus = find('purchase-status');
    const sizeForm = find('size-form');
    const reviewForm = find('review-form');
    const reviewsList = find('product-reviews');

    let user;
    let product;
    let sizes = [];
    let favorite = false;
    let cartPending = false;
    let endpoint;

    function updateStock() {
        const selected = sizes.find(size => String(size.id) === sizeSelect.value);
        const stock = Number(selected?.stock ?? product.available_stock ?? product.stock);
        quantity.max = stock > 0 ? stock : '';
        if (stock > 0 && Number(quantity.value) > stock) quantity.value = stock;
        cartButton.disabled = cartPending || stock <= 0 || (sizes.length > 0 && !selected);
        find('detail-stock').textContent = stock > 0 ? 'Készleten: ' + stock + ' db' : 'Elfogyott';
    }

    function showMatch(match) {
        if (!match) return;
        find('detail-match').hidden = false;
        find('detail-score').textContent = match.score + '% illeszkedés · ' + match.pet_name;
        if (!match.details?.length) return;
        for (const criterion of match.details) {
            const result = criterion.matched ? 'Egyezik' : 'Eltér';
            find('detail-match-details').append(element('li', '', criterion.label + ' – ' + result));
        }
        find('detail-match-breakdown').hidden = false;
    }

    function showFavorite() {
        favoriteButton.setAttribute('aria-pressed', String(favorite));
        favoriteButton.textContent = favorite ? 'Kedvenc eltávolítása' : 'Kedvencekhez';
    }

    function showProduct() {
        sizes = Array.isArray(product.sizes) ? product.sizes : [];
        document.title = product.name + ' · PetFit';
        find('detail-name').textContent = product.name;
        find('detail-meta').textContent = [product.category_name, speciesLabels[product.species]].filter(Boolean).join(' · ');
        find('detail-price').textContent = formatMoney(product.price);
        find('detail-description').textContent = product.description;
        const photo = image(product.image_url, product.name);
        if (photo) find('detail-media').append(photo);
        showMatch(product.match);
        if (sizes.length) {
            find('size-field').hidden = false;
            find('size-finder').hidden = false;
            sizeSelect.required = true;
            const placeholder = element('option', '', 'Válassz méretet');
            placeholder.value = '';
            sizeSelect.append(placeholder);
            for (const size of sizes) {
                const option = element('option', '', size.size_name + (Number(size.stock) > 0 ? '' : ' – elfogyott'));
                option.value = size.id;
                option.disabled = Number(size.stock) <= 0;
                sizeSelect.append(option);
            }
        }

        cartForm.hidden = !user && !sizes.length;
        quantity.parentElement.hidden = !user;
        cartButton.hidden = !user;
        favoriteButton.hidden = !user;
        find('detail-account-links').hidden = Boolean(user);
        find('review-login-prompt').hidden = Boolean(user);
        reviewForm.hidden = !user;
        find('detail-login').href = loginUrl();
        find('review-login').href = loginUrl();
        updateStock();
        detail.hidden = false;
    }

    async function loadFavorite() {
        favoriteButton.disabled = true;
        try {
            const favorites = await api('/api/favourites');
            favorite = favorites.some(item => Number(item.id) === Number(id));
            showFavorite();
        } catch {
            setStatus(purchaseStatus, 'A kedvencek állapotát most nem tudjuk megjeleníteni.');
        } finally {
            favoriteButton.disabled = false;
        }
    }

    function reviewItem(review) {
        const item = element('li', 'review-item');
        const stars = element('span', 'review-stars', '★'.repeat(review.rating));
        stars.setAttribute('role', 'img');
        stars.setAttribute('aria-label', review.rating + ' csillag az 5-ből');
        const title = element('strong', '', review.username);
        const description = element('p', '', review.comment);
        item.append(title, document.createTextNode(' '), stars, description);
        return item;
    }

    async function loadReviews() {
        const status = find('reviews-status');
        setStatus(status, 'Értékelések betöltése…', 'loading');
        try {
            const reviews = await api(endpoint + '/reviews');
            const rendered = document.createDocumentFragment();
            for (const review of reviews) rendered.append(reviewItem(review));
            reviewsList.replaceChildren(rendered);
            setStatus(status, reviews.length ? '' : 'Még nincs értékelés.', reviews.length ? 'ready' : 'empty');
        } catch {
            setStatus(status, 'Az értékeléseket nem sikerült betölteni.');
        }
    }

    cartForm.addEventListener('submit', async event => {
        event.preventDefault();
        if (!user || cartPending) return;
        cartPending = true;
        updateStock();
        setStatus(purchaseStatus, 'Hozzáadás a kosárhoz…', 'loading');
        try {
            await api('/api/cart', {
                method: 'POST',
                body: {
                    product_id: Number(id),
                    product_size_id: sizeSelect.value ? Number(sizeSelect.value) : null,
                    quantity: Number(quantity.value)
                }
            });
            setStatus(purchaseStatus, 'A termék a kosárba került.', 'success');
            purchaseStatus.append(document.createTextNode(' '), window.PetFit.link('/kosar.html', 'Kosár megtekintése', 'text-link'));
        } catch (error) {
            if (error.status === 401) location.assign(loginUrl());
            else setStatus(purchaseStatus, error.message);
        } finally {
            cartPending = false;
            updateStock();
        }
    });

    favoriteButton.addEventListener('click', async () => {
        favoriteButton.disabled = true;
        try {
            await (favorite
                ? api('/api/favourites/' + id, { method: 'DELETE' })
                : api('/api/favourites', { method: 'POST', body: { product_id: Number(id) } }));
            favorite = !favorite;
            showFavorite();
            setStatus(purchaseStatus, favorite ? 'Hozzáadtuk a kedvencekhez.' : 'Eltávolítottuk a kedvencekből.', 'success');
        } catch (error) {
            if (error.status === 401) location.assign(loginUrl());
            else setStatus(purchaseStatus, error.message);
        } finally {
            favoriteButton.disabled = false;
        }
    });

    sizeSelect.addEventListener('change', updateStock);
    sizeForm.addEventListener('submit', async event => {
        event.preventDefault();
        const status = find('size-status');
        const button = sizeForm.querySelector('button');
        const measures = new URLSearchParams();
        for (const [key, value] of new FormData(sizeForm)) {
            if (value) measures.set(key, value);
        }
        button.disabled = true;
        setStatus(status, 'Méret keresése…', 'loading');
        try {
            const { recommended } = await api(endpoint + '/size-recommendation?' + measures);
            if (!recommended) {
                setStatus(status, 'A megadott adatokhoz nincs készleten megfelelő méret.', 'empty');
                return;
            }
            sizeSelect.value = String(recommended.id);
            updateStock();
            setStatus(status, 'Ajánlott méret: ' + recommended.size_name + '.', 'success');
        } catch (error) {
            setStatus(status, error.message);
        } finally {
            button.disabled = false;
        }
    });

    reviewForm.addEventListener('submit', async event => {
        event.preventDefault();
        const status = find('review-submit-status');
        const button = reviewForm.querySelector('button');
        button.disabled = true;
        try {
            await api(endpoint + '/reviews', {
                method: 'POST',
                body: { rating: Number(reviewForm.elements.rating.value), comment: reviewForm.elements.comment.value.trim() }
            });
            reviewForm.reset();
            setStatus(status, 'Az értékelés megjelent.', 'success');
            await loadReviews();
        } catch (error) {
            if (error.status === 401) location.assign(loginUrl());
            else setStatus(status, error.message);
        } finally {
            button.disabled = false;
        }
    });

    async function init() {
        if (!id || !/^\d+$/.test(id) || Number(id) < 1 || Number(id) > 4294967295) {
            setStatus(detailStatus, 'A termék hivatkozása érvénytelen.');
            return;
        }
        endpoint = '/api/products/' + id;
        try {
            [product, user] = await Promise.all([api(endpoint), getUser().catch(() => null)]);
            showProduct();
            setStatus(detailStatus);
            void loadReviews();
            if (user) void loadFavorite();
        } catch (error) {
            setStatus(detailStatus, error.message);
        }
    }

    void init();
})();
