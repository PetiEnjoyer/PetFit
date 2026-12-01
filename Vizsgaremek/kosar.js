(() => {
    const { api, element, formatMoney, link, setStatus } = window.PetFit;
    const { withUser, reportError } = window.PetFitAccount;
    const status = document.querySelector('#page-status');
    const list = document.querySelector('#cart-list');
    const checkout = document.querySelector('#checkout-form');
    const checkoutStatus = document.querySelector('#checkout-status');
    const methods = document.querySelector('#shipping-method-options');
    const submit = document.querySelector('#checkout-submit');
    const pickupField = document.querySelector('#shipping-pickup-field');
    const pickupPoint = document.querySelector('#shipping-pickup-point');
    const addressDetailField = document.querySelector('#shipping-address-detail-field');
    const addressDetail = document.querySelector('#shipping-address-detail');
    const shippingAddressHeading = document.querySelector('#shipping-address-heading');
    const subtotalAmount = document.querySelector('#cart-subtotal');
    const shippingAmount = document.querySelector('#cart-shipping-fee');
    const totalAmount = document.querySelector('#cart-total');
    const freeProgress = document.querySelector('#shipping-free-progress');
    const postalCode = document.querySelector('#shipping-postal-code');
    const city = document.querySelector('#shipping-city');
    const postcodeStatus = document.querySelector('#postcode-lookup-status');
    const postcodeRetry = document.querySelector('#postcode-lookup-retry');
    const detailFields = ['recipient_name', 'phone', 'postal_code', 'city', 'street_address', 'address_detail', 'delivery_note', 'pickup_point'];

    let busy = false;
    let cart;
    let requestedPostcode = null;
    let validPostcode = '';
    let lookupTimer;
    let lookupController;

    function cartRow(item) {
        const row = element('li', 'customer-row');
        row.dataset.cartItemId = item.id;
        const name = element('h2');
        name.append(link('/termek.html?id=' + encodeURIComponent(item.product_id), item.name));

        const form = element('form', 'customer-actions');
        form.method = 'post';
        const label = element('label', 'field-label', 'Mennyiség');
        const quantity = element('input', 'quantity-input');
        const update = element('button', 'button', 'Frissítés');
        const remove = element('button', 'button', 'Eltávolítás');
        quantity.type = 'number';
        quantity.name = 'quantity';
        quantity.id = 'cart-quantity-' + item.id;
        quantity.min = '1';
        quantity.max = String(Math.min(Number(item.stock), 999));
        quantity.step = '1';
        quantity.value = item.quantity;
        quantity.required = true;
        label.htmlFor = quantity.id;
        update.type = 'submit';
        update.disabled = Number(item.stock) < 1;
        remove.type = 'button';
        form.addEventListener('submit', event => {
            event.preventDefault();
            const body = { quantity: quantity.valueAsNumber };
            mutate(() => api('/api/cart/' + item.id, { method: 'PUT', body }), 'A mennyiség frissítve.');
        });
        remove.addEventListener('click', () => {
            mutate(() => api('/api/cart/' + item.id, { method: 'DELETE' }), 'A tétel törölve a kosárból.');
        });

        form.append(label, quantity, update, remove);
        row.append(name);
        if (item.size_name) row.append(element('p', 'customer-subtle', 'Méret · ' + item.size_name));
        row.append(element('p', 'customer-subtle', formatMoney(item.price) + ' / db'),
            element('p', 'customer-total', formatMoney(item.line_total)));
        if (Number(item.stock) < Number(item.quantity)) {
            row.append(element('p', 'status', 'Elérhető készlet: ' + item.stock + ' db.'));
        }
        row.append(form);
        return row;
    }

    function clearFieldError(field) {
        const errorId = field.id + '-error';
        const hint = document.getElementById(errorId);
        if (!hint) return;
        hint.remove();
        field.removeAttribute('aria-invalid');
        const descriptions = (field.getAttribute('aria-describedby') ?? '').split(/\s+/).filter(id => id && id !== errorId);
        if (descriptions.length) field.setAttribute('aria-describedby', descriptions.join(' '));
        else field.removeAttribute('aria-describedby');
    }

    function showFieldError(field, message) {
        clearFieldError(field);
        const hint = element('small', 'checkout-field-error', message);
        hint.id = field.id + '-error';
        const insertionPoint = field.type === 'radio' ? field.closest('label') : field;
        insertionPoint.after(hint);
        const descriptions = field.getAttribute('aria-describedby');
        field.setAttribute('aria-describedby', [descriptions, hint.id].filter(Boolean).join(' '));
        field.setAttribute('aria-invalid', 'true');
        field.focus();
    }

    function reportCheckoutField(error) {
        if (error.status !== 400 || typeof error.field !== 'string') return false;
        const name = error.field.replace(/^shipping_details\./, '');
        const field = name === 'shipping_method'
            ? methods.querySelector('input:checked') || methods.querySelector('input')
            : detailFields.includes(name) ? checkout.elements.namedItem(name) : null;
        if (!field || field.disabled || field.closest('[hidden]')) return false;
        setStatus(checkoutStatus);
        showFieldError(field, error.message);
        return true;
    }

    function setCityOptions(names, placeholder) {
        const options = [];
        if (names.length !== 1) {
            const empty = element('option', '', placeholder);
            empty.value = '';
            options.push(empty);
        }
        for (const name of names) {
            const option = element('option', '', name);
            option.value = name;
            options.push(option);
        }
        city.replaceChildren(...options);
        city.disabled = !names.length;
    }

    function queuePostcodeLookup(retry = false) {
        const code = postalCode.value.trim();
        if (!retry && code === requestedPostcode) return;
        requestedPostcode = code;
        validPostcode = '';
        clearTimeout(lookupTimer);
        lookupController?.abort();
        clearFieldError(postalCode);
        clearFieldError(city);
        postalCode.removeAttribute('aria-invalid');
        postcodeRetry.hidden = true;
        setStatus(postcodeStatus);

        if (!/^[1-9]\d{3}$/.test(code)) {
            setCityOptions([], 'Előbb add meg az irányítószámot');
            if (code.length === 4) {
                postalCode.setAttribute('aria-invalid', 'true');
                setStatus(postcodeStatus, 'Adj meg egy érvényes magyar irányítószámot.');
            }
            return;
        }

        setCityOptions([], 'Település keresése…');
        setStatus(postcodeStatus, 'Település keresése…', 'loading');
        const controller = new AbortController();
        lookupController = controller;
        lookupTimer = setTimeout(() => loadCities(code, controller.signal), retry ? 0 : 200);
    }

    async function loadCities(code, signal) {
        try {
            const result = await api('/api/shipping/postcodes/' + code, { signal });
            if (signal.aborted || code !== postalCode.value.trim()) return;
            if (result?.postal_code !== code || !Array.isArray(result.cities) || !result.cities.length) {
                throw new Error('A településlista nem elérhető.');
            }
            setCityOptions(result.cities, 'Válassz települést');
            validPostcode = code;
            setStatus(postcodeStatus, result.cities.length === 1
                ? 'A települést kiválasztottuk.'
                : 'Válassz az irányítószámhoz tartozó települések közül.', 'success');
        } catch (error) {
            if (signal.aborted || code !== postalCode.value.trim()) return;
            setCityOptions([], 'A település nem választható');
            if (error.status === 401) {
                reportError(postcodeStatus, error);
            } else if (error.status === 400 || error.status === 404) {
                postalCode.setAttribute('aria-invalid', 'true');
                setStatus(postcodeStatus, error.status === 404
                    ? 'Ehhez az irányítószámhoz nem található település.'
                    : 'Adj meg egy érvényes magyar irányítószámot.');
            } else {
                postcodeRetry.hidden = false;
                setStatus(postcodeStatus, 'A településeket most nem sikerült betölteni. Próbáld újra.');
            }
        }
    }

    function hasValidCity() {
        return validPostcode === postalCode.value.trim() && !city.disabled && Boolean(city.value);
    }

    function selectedMethodId() {
        return methods.querySelector('input:checked')?.value;
    }

    function updateSummary() {
        const shipping = cart?.shipping;
        const method = shipping?.methods.find(option => option.id === selectedMethodId());
        const pickup = method?.id === 'pickup_point';
        pickupField.hidden = !pickup;
        pickupPoint.disabled = !pickup;
        pickupPoint.required = pickup;
        addressDetailField.hidden = pickup;
        addressDetail.disabled = pickup;
        shippingAddressHeading.textContent = pickup ? 'Csomagpont címe' : 'Szállítási cím';
        submit.disabled = busy || !method || !cart.items.length;

        subtotalAmount.value = formatMoney(cart.total_price);
        shippingAmount.value = method ? formatMoney(method.fee) : '–';
        totalAmount.value = method ? formatMoney(Number(cart.total_price) + Number(method.fee)) : '–';
        freeProgress.hidden = !shipping;
        if (!shipping) return;
        freeProgress.textContent = Number(shipping.remaining) > 0
            ? 'Még ' + formatMoney(shipping.remaining) + ' hiányzik az ingyenes szállításhoz (' + formatMoney(shipping.free_threshold) + ' értékhatár).'
            : 'A kosarad elérte az ingyenes szállítás értékhatárát.';
    }

    function renderMethods(options) {
        const previous = selectedMethodId();
        const selected = options.find(method => method.id === previous) || options[0];
        const rows = options.map(method => {
            const row = element('label', 'checkout-method');
            const input = element('input');
            input.type = 'radio';
            input.name = 'shipping_method';
            input.id = 'shipping-method-' + method.id;
            input.value = method.id;
            input.checked = method === selected;
            input.required = true;
            const fee = Number(method.fee) === 0 ? 'Ingyenes' : formatMoney(method.fee);
            row.append(input, element('span', '', method.label), element('strong', '', fee));
            return row;
        });
        methods.replaceChildren(...rows);
        updateSummary();
    }

    async function refresh() {
        cart = await api('/api/cart');
        list.replaceChildren(...cart.items.map(cartRow));
        document.querySelector('#cart-empty').hidden = cart.items.length > 0;
        document.querySelector('#checkout').hidden = cart.items.length === 0;
        renderMethods(cart.shipping?.methods ?? []);
        setStatus(checkoutStatus);
        if (cart.items.length && !cart.shipping?.methods.length) {
            throw new Error('A szállítási módokat nem sikerült betölteni.');
        }
    }

    async function mutate(work, message, feedback = status) {
        if (busy) return;
        busy = true;
        submit.disabled = true;
        const buttons = [...list.querySelectorAll('button:enabled')];
        buttons.forEach(button => { button.disabled = true; });
        try {
            await work();
            if (message) {
                await refresh();
                setStatus(status, message, 'success');
            }
        } catch (error) {
            if (feedback !== checkoutStatus || !reportCheckoutField(error)) reportError(feedback, error);
        } finally {
            busy = false;
            buttons.forEach(button => { button.disabled = false; });
            updateSummary();
        }
    }

    methods.addEventListener('change', () => {
        methods.querySelectorAll('input').forEach(clearFieldError);
        updateSummary();
    });
    postalCode.addEventListener('input', () => queuePostcodeLookup());
    postalCode.addEventListener('change', () => queuePostcodeLookup());
    postcodeRetry.addEventListener('click', () => {
        postalCode.focus();
        queuePostcodeLookup(true);
    });
    checkout.addEventListener('input', event => {
        clearFieldError(event.target);
        if (!busy && checkoutStatus.dataset.state === 'error') setStatus(checkoutStatus);
    });
    city.addEventListener('change', () => clearFieldError(city));
    checkout.addEventListener('submit', event => {
        event.preventDefault();
        if (!hasValidCity()) {
            queuePostcodeLookup();
            setStatus(checkoutStatus, 'A rendeléshez válassz érvényes települést az irányítószámhoz.');
            (city.disabled ? postalCode : city).focus();
            return;
        }
        const fields = new FormData(checkout);
        const shippingMethod = selectedMethodId();
        if (!shippingMethod) return;

        const shippingDetails = {};
        for (const field of detailFields) {
            const value = fields.get(field);
            if (value !== null) shippingDetails[field] = value.trim();
        }
        mutate(async () => {
            setStatus(checkoutStatus, 'Rendelés rögzítése…', 'loading');
            const data = await api('/api/orders', {
                method: 'POST',
                body: { shipping_method: shippingMethod, shipping_details: shippingDetails }
            });
            location.assign('/rendelesek.html?created=' + encodeURIComponent((data.order ?? data).id));
        }, undefined, checkoutStatus);
    });

    withUser(async () => {
        setStatus(status, 'A kosár betöltése…', 'loading');
        await refresh();
        if (postalCode.value) queuePostcodeLookup();
        setStatus(status);
    });
})();
