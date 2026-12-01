const speciesList = ['dog', 'cat', 'reptile', 'fish', 'rodent'];
const sizeList = ['small', 'medium', 'large'];
const activityList = ['low', 'medium', 'high'];
const sortList = ['price_asc', 'price_desc', 'match', 'popular'];
const uintMax = 4294967295;

function badRequest(message) {
    throw Object.assign(new Error(message), { status: 400 });
}

function checkObject(data) {
    if (!data || typeof data !== 'object' || Array.isArray(data)) badRequest('Érvénytelen adat.');
}

function text(value, label, maxLength, allowEmpty = false) {
    if (typeof value !== 'string') badRequest(`Érvénytelen mező: ${label}.`);
    const trimmed = value.trim();
    if ((!allowEmpty && !trimmed) || trimmed.length > maxLength) badRequest(`Érvénytelen mező: ${label}.`);
    return trimmed;
}

function number(value, label, min, max, decimals = 0) {
    const input = typeof value === 'string' || typeof value === 'number' ? String(value).trim() : '';
    const pattern = decimals ? new RegExp(`^(?:\\d+|\\d*\\.\\d{1,${decimals}})$`) : /^\d+$/;
    const result = Number(input);
    if (!pattern.test(input) || result < min || result > max) badRequest(`Érvénytelen szám: ${label}.`);
    return result;
}

function optionalNumber(value, label, min, max, decimals) {
    return value == null || value === '' ? null : number(value, label, min, max, decimals);
}

function choice(value, options, label, optional = false) {
    if (optional && (value == null || value === '')) return null;
    if (!options.includes(value)) badRequest(`Érvénytelen választás: ${label}.`);
    return value;
}

function parseId(value, label = 'azonosító') {
    return number(value, label, 1, uintMax);
}

function parseSlug(value) {
    const slug = text(value, 'kategória slug', 80);
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || /^\d+$/.test(slug)) {
        badRequest('A kategória slug kisbetűt, számot és kötőjelet tartalmazhat, legalább egy betűvel.');
    }
    return slug;
}

function parseFilters(query) {
    let category = null;
    if (query.category != null && query.category !== '') {
        category = typeof query.category === 'string' && /^\d+$/.test(query.category)
            ? parseId(query.category, 'kategória') : parseSlug(query.category);
    }
    return {
        search: query.search == null ? '' : text(query.search, 'keresés', 120, true),
        species: choice(query.species, speciesList, 'állatfaj', true),
        category,
        sort: choice(query.sort, sortList, 'rendezés', true)
    };
}

function parseCategory(data) {
    checkObject(data);
    return { name: text(data.name, 'kategórianév', 80), slug: parseSlug(data.slug) };
}

function parseImageUrl(value) {
    if (value === null || value === '') return null;
    const url = text(value, 'kép URL', 500);
    if (/^\/(?:uploads\/products|images(?:\/products)?)\/[a-z\d][a-z\d_.-]*$/i.test(url)) return url;
    try {
        const parsed = new URL(url);
        if (['http:', 'https:'].includes(parsed.protocol) && !parsed.username && !parsed.password && parsed.href.length <= 500) {
            return parsed.href;
        }
    } catch {
        // Az érvénytelen URL egységes 400-as választ kap.
    }
    badRequest('Adj meg egy feltöltött képet vagy http/https kép-URL-t.');
}

function parseRange(row, key, label, maximum, decimals) {
    const minKey = `min_${key}`;
    const maxKey = `max_${key}`;
    const min = optionalNumber(row[minKey], `minimum ${label}`, 0, maximum, decimals);
    const max = optionalNumber(row[maxKey], `maximum ${label}`, 0, maximum, decimals);
    if (min != null && max != null && min > max) badRequest(`A minimum meghaladja a maximumot: ${label}.`);
    return { [minKey]: min, [maxKey]: max };
}

function parseSize(row) {
    checkObject(row);
    return {
        id: row.id == null ? null : parseId(row.id, 'méretazonosító'),
        size_name: text(row.size_name, 'méretnév', 50),
        ...parseRange(row, 'neck', 'nyakkörfogat', 99999.99, 2),
        ...parseRange(row, 'chest', 'mellkaskörfogat', 99999.99, 2),
        ...parseRange(row, 'weight', 'testsúly', 99999.999, 3),
        stock: number(row.stock ?? 0, 'méretkészlet', 0, uintMax)
    };
}

function parseRule(row) {
    checkObject(row);
    return {
        species: choice(row.species, speciesList, 'szabály állatfaja', true),
        ...parseRange(row, 'age', 'életkor', 65535, 0),
        ...parseRange(row, 'weight', 'testsúly', 99999.999, 3),
        pet_size: choice(row.pet_size, sizeList, 'testméret', true),
        activity_level: choice(row.activity_level, activityList, 'aktivitás', true)
    };
}

function parseRows(rows, parser, label) {
    if (!Array.isArray(rows) || rows.length > 50) badRequest(`Legfeljebb 50 sor adható meg: ${label}.`);
    return rows.map(parser);
}

function parseProduct(data, creating) {
    checkObject(data);
    const product = {};
    if (creating || Object.hasOwn(data, 'category_id')) product.category_id = parseId(data.category_id, 'kategória');
    if (creating || Object.hasOwn(data, 'name')) product.name = text(data.name, 'terméknév', 120);
    if (creating || Object.hasOwn(data, 'species')) product.species = choice(data.species, speciesList, 'állatfaj');
    if (creating || Object.hasOwn(data, 'price')) product.price = number(data.price, 'ár', 0, 99999999.99, 2);
    if (creating || Object.hasOwn(data, 'description')) product.description = text(data.description ?? '', 'leírás', 10000, true);
    if (creating || Object.hasOwn(data, 'stock')) product.stock = number(data.stock ?? 0, 'készlet', 0, uintMax);
    if (creating || Object.hasOwn(data, 'image_url')) product.image_url = parseImageUrl(data.image_url ?? null);
    if (Object.hasOwn(data, 'sizes')) product.sizes = parseRows(data.sizes, parseSize, 'termékméretek');
    if (Object.hasOwn(data, 'rules')) product.rules = parseRows(data.rules, parseRule, 'Smart Match szabályok');
    return product;
}

function parseMeasurements(query) {
    return {
        neck: optionalNumber(query.neck, 'nyakkörfogat', 0.01, 99999.99, 2),
        chest: optionalNumber(query.chest, 'mellkaskörfogat', 0.01, 99999.99, 2),
        weight: optionalNumber(query.weight, 'testsúly', 0.001, 99999.999, 3)
    };
}

module.exports = { parseId, parseFilters, parseCategory, parseProduct, parseMeasurements };
