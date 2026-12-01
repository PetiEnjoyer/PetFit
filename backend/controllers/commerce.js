const shop = require('../models/commerce');
const { lookupPostcode, readShipping } = require('../services/shipping-address');

const statuses = ['pending', 'processing', 'shipped', 'delivered', 'completed', 'cancelled'];

function badRequest(message) {
    throw Object.assign(new Error(message), { status: 400 });
}

function integer(value, label, min, max) {
    if ((typeof value !== 'number' && typeof value !== 'string') || !/^\d+$/.test(String(value))) {
        badRequest(`Érvénytelen ${label}.`);
    }
    const number = Number(value);
    if (number < min || number > max) badRequest(`Érvénytelen ${label}.`);
    return number;
}

function id(value, label) {
    return integer(value, label, 1, 4294967295);
}

function text(value, label, max) {
    if (typeof value !== 'string' || value.trim().length === 0 || value.trim().length > max) {
        badRequest(`A(z) ${label} 1–${max} karakter hosszú lehet.`);
    }
    return value.trim();
}

async function getCart(req, res) {
    res.json(await shop.getCart(req.user.id));
}

async function addToCart(req, res) {
    const { product_id, product_size_id, quantity = 1 } = req.body ?? {};
    const productId = id(product_id, 'termékazonosító');
    const sizeId = product_size_id == null ? null : id(product_size_id, 'méretazonosító');
    res.status(201).json(await shop.addToCart(req.user.id, productId, sizeId, integer(quantity, 'mennyiség', 1, 999)));
}

async function updateCart(req, res) {
    const quantity = integer(req.body?.quantity, 'mennyiség', 1, 999);
    res.json(await shop.updateCart(req.user.id, id(req.params.id, 'kosártétel-azonosító'), quantity));
}

async function removeFromCart(req, res) {
    await shop.removeFromCart(req.user.id, id(req.params.id, 'kosártétel-azonosító'));
    res.sendStatus(204);
}

async function getFavourites(req, res) {
    res.json(await shop.getFavourites(req.user.id));
}

async function addFavourite(req, res) {
    const product_id = id(req.body?.product_id, 'termékazonosító');
    await shop.addFavourite(req.user.id, product_id);
    res.status(201).json({ product_id });
}

async function removeFavourite(req, res) {
    await shop.removeFavourite(req.user.id, id(req.params.id, 'termékazonosító'));
    res.sendStatus(204);
}

async function getOrders(req, res) {
    res.json(await shop.findOrders({ userId: req.user.id }));
}

function getPostcode(req, res) {
    res.json(lookupPostcode(req.params.postalCode));
}

async function checkout(req, res) {
    res.status(201).json(await shop.checkout(req.user.id, readShipping(req.body)));
}

async function getAdminOrders(req, res) {
    res.json(await shop.findOrders({ admin: true }));
}

async function setOrderStatus(req, res) {
    const { status } = req.body ?? {};
    if (!statuses.includes(status)) badRequest('Érvénytelen rendelési állapot.');
    res.json(await shop.setOrderStatus(id(req.params.id, 'rendelésazonosító'), status));
}

async function getReviews(req, res) {
    res.json(await shop.getReviews(id(req.params.id, 'termékazonosító')));
}

async function addReview(req, res) {
    const rating = integer(req.body?.rating, 'értékelés (1–5 csillag)', 1, 5);
    const comment = text(req.body?.comment, 'vélemény', 1000);
    res.status(201).json(await shop.addReview(req.user.id, id(req.params.id, 'termékazonosító'), rating, comment));
}

module.exports = { getCart, addToCart, updateCart, removeFromCart, getFavourites, addFavourite,
    removeFavourite, getOrders, getPostcode, checkout, getAdminOrders, setOrderStatus, getReviews, addReview };
