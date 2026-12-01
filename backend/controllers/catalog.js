const catalog = require('../models/catalog');
const { findActivePet, findPet } = require('../models/pets');
const { matchProduct, recommendSize } = require('../services/matching');
const { parseId, parseFilters, parseCategory, parseProduct, parseMeasurements } = require('../services/catalog-validation');

async function listProducts(req, res) {
    const filters = parseFilters(req.query);
    const [products, pet] = await Promise.all([
        catalog.findProducts(filters),
        req.user ? findActivePet(req.user.id) : null
    ]);
    const productRules = new Map();
    if (pet) {
        const rules = await catalog.findRules(products.map(product => product.id));
        for (const rule of rules) {
            if (!productRules.has(rule.product_id)) productRules.set(rule.product_id, []);
            productRules.get(rule.product_id).push(rule);
        }
    }
    for (const product of products) {
        product.match = matchProduct(product.species, productRules.get(product.id) || [], pet);
    }
    if (filters.sort === 'match') {
        products.sort((first, second) => (second.match?.score ?? -1) - (first.match?.score ?? -1));
    }
    res.json(products);
}

function productId(req) {
    return parseId(req.params.id, 'termékazonosító');
}

function missingProduct(res) {
    return res.status(404).json({ error: 'A termék nem található.' });
}

async function getProduct(req, res) {
    const product = await catalog.findProductById(productId(req));
    if (!product) return missingProduct(res);
    const pet = req.user ? await findActivePet(req.user.id) : null;
    product.match = matchProduct(product.species, product.rules, pet);
    res.json(product);
}

async function getMatch(req, res) {
    const id = productId(req);
    const petId = parseId(req.params.petId, 'kisállat-azonosító');
    const pet = await findPet(req.user.id, petId);
    if (!pet) return res.status(404).json({ error: 'A kisállat nem található.' });

    const product = await catalog.findProductById(id);
    if (!product) return missingProduct(res);
    res.json(matchProduct(product.species, product.rules, pet));
}

async function getSizeRecommendation(req, res) {
    const id = productId(req);
    const measurements = parseMeasurements(req.query);
    const product = await catalog.findProductById(id);
    if (!product) return missingProduct(res);

    if (measurements.weight == null && req.user) {
        const pet = await findActivePet(req.user.id);
        if (pet?.species === product.species) measurements.weight = Number(pet.weight);
    }
    res.json({ recommended: recommendSize(product.sizes, measurements) });
}

async function listCategories(req, res) {
    res.json(await catalog.findCategories());
}

async function createCategory(req, res) {
    const category = await catalog.saveCategory(null, parseCategory(req.body));
    res.status(201).json(category);
}

async function updateCategory(req, res) {
    const category = await catalog.saveCategory(parseId(req.params.id, 'kategóriaazonosító'), parseCategory(req.body));
    if (!category) return res.status(404).json({ error: 'A kategória nem található.' });
    res.json(category);
}

async function removeCategory(req, res) {
    const deleted = await catalog.deleteCategory(parseId(req.params.id, 'kategóriaazonosító'));
    if (!deleted) return res.status(404).json({ error: 'A kategória nem található.' });
    res.status(204).end();
}

async function createProduct(req, res) {
    const product = await catalog.saveProduct(null, parseProduct(req.body, true));
    res.status(201).json(product);
}

async function updateProduct(req, res) {
    const product = await catalog.saveProduct(productId(req), parseProduct(req.body, false));
    if (!product) return missingProduct(res);
    res.json(product);
}

async function removeProduct(req, res) {
    if (!await catalog.deleteProduct(productId(req))) return missingProduct(res);
    res.status(204).end();
}

module.exports = {
    listProducts, getProduct, getMatch, getSizeRecommendation, createProduct, updateProduct, removeProduct,
    listCategories, createCategory, updateCategory, removeCategory
};
