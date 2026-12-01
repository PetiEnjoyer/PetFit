(() => {
    const { element, formatMoney } = window.PetFit;

    function entry(list, label, value, className = '') {
        if (value == null || value === '') return;
        const row = element('div', className);
        row.append(element('dt', '', label), element('dd', '', value));
        list.append(row);
    }

    function render(order) {
        const details = element('section', 'order-shipping');
        details.setAttribute('aria-label', 'Szállítási adatok');
        const fields = element('dl', 'order-shipping-details');
        details.append(element('p', 'order-shipping-heading', 'Szállítási adatok'), fields);
        const shipping = order.shipping_details;
        entry(fields, 'Szállítási mód', order.shipping_method_label);
        if (shipping) {
            const pickup = order.shipping_method === 'pickup_point';
            const city = [shipping.postal_code, shipping.city].filter(Boolean).join(' ');
            const address = [city, shipping.street_address].filter(Boolean).join(', ');
            entry(fields, 'Címzett', shipping.recipient_name);
            entry(fields, 'Telefonszám', shipping.phone);
            if (pickup) entry(fields, 'Csomagpont', shipping.pickup_point);
            entry(fields, pickup ? 'Csomagpont címe' : 'Szállítási cím', address);
            if (!pickup) entry(fields, 'Címrészlet', shipping.address_detail);
            entry(fields, 'Szállítási megjegyzés', shipping.delivery_note);
        } else {
            entry(fields, 'Szállítási cím', order.shipping_address);
        }

        const costs = element('dl', 'order-shipping-costs');
        if (order.shipping_method) {
            entry(costs, 'Termékek részösszege', formatMoney(order.subtotal));
            entry(costs, 'Szállítási díj', formatMoney(order.shipping_fee));
        }
        entry(costs, 'Végösszeg', formatMoney(order.total_price), 'customer-total');
        return { details, costs };
    }

    window.PetFitOrderShipping = { render };
})();
