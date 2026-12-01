const { api, element, formatMoney, setStatus, speciesLabels, sizeLabels, activityLabels } = window.PetFit;

const productForm = document.querySelector('#product-form');
const categoryForm = document.querySelector('#category-form');
const productFields = productForm.querySelector('.admin-fields');
const categoryFields = categoryForm.querySelector('.admin-fields');
const productStatus = document.querySelector('#product-form-status');
const categoryStatus = document.querySelector('#category-form-status');
const productList = document.querySelector('#product-records');
const categoryList = document.querySelector('#category-records');
const orderList = document.querySelector('#order-records');
const sizeRows = document.querySelector('#product-sizes');
const ruleRows = document.querySelector('#product-rules');
const search = document.querySelector('#admin-product-search');

let products = [];
let categories = [];
let editingProduct = null;
let editingCategory = null;
let productSelection = 0;

const orderStatuses = {
    pending: 'Függőben',
    processing: 'Feldolgozás alatt',
    shipped: 'Feladva',
    delivered: 'Kézbesítve',
    completed: 'Teljesítve',
    cancelled: 'Lemondva'
};

function showStatus(node, message = '', state = 'error') {
    setStatus(node, message, state);
    node.hidden = !message;
}

function addOptions(select, pairs, emptyLabel) {
    const options = pairs.map(([value, label]) => new Option(label, value));
    if (emptyLabel) options.unshift(new Option(emptyLabel, ''));
    select.replaceChildren(...options);
}

function getFields(container) {
    return Object.fromEntries(Array.from(container.querySelectorAll('[name]'), field => [field.name, field.value]));
}

function fillFields(container, values) {
    for (const field of container.querySelectorAll('[name]')) {
        if (values[field.name] != null) field.value = values[field.name];
    }
}

function focusForm(form) {
    form.scrollIntoView({ block: 'start' });
    form.querySelector('input').focus({ preventScroll: true });
}

function updateSizeStockField() {
    document.querySelector('#base-stock').hidden = sizeRows.children.length > 0;
}

function appendRow(type, data = {}) {
    const list = type === 'size' ? sizeRows : ruleRows;
    if (list.children.length >= 50) {
        showStatus(productStatus, 'Legfeljebb 50 sor adható meg.');
        return;
    }

    const row = document.querySelector(`#${type}-row`).content.firstElementChild.cloneNode(true);
    if (type === 'rule') {
        addOptions(row.querySelector('[name="species"]'), Object.entries(speciesLabels), 'Bármely állatfaj');
        addOptions(row.querySelector('[name="pet_size"]'), Object.entries(sizeLabels), 'Bármely testméret');
        addOptions(row.querySelector('[name="activity_level"]'), Object.entries(activityLabels), 'Bármely aktivitás');
    }
    if (type === 'size' && data.id) row.dataset.id = data.id;
    fillFields(row, data);
    row.querySelector('[data-remove]').addEventListener('click', () => {
        row.remove();
        updateSizeStockField();
        document.querySelector(`#add-${type}`).focus();
    });
    list.append(row);
    updateSizeStockField();
    return row;
}

function makeRecord(name, details, selected, onClick) {
    const item = element('li');
    const button = element('button', 'admin-record');
    button.type = 'button';
    if (selected) button.setAttribute('aria-current', 'true');
    button.append(element('strong', '', name), element('span', '', details));
    button.addEventListener('click', onClick);
    item.append(button);
    return item;
}

function renderProducts() {
    const term = search.value.trim().toLocaleLowerCase('hu');
    const matches = products.filter(product =>
        `${product.name} ${product.category_name}`.toLocaleLowerCase('hu').includes(term)
    );
    productList.replaceChildren(...matches.map(product => {
        const info = `${product.category_name} · ${formatMoney(product.price)} · ${product.available_stock} db`;
        return makeRecord(product.name, info, product.id === editingProduct, () => selectProduct(product.id));
    }));
    showStatus(document.querySelector('#products-status'), matches.length ? '' : 'Nincs megjeleníthető termék.', 'info');
}

async function loadProducts() {
    const status = document.querySelector('#products-status');
    showStatus(status, 'Termékek betöltése…', 'info');
    try {
        products = await api('/api/products');
        renderProducts();
    } catch (error) {
        showStatus(status, error.message);
    }
}

function editProduct(product) {
    editingProduct = product?.id ?? null;
    productForm.reset();
    showStatus(productStatus);
    sizeRows.replaceChildren();
    ruleRows.replaceChildren();
    document.querySelector('#product-form-title').textContent = product ? 'Termék szerkesztése' : 'Új termék';
    document.querySelector('#delete-product').hidden = !product;
    if (product) {
        fillFields(productFields, product);
        product.sizes.forEach(size => appendRow('size', size));
        product.rules.forEach(rule => appendRow('rule', rule));
    }
    updateSizeStockField();
    renderProducts();
}

async function selectProduct(id) {
    if (productForm.dataset.busy) return;
    const selection = ++productSelection;
    if (id == null) {
        editProduct(null);
        focusForm(productForm);
        return;
    }
    showStatus(productStatus, 'Termék betöltése…', 'info');
    try {
        const product = await api(`/api/products/${id}`);
        if (selection !== productSelection || productForm.dataset.busy) return;
        editProduct(product);
        focusForm(productForm);
    } catch (error) {
        if (selection === productSelection) showStatus(productStatus, error.message);
    }
}

function setBusy(form, busy) {
    if (busy) form.dataset.busy = 'true';
    else delete form.dataset.busy;
    for (const button of form.querySelectorAll('button')) button.disabled = busy;
}

async function saveProduct(event) {
    event.preventDefault();
    if (productForm.dataset.busy) return;
    setBusy(productForm, true);
    showStatus(productStatus, 'Termék mentése…', 'info');
    try {
        const body = getFields(productFields);
        body.sizes = Array.from(sizeRows.children, row => ({ ...getFields(row), ...(row.dataset.id ? { id: row.dataset.id } : {}) }));
        body.rules = Array.from(ruleRows.children, getFields);
        const path = editingProduct ? `/api/products/${editingProduct}` : '/api/products';
        const product = await api(path, { method: editingProduct ? 'PUT' : 'POST', body });
        editProduct(product);
        showStatus(productStatus, 'A termék mentve.', 'success');
        await loadProducts();
    } catch (error) {
        showStatus(productStatus, error.message);
    } finally {
        setBusy(productForm, false);
    }
}

async function deleteProduct() {
    if (!editingProduct || productForm.dataset.busy || !window.confirm('Törlöd ezt a terméket a webshopból?')) return;
    setBusy(productForm, true);
    try {
        await api(`/api/products/${editingProduct}`, { method: 'DELETE' });
        editProduct(null);
        showStatus(productStatus, 'A termék törölve.', 'success');
        await loadProducts();
    } catch (error) {
        showStatus(productStatus, error.message);
    } finally {
        setBusy(productForm, false);
    }
}

async function uploadProductImage() {
    const fileInput = document.querySelector('#product-image');
    if (!fileInput.files.length) {
        showStatus(productStatus, 'Előbb válassz egy képfájlt.');
        return;
    }
    if (productForm.dataset.busy) return;
    setBusy(productForm, true);
    showStatus(productStatus, 'Kép feltöltése…', 'info');
    try {
        const body = new FormData();
        body.append('image', fileInput.files[0]);
        const response = await fetch('/api/admin/images', { method: 'POST', body });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || 'A kép feltöltése sikertelen.');
        productFields.querySelector('[name="image_url"]').value = data.image_url;
        fileInput.value = '';
        showStatus(productStatus, 'A kép feltöltve. Mentsd a terméket a kép hozzárendeléséhez.', 'success');
    } catch (error) {
        showStatus(productStatus, error.message);
    } finally {
        setBusy(productForm, false);
    }
}

function renderCategories() {
    categoryList.replaceChildren(...categories.map(category =>
        makeRecord(category.name, category.slug, category.id === editingCategory, () => editCategory(category, true))
    ));
    const select = productFields.querySelector('[name="category_id"]');
    const previous = select.value;
    addOptions(select, categories.map(category => [category.id, category.name]), 'Válassz kategóriát');
    if (categories.some(category => String(category.id) === previous)) select.value = previous;
    showStatus(document.querySelector('#categories-status'), categories.length ? '' : 'Még nincs kategória.', 'info');
}

async function loadCategories() {
    const status = document.querySelector('#categories-status');
    showStatus(status, 'Kategóriák betöltése…', 'info');
    try {
        categories = await api('/api/categories');
        renderCategories();
    } catch (error) {
        showStatus(status, error.message);
    }
}

function editCategory(category, focus = false) {
    if (focus && categoryForm.dataset.busy) return;
    editingCategory = category?.id ?? null;
    categoryForm.reset();
    showStatus(categoryStatus);
    document.querySelector('#category-form-title').textContent = category ? 'Kategória szerkesztése' : 'Új kategória';
    document.querySelector('#delete-category').hidden = !category;
    if (category) fillFields(categoryFields, category);
    renderCategories();
    if (focus) focusForm(categoryForm);
}

async function saveCategory(event) {
    event.preventDefault();
    if (categoryForm.dataset.busy) return;
    setBusy(categoryForm, true);
    showStatus(categoryStatus, 'Kategória mentése…', 'info');
    try {
        const path = editingCategory ? `/api/categories/${editingCategory}` : '/api/categories';
        const category = await api(path, { method: editingCategory ? 'PUT' : 'POST', body: getFields(categoryFields) });
        editCategory(category);
        showStatus(categoryStatus, 'A kategória mentve.', 'success');
        await Promise.all([loadCategories(), loadProducts()]);
    } catch (error) {
        showStatus(categoryStatus, error.message);
    } finally {
        setBusy(categoryForm, false);
    }
}

async function deleteCategory() {
    if (!editingCategory || categoryForm.dataset.busy || !window.confirm('Törlöd ezt a kategóriát?')) return;
    setBusy(categoryForm, true);
    try {
        await api(`/api/categories/${editingCategory}`, { method: 'DELETE' });
        editCategory(null);
        showStatus(categoryStatus, 'A kategória törölve.', 'success');
        await loadCategories();
    } catch (error) {
        showStatus(categoryStatus, error.message);
    } finally {
        setBusy(categoryForm, false);
    }
}

function makeOrder(order) {
    const card = element('article', 'panel admin-order');
    card.dataset.orderId = order.id;
    const date = new Date(order.created_at).toLocaleString('hu-HU', { dateStyle: 'medium', timeStyle: 'short' });
    const shipping = window.PetFitOrderShipping.render(order);
    card.append(element('h3', '', `#${order.id} rendelés`), element('p', '', `${order.username} · ${date}`), shipping.details);

    const items = element('ul', 'admin-order-items');
    for (const item of order.items) {
        const name = item.size_name ? `${item.product_name} (${item.size_name})` : item.product_name;
        items.append(element('li', '', `${item.quantity} × ${name} · ${formatMoney(item.unit_price)} / db`));
    }

    const form = element('form', 'admin-order-form');
    const label = element('label', '', 'Rendelési állapot');
    const select = element('select');
    addOptions(select, Object.entries(orderStatuses));
    select.value = order.status;
    label.append(select);
    const save = element('button', 'button', 'Állapot mentése');
    save.type = 'submit';
    const status = element('p', 'status');
    status.role = 'status';
    status.hidden = true;
    form.append(label, save, status);
    form.addEventListener('submit', async event => {
        event.preventDefault();
        save.disabled = true;
        select.disabled = true;
        try {
            const updated = await api(`/api/admin/orders/${order.id}/status`, { method: 'PUT', body: { status: select.value } });
            select.value = updated.status;
            showStatus(status, 'A rendelési állapot mentve.', 'success');
        } catch (error) {
            showStatus(status, error.message);
        } finally {
            select.disabled = false;
            save.disabled = false;
        }
    });
    card.append(items, shipping.costs, form);
    return card;
}

async function loadOrders() {
    const status = document.querySelector('#orders-status');
    showStatus(status, 'Rendelések betöltése…', 'info');
    try {
        const orders = await api('/api/admin/orders');
        orderList.replaceChildren(...orders.map(makeOrder));
        showStatus(status, orders.length ? '' : 'Még nincs rendelés.', 'info');
    } catch (error) {
        showStatus(status, error.message);
    }
}

addOptions(productFields.querySelector('[name="species"]'), Object.entries(speciesLabels), 'Válassz állatfajt');
search.addEventListener('input', renderProducts);
productForm.addEventListener('submit', saveProduct);
categoryForm.addEventListener('submit', saveCategory);
document.querySelector('#new-product').addEventListener('click', () => selectProduct(null));
document.querySelector('#new-category').addEventListener('click', () => editCategory(null, true));
document.querySelector('#delete-product').addEventListener('click', deleteProduct);
document.querySelector('#delete-category').addEventListener('click', deleteCategory);
document.querySelector('#upload-image').addEventListener('click', uploadProductImage);
document.querySelector('#add-size').addEventListener('click', () => appendRow('size')?.querySelector('input').focus());
document.querySelector('#add-rule').addEventListener('click', () => appendRow('rule')?.querySelector('select').focus());
loadProducts();
loadCategories();
loadOrders();
