(() => {
    const { api, element, formatMoney, setStatus } = window.PetFit;
    const { withUser } = window.PetFitAccount;
    const status = document.querySelector('#page-status');
    const statuses = { pending: 'Feldolgozásra vár', processing: 'Feldolgozás alatt', shipped: 'Úton',
        delivered: 'Kézbesítve', completed: 'Lezárva', cancelled: 'Törölve' };
    const dateFormat = new Intl.DateTimeFormat('hu-HU', { dateStyle: 'medium', timeStyle: 'short' });

    function orderRow(order) {
        const row = element('li', 'customer-row');
        row.dataset.orderId = order.id;
        const heading = element('div', 'customer-heading');
        heading.append(element('h2', '', `Rendelés #${order.id}`),
            element('p', 'customer-subtle', statuses[order.status] ?? order.status));
        row.append(heading);
        const date = new Date(order.created_at);
        if (Number.isFinite(date.getTime())) {
            const time = element('time', 'customer-subtle', dateFormat.format(date));
            time.dateTime = date.toISOString();
            row.append(time);
        }

        const items = element('ul', 'customer-order-items');
        for (const item of order.items) {
            const name = item.size_name ? `${item.product_name} (${item.size_name})` : item.product_name;
            items.append(element('li', '', `${item.quantity} × ${name} · ${formatMoney(item.unit_price)} / db`));
        }
        const shipping = window.PetFitOrderShipping.render(order);
        row.append(shipping.details, items, shipping.costs);
        return row;
    }

    withUser(async () => {
        setStatus(status, 'A rendelések betöltése…', 'loading');
        const orders = await api('/api/orders');
        document.querySelector('#orders-list').replaceChildren(...orders.map(orderRow));
        document.querySelector('#orders-empty').hidden = orders.length > 0;
        const created = new URLSearchParams(location.search).get('created');
        if (orders.some(order => String(order.id) === created)) {
            setStatus(status, `A rendelést rögzítettük. Rendelésszám #${created}.`, 'success');
        } else {
            setStatus(status);
        }
    });
})();
