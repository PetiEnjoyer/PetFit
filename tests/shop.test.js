const { before, after, test } = require('node:test');
const assert = require('node:assert/strict');
const { randomBytes } = require('node:crypto');
const fs = require('node:fs/promises');
const path = require('node:path');
const mysql = require('mysql2/promise');
const bcrypt = require('bcrypt');

const database = `petfit_test_${process.pid}_${randomBytes(4).toString('hex')}`;
process.env.DB_NAME = database;
process.env.COOKIE_SECURE = 'false';
process.env.FREE_SHIPPING_THRESHOLD = '15000';
process.env.COURIER_FEE = '1490';
process.env.PICKUP_POINT_FEE = '990';
const { pool, databaseOptions } = require('../backend/db');
const { setupDatabase } = require('../backend/setup-db');
const app = require('../backend/server');
const { uploadDirectory } = require('../backend/services/product-images');

let base;
let server;
let connection;
let ownsDatabase = false;
const uploads = [];

before(async () => {
    connection = await mysql.createConnection({ ...databaseOptions, database: undefined });
    const [existing] = await connection.execute('SELECT SCHEMA_NAME FROM information_schema.SCHEMATA WHERE SCHEMA_NAME = ?', [database]);
    assert.equal(existing.length, 0);
    ownsDatabase = true;
    await setupDatabase({ name: database });
    server = await new Promise((resolve, reject) => {
        const handle = app.listen(0, '127.0.0.1', error => error ? reject(error) : resolve(handle));
    });
    base = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
    try {
        if (server) await new Promise(resolve => server.close(resolve));
        await pool.end();
        for (const file of uploads) await fs.unlink(file);
        if (ownsDatabase) await connection.query('DROP DATABASE ??', [database]);
    } finally {
        if (connection) await connection.end();
    }
});

function client() {
    let cookie;
    return async (url, status = 200, method = 'GET', body) => {
        const headers = {};
        if (cookie) headers.Cookie = cookie;
        let payload = body;
        if (body !== undefined && !(body instanceof FormData)) {
            headers['Content-Type'] = 'application/json';
            payload = JSON.stringify(body);
        }
        const response = await fetch(base + url, { method, headers, body: payload, redirect: 'manual' });
        const updated = response.headers.get('set-cookie');
        if (updated) cookie = updated.split(';', 1)[0];
        const data = (response.headers.get('content-type') || '').includes('application/json')
            ? await response.json() : await response.text();
        assert.equal(response.status, status, `${method} ${url}\n${JSON.stringify(data).slice(0, 500)}`);
        return { data, headers: response.headers };
    };
}

const testPassword = 'Teszt-PetFit-2026!';
const courierDetails = {
    recipient_name: 'Teszt Elek', phone: '06 20 123 4567', postal_code: '1117',
    city: 'Budapest', street_address: 'Pázmány Péter sétány 1/A'
};
const courierOrder = { shipping_method: 'courier', shipping_details: courierDetails };
async function register(request, username) {
    const credentials = { username, email: `${username.toLowerCase()}@example.test`, password: testPassword };
    const { data, headers } = await request('/api/auth/register', 201, 'POST', credentials);
    assert.equal(data.user.role, 'user');
    assert.match(headers.get('set-cookie'), /HttpOnly/i);
    return { ...credentials, id: data.user.id };
}

async function adminClient() {
    const admin = client();
    const { data } = await admin('/api/auth/login', 200, 'POST', {
        email: 'admin@petfit.example', password: 'PetFitAdmin2026!'
    });
    assert.equal(data.user.role, 'admin');
    return admin;
}

test('Katalógus, keresés, útvonalak és helyi képek', async () => {
    const request = client();
    assert.equal((await request('/api/health')).data.database, 'ok');
    const { data: products } = await request('/api/products');
    assert.equal(products.length, 16);
    const { data: categories } = await request('/api/categories');
    assert.equal(categories.length, 8);
    const { data: dogs } = await request('/api/products?species=dog&category=felszereles&sort=price_asc');
    assert.equal(dogs.length, 2);
    assert(dogs.every(product => product.species === 'dog' && product.category_slug === 'felszereles'));
    assert(Number(dogs[0].price) < Number(dogs[1].price));
    const { data: matches } = await request('/api/products?search=kutyaham');
    assert.equal(matches.length, 1);
    assert.equal((await request(`/api/products/${matches[0].id}`)).data.sizes.length, 3);
    await request('/api/products/abc', 400);
    await request('/api/products/4294967295', 404);
    const images = ['/images/hero.jpg', ...products.map(product => product.image_url)];
    for (const image of images) {
        const response = await fetch(base + image);
        assert.equal(response.status, 200, image);
        assert.match(response.headers.get('content-type'), /^image\//);
        assert((await response.arrayBuffer()).byteLength > 0);
    }
    const home = await request('/');
    assert.match(home.data, /catalog\.js/);
    assert.match((await request('/admin.html', 302)).headers.get('location'), /^\/login\.html/);
});

test('Regisztráció, bcrypt, duplikált e-mail és munkamenet', async () => {
    const request = client();
    await request('/api/auth/register', 400, 'POST', { username: 'invalid', email: 'x', password: testPassword });
    const user = await register(request, 'AuthTeszt');
    const [[stored]] = await pool.execute('SELECT password_hash FROM users WHERE id = ?', [user.id]);
    assert.notEqual(stored.password_hash, user.password);
    assert(await bcrypt.compare(user.password, stored.password_hash));
    await request('/api/auth/register', 409, 'POST', { ...user, username: 'DuplicateEmail' });
    assert.equal((await request('/api/auth/me')).data.user.id, user.id);
    await request('/admin.html', 403);
    await request('/api/admin/orders', 403);
    await request('/api/products', 403, 'POST', { name: 'Tiltott' });
    await request('/api/auth/logout', 204, 'POST');
    assert.equal((await request('/api/auth/me')).data.user, null);
    await request('/api/auth/login', 401, 'POST', { email: user.email, password: 'hibas-jelszo' });
    assert.equal((await request('/api/auth/login', 200, 'POST', user)).data.user.id, user.id);
});

test('Kisállat-CRUD, tulajdonjog, dinamikus egyezés és méretajánlás', async () => {
    const request = client();
    const other = client();
    await register(request, 'PetTeszt');
    await register(other, 'MasikGazdi');
    const birth = new Date();
    birth.setUTCFullYear(birth.getUTCFullYear() - 3);
    const pet = { name: 'Bodri', species: 'dog', breed: 'Keverék', birth_date: birth.toISOString().slice(0, 10),
        weight: 12, size: 'medium', activity_level: 'medium', gender: 'male' };
    await request('/api/pets', 400, 'POST', { ...pet, weight: -1 });
    const id = (await request('/api/pets', 201, 'POST', pet)).data.pet.id;
    await request(`/api/pets/${id}`);
    await other(`/api/pets/${id}`, 404);
    await other('/api/pets/active', 404, 'PUT', { pet_id: id });
    await request('/api/pets/active', 200, 'PUT', { pet_id: id });
    assert.equal((await request('/api/pets')).data.active_pet_id, id);
    const [harness] = (await request('/api/products?search=kutyaham&sort=match')).data;
    assert.equal(harness.match.score, 100);
    assert.equal(harness.match.pet_name, 'Bodri');
    assert(harness.match.details.every(criterion => criterion.matched));
    assert.equal((await request(`/api/products/${harness.id}/match/${id}`)).data.score, 100);
    for (const species of ['reptile', 'fish']) {
        const { data: otherProducts } = await request(`/api/products?species=${species}`);
        assert(otherProducts.length > 0);
        assert(otherProducts.every(item => item.match === null));
        const productId = otherProducts[0].id;
        assert.equal((await request(`/api/products/${productId}`)).data.match, null);
        assert.equal((await request(`/api/products/${productId}/match/${id}`)).data, null);
    }
    await other(`/api/products/${harness.id}/match/${id}`, 404);
    assert.equal((await request(`/api/products/${harness.id}/size-recommendation?neck=34&chest=54`)).data.recommended.size_name, 'M');
    assert.equal((await request(`/api/products/${harness.id}/size-recommendation?neck=90&chest=90`)).data.recommended, null);
    await request(`/api/pets/${id}`, 200, 'PUT', { ...pet, activity_level: 'high' });
    assert.equal((await request(`/api/products/${harness.id}/match/${id}`)).data.score, 85);
    await request(`/api/pets/${id}`, 200, 'PUT', { ...pet, species: 'cat' });
    assert.equal((await request(`/api/products/${harness.id}/size-recommendation?neck=34&chest=54`)).data.recommended, null);
    assert.equal((await request(`/api/products/${harness.id}/size-recommendation?neck=34&chest=54&weight=12`)).data.recommended.size_name, 'M');
    await request(`/api/pets/${id}`, 204, 'DELETE');
    assert.equal((await request('/api/pets')).data.active_pet_id, null);
});

test('Admin kategória és termék CRUD, képfeltöltés, méret és szabály', async () => {
    const guest = client();
    const admin = await adminClient();
    await guest('/api/admin/images', 401, 'POST');
    await admin('/admin.html');
    const bad = new FormData();
    bad.append('image', new Blob(['plain text'], { type: 'image/png' }), 'fake.png');
    await admin('/api/admin/images', 400, 'POST', bad);
    const truncated = new FormData();
    truncated.append('image', new Blob([Buffer.from([0xff, 0xd8, 0xff]), Buffer.alloc(20)], { type: 'image/jpeg' }), 'broken.jpg');
    await admin('/api/admin/images', 400, 'POST', truncated);
    const large = new FormData();
    large.append('image', new Blob([Buffer.alloc(4 * 1024 * 1024 + 1)], { type: 'image/jpeg' }), 'large.jpg');
    await admin('/api/admin/images', 413, 'POST', large);
    const file = await fs.readFile(path.join(__dirname, '../Vizsgaremek/images/products/ham.jpg'));
    const image = new FormData();
    image.append('image', new Blob([file], { type: 'image/jpeg' }), 'ham.jpg');
    const { data: uploaded } = await admin('/api/admin/images', 201, 'POST', image);
    assert.match(uploaded.image_url, /^\/uploads\/products\/[0-9a-f-]{36}\.jpg$/);
    uploads.push(path.join(uploadDirectory, path.basename(uploaded.image_url)));
    const served = await fetch(base + uploaded.image_url);
    assert.equal(served.status, 200);
    assert.deepEqual(Buffer.from(await served.arrayBuffer()), file);
    const { data: category } = await admin('/api/categories', 201, 'POST', { name: 'Teszt kategória', slug: 'teszt' });
    await admin(`/api/categories/${category.id}`, 200, 'PUT', { name: 'Teszt felszerelés', slug: 'teszt' });
    const product = { name: 'Automata teszt hám', species: 'dog', category_id: category.id, price: '2490.50', stock: 0,
        description: 'API-teszttel létrehozott termék.', image_url: uploaded.image_url,
        sizes: [{ size_name: 'M', min_neck: 25, max_neck: 40, stock: 3 }],
        rules: [{ species: 'dog', pet_size: 'medium' }] };
    await admin('/api/products', 400, 'POST', { ...product, price: -1 });
    const { data: saved } = await admin('/api/products', 201, 'POST', product);
    const { data: detail } = await guest(`/api/products/${saved.id}`);
    assert.equal(Number(detail.available_stock), 3);
    assert.equal(detail.rules.length, 1);
    assert.equal((await guest('/api/products?category=teszt')).data[0].id, saved.id);
    await admin(`/api/products/${saved.id}`, 200, 'PUT', { sizes: [{ id: detail.sizes[0].id, size_name: 'M', stock: 2 }], image_url: '/images/products/ham.jpg' });
    const { data: changed } = await guest(`/api/products/${saved.id}`);
    assert.equal(changed.sizes[0].id, detail.sizes[0].id);
    assert.equal(Number(changed.available_stock), 2);
    await admin(`/api/products/${saved.id}`, 204, 'DELETE');
    await guest(`/api/products/${saved.id}`, 404);
    const { data: unused } = await admin('/api/categories', 201, 'POST', { name: 'Üres kategória', slug: 'ures' });
    await admin(`/api/categories/${unused.id}`, 204, 'DELETE');
});

test('Kedvencek, értékelés, méretes kosár, árpillanatkép és rendelési előzmény', async () => {
    const customer = client();
    const admin = await adminClient();
    await register(customer, 'VasarloTeszt');
    const { data: [harness] } = await customer('/api/products?search=kutyaham');
    const product = (await customer(`/api/products/${harness.id}`)).data;
    const size = product.sizes.find(row => row.size_name === 'M');
    await customer('/api/favourites', 201, 'POST', { product_id: harness.id });
    assert.equal((await customer('/api/favourites')).data[0].id, harness.id);
    await customer(`/api/favourites/${harness.id}`, 204, 'DELETE');
    assert.equal((await customer('/api/favourites')).data.length, 0);
    const review = { rating: 5, comment: 'Kényelmesen illeszkedik.' };
    await client()(`/api/products/${harness.id}/reviews`, 401, 'POST', review);
    await customer(`/api/products/${harness.id}/reviews`, 400, 'POST', { ...review, rating: 6 });
    await customer(`/api/products/${harness.id}/reviews`, 201, 'POST', review);
    await customer(`/api/products/${harness.id}/reviews`, 409, 'POST', review);
    assert((await customer(`/api/products/${harness.id}/reviews`)).data.some(item => item.comment === review.comment));
    await customer('/api/cart', 409, 'POST', { product_id: harness.id, quantity: 1 });
    await customer('/api/cart', 409, 'POST', { product_id: harness.id, product_size_id: size.id, quantity: size.stock + 1 });
    const { data: cart } = await customer('/api/cart', 201, 'POST', { product_id: harness.id, product_size_id: size.id, quantity: 1 });
    const cartId = cart.items[0].id;
    const { data: updated } = await customer(`/api/cart/${cartId}`, 200, 'PUT', { quantity: 2 });
    assert.equal(Number(updated.total_price), Number(product.price) * 2);
    const { data: order } = await customer('/api/orders', 201, 'POST', courierOrder);
    assert.equal(order.items[0].unit_price, product.price);
    assert.equal(order.items[0].size_name, 'M');
    assert.equal(order.shipping_method, 'courier');
    assert.equal(order.shipping_fee, '1490.00');
    assert.equal(order.subtotal, '13980.00');
    assert.equal(order.total_price, '15470.00');
    assert.equal((await customer('/api/cart')).data.items.length, 0);
    const after = (await customer(`/api/products/${harness.id}`)).data;
    assert.equal(after.sizes.find(row => row.id === size.id).stock, size.stock - 2);
    await admin(`/api/products/${harness.id}`, 200, 'PUT', { price: 7990 });
    assert.equal((await customer('/api/orders')).data[0].items[0].unit_price, product.price);
    assert((await admin('/api/admin/orders')).data.some(item => item.id === order.id));
    assert.equal((await admin(`/api/admin/orders/${order.id}/status`, 200, 'PUT', { status: 'shipped' })).data.status, 'shipped');
});

test('Részletes szállítási adatok, csomagponti díj és ingyenes szállítás a határértéktől', async () => {
    const customer = client();
    const admin = await adminClient();
    const demo = client();
    await demo('/api/auth/login', 200, 'POST', { email: 'demo@petfit.example', password: 'PetFitDemo2026!' });
    const [legacy] = (await demo('/api/orders')).data;
    assert.equal(legacy.shipping_method, null);
    assert.equal(legacy.shipping_fee, '0.00');
    assert.equal(legacy.shipping_details, null);
    assert.equal(legacy.subtotal, legacy.total_price);

    await register(customer, 'SzallitasTeszt');
    const [category] = (await admin('/api/categories')).data;
    const { data: product } = await admin('/api/products', 201, 'POST', {
        name: 'Szállítási teszttermék', category_id: category.id, species: 'dog', price: '7499.99', stock: 10
    });
    const addPair = () => customer('/api/cart', 201, 'POST', { product_id: product.id, quantity: 2 });
    const { data: below } = await addPair();
    assert.equal(below.total_price, '14999.98');
    assert.equal(below.shipping.free_threshold, '15000.00');
    assert.equal(below.shipping.remaining, '0.02');
    assert.deepEqual(below.shipping.methods.map(({ id, fee }) => [id, fee]), [
        ['courier', '1490.00'], ['pickup_point', '990.00']
    ]);

    const details = { ...courierDetails, pickup_point: 'Minta csomagpont' };
    await customer('/api/orders', 400, 'POST', { shipping_method: 'missing', shipping_details: details });
    await customer('/api/orders', 400, 'POST', { shipping_method: 'pickup_point', shipping_details: { ...details, pickup_point: '' } });
    await customer('/api/orders', 400, 'POST', { shipping_method: 'courier', shipping_details: { ...details, postal_code: 'ABC' } });
    await customer('/api/orders', 400, 'POST', { shipping_method: 'courier', shipping_details: { ...details, phone: 'tel' } });

    const { data: paid } = await customer('/api/orders', 201, 'POST', {
        shipping_method: 'pickup_point', shipping_details: details, shipping_fee: 0, total_price: 1
    });
    assert.equal(paid.shipping_method_label, 'Csomagponti átvétel');
    assert.equal(paid.shipping_fee, '990.00');
    assert.equal(paid.subtotal, '14999.98');
    assert.equal(paid.total_price, '15989.98');
    assert.equal(paid.shipping_details.pickup_point, 'Minta csomagpont');
    assert.equal(paid.shipping_address, 'Minta csomagpont, 1117 Budapest, Pázmány Péter sétány 1/A');
    assert.equal((await admin('/api/admin/orders')).data.find(order => order.id === paid.id).shipping_details.phone, '+36201234567');

    // A végösszeg az esetleg megváltozott ár alapján, a pénztár tranzakciójában dől el.
    await addPair();
    await admin(`/api/products/${product.id}`, 200, 'PUT', { price: 7500 });
    const { data: boundary } = await customer('/api/cart');
    assert.equal(boundary.total_price, '15000.00');
    assert.equal(boundary.shipping.remaining, '0.00');
    assert(boundary.shipping.methods.every(method => method.fee === '0.00'));
    const { data: free } = await customer('/api/orders', 201, 'POST', {
        shipping_method: 'courier', shipping_details: { ...details, address_detail: '2. emelet 5.', delivery_note: 'Kapucsengő: 5' }
    });
    assert.equal(free.shipping_fee, '0.00');
    assert.equal(free.total_price, '15000.00');
    assert.equal(free.shipping_details.address_detail, '2. emelet 5.');
    assert.equal(free.shipping_details.delivery_note, 'Kapucsengő: 5');
    assert.equal(free.shipping_details.pickup_point, '');
    assert.equal((await customer('/api/orders')).data.find(order => order.id === paid.id).shipping_fee, '990.00');
});

test('A rendelés ellenőrzi a magyar irányítószámot, a települést és a szállítási mezőket', async () => {
    const request = client();
    await request('/api/shipping/postcodes/8000', 401);
    await register(request, 'CimValidacio');
    const { data: cityData } = await request('/api/shipping/postcodes/8000');
    assert.equal(cityData.postal_code, '8000');
    assert(cityData.cities.includes('Székesfehérvár'));
    const { data: multi } = await request('/api/shipping/postcodes/2066');
    assert(multi.cities.includes('Szár') && multi.cities.includes('Újbarok'));
    assert.equal((await request('/api/shipping/postcodes/9999', 404)).data.field, 'postal_code');
    assert.equal((await request('/api/shipping/postcodes/ABC', 400)).data.field, 'postal_code');

    const [item] = (await request('/api/products?species=fish')).data;
    await request('/api/cart', 201, 'POST', { product_id: item.id });
    const invalidFields = [
        ['recipient_name', '123123123'], ['recipient_name', 'Tibor'], ['phone', '1234567890'],
        ['postal_code', '1312'], ['city', '232312'], ['city', 'Debrecen'],
        ['street_address', 'r1334124'], ['street_address', 'Városház tér'], ['street_address', 'utca 1.']
    ];
    for (const [field, value] of invalidFields) {
        const response = await request('/api/orders', 400, 'POST', {
            shipping_method: 'courier', shipping_details: { ...courierDetails, [field]: value }
        });
        assert.equal(response.data.field, field, value);
    }
    await request('/api/orders', 400, 'POST', { shipping_address: '8000 232312, r1334124' });
    await request('/api/orders', 400, 'POST', { shipping_method: 'courier', shipping_address: '1117 Budapest' });
    assert.equal((await request('/api/cart')).data.items.length, 1);
    assert.equal((await request('/api/orders')).data.length, 0);

    const { data: order } = await request('/api/orders', 201, 'POST', {
        shipping_method: 'courier', shipping_details: {
            ...courierDetails, recipient_name: 'Dr. Őri-Nagy Anna', postal_code: '8000',
            city: 'székesfehérvár', street_address: 'Városház tér 1.'
        }
    });
    assert.equal(order.shipping_address, '8000 Székesfehérvár, Városház tér 1.');
    assert.equal(order.shipping_details.phone, '+36201234567');
});

test('Két párhuzamos rendelésből egy foglalhatja le az utolsó darabot', async () => {
    const admin = await adminClient();
    const [category] = (await admin('/api/categories')).data;
    const { data: product } = await admin('/api/products', 201, 'POST', {
        name: 'Készletverseny-próba', category_id: category.id, species: 'dog', price: 100, stock: 1
    });
    const customers = [client(), client()];
    await Promise.all(customers.map((request, i) => register(request, `Rendelo${i}`)));
    await Promise.all(customers.map(request => request('/api/cart', 201, 'POST', { product_id: product.id })));
    // Mindkét valódi felhasználói munkamenetből ugyanabban a pillanatban indul a checkout.
    const responses = await Promise.allSettled(customers.map(request => request('/api/orders', 201, 'POST', courierOrder)));
    assert.equal(responses.filter(result => result.status === 'fulfilled').length, 1);
    const rejected = responses.find(result => result.status === 'rejected');
    assert.equal(rejected.reason.actual, 409);
    assert.equal((await admin(`/api/products/${product.id}`)).data.stock, 0);
});
