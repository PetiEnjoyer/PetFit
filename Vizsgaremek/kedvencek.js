(() => {
    const { api, element, formatMoney, link, setStatus } = window.PetFit;
    const { withUser, reportError } = window.PetFitAccount;
    const status = document.querySelector('#page-status');
    const list = document.querySelector('#favourites-list');
    const empty = document.querySelector('#favourites-empty');

    function favouriteRow(product) {
        const id = product.id ?? product.product_id;
        const row = element('li', 'customer-row');
        row.dataset.productId = id;
        const name = element('h2');
        name.append(link(`/termek.html?id=${encodeURIComponent(id)}`, product.name));
        const remove = element('button', 'button', 'Eltávolítás a kedvencekből');
        remove.type = 'button';
        remove.addEventListener('click', async () => {
            remove.disabled = true;
            try {
                await api(`/api/favourites/${id}`, { method: 'DELETE' });
                row.remove();
                empty.hidden = list.childElementCount > 0;
                setStatus(status, 'A termék törölve a kedvencekből.', 'success');
            } catch (error) {
                reportError(status, error);
                remove.disabled = false;
            }
        });
        const actions = element('div', 'customer-actions');
        actions.append(remove);
        row.append(name, element('p', 'customer-total', formatMoney(product.price)), actions);
        return row;
    }

    withUser(async () => {
        setStatus(status, 'A kedvencek betöltése…', 'loading');
        const products = await api('/api/favourites');
        list.replaceChildren(...products.map(favouriteRow));
        empty.hidden = products.length > 0;
        setStatus(status);
    });
})();
