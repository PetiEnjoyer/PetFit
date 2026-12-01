const { randomUUID } = require('node:crypto');
const { pool, transaction } = require('../db');

const sizeFields = ['size_name', 'min_neck', 'max_neck', 'min_chest', 'max_chest', 'min_weight', 'max_weight', 'stock'];
const ruleFields = ['species', 'min_age', 'max_age', 'min_weight', 'max_weight', 'pet_size', 'activity_level'];

const selectProducts = `
    SELECT p.id, p.name, p.description, p.species, p.price, p.stock, p.image_url,
           c.id AS category_id, c.name AS category_name, c.slug AS category_slug,
           COALESCE(s.stock, p.stock) AS available_stock, s.product_id IS NOT NULL AS has_sizes
    FROM products AS p
    JOIN categories AS c ON c.id = p.category_id
    LEFT JOIN (SELECT product_id, SUM(stock) AS stock FROM product_sizes GROUP BY product_id) AS s
        ON s.product_id = p.id
`;

const popularJoin = `
    LEFT JOIN (
        SELECT oi.product_id, SUM(oi.quantity) AS quantity
        FROM order_items AS oi
        JOIN orders AS o ON o.id = oi.order_id
        WHERE o.status <> 'cancelled'
        GROUP BY oi.product_id
    ) AS popular ON popular.product_id = p.id
`;

const orderBy = {
    price_asc: 'p.price ASC, p.id',
    price_desc: 'p.price DESC, p.id',
    popular: 'COALESCE(popular.quantity, 0) DESC, p.id'
};

function prepareProduct(product) {
    return { ...product, available_stock: Number(product.available_stock), has_sizes: Boolean(product.has_sizes) };
}

async function findProducts({ search, species, category, sort } = {}) {
    const conditions = ['p.deleted_at IS NULL'];
    const params = [];
    if (search) {
        const term = `%${search.replace(/[!%_]/g, character => `!${character}`)}%`;
        conditions.push("(p.name LIKE ? ESCAPE '!' OR p.description LIKE ? ESCAPE '!' OR c.name LIKE ? ESCAPE '!')");
        params.push(term, term, term);
    }
    if (species) {
        conditions.push('p.species = ?');
        params.push(species);
    }
    if (category) {
        conditions.push(typeof category === 'number' ? 'c.id = ?' : 'c.slug = ?');
        params.push(category);
    }

    const [products] = await pool.execute(`
        ${selectProducts} ${sort === 'popular' ? popularJoin : ''}
        WHERE ${conditions.join(' AND ')} ORDER BY ${orderBy[sort] || 'p.id'}
    `, params);
    return products.map(prepareProduct);
}

async function findProductById(id) {
    const [[product]] = await pool.execute(`${selectProducts} WHERE p.deleted_at IS NULL AND p.id = ?`, [id]);
    if (!product) return null;

    const [[sizes], rules] = await Promise.all([
        pool.execute('SELECT * FROM product_sizes WHERE product_id = ? ORDER BY id', [id]),
        findRules([id])
    ]);
    return { ...prepareProduct(product), sizes, rules };
}

async function findRules(ids) {
    if (!ids.length) return [];
    const [rules] = await pool.query('SELECT * FROM product_pet_rules WHERE product_id IN (?) ORDER BY id', [ids]);
    return rules;
}

async function findCategories() {
    const [categories] = await pool.query('SELECT id, name, slug FROM categories ORDER BY name, id');
    return categories;
}

async function saveCategory(id, { name, slug }) {
    if (!id) {
        const [result] = await pool.execute('INSERT INTO categories (name, slug) VALUES (?, ?)', [name, slug]);
        return { id: result.insertId, name, slug };
    }

    const [result] = await pool.execute('UPDATE categories SET name = ?, slug = ? WHERE id = ?', [name, slug, id]);
    return result.affectedRows ? { id, name, slug } : null;
}

async function deleteCategory(id) {
    const [result] = await pool.execute('DELETE FROM categories WHERE id = ?', [id]);
    return Boolean(result.affectedRows);
}

function rejectWrite(status, message) {
    throw Object.assign(new Error(message), { status });
}

function findSizeByName(sizes, name) {
    return sizes.find(size => size.size_name.localeCompare(name, 'en', { sensitivity: 'base' }) === 0);
}

async function saveSizes(connection, productId, requestedSizes) {
    const [currentSizes] = await connection.execute(
        'SELECT id, size_name FROM product_sizes WHERE product_id = ? ORDER BY id FOR UPDATE', [productId]
    );
    const keptIds = new Set();
    const changes = requestedSizes.map(size => {
        const current = size.id ? currentSizes.find(item => item.id === size.id) : findSizeByName(currentSizes, size.size_name);
        if (size.id && !current) rejectWrite(400, 'A méret nem ehhez a termékhez tartozik.');
        if (current && keptIds.has(current.id)) rejectWrite(400, 'Egy méret csak egyszer szerepelhet.');
        if (current) keptIds.add(current.id);
        return { size, current };
    });

    const removedIds = currentSizes.filter(size => !keptIds.has(size.id)).map(size => size.id);
    if (removedIds.length) {
        const [used] = await connection.query(
            'SELECT 1 FROM cart_items WHERE product_id = ? AND product_size_id IN (?) LIMIT 1', [productId, removedIds]
        );
        if (used.length) rejectWrite(409, 'Kosárban lévő termékméret nem törölhető.');
        await connection.query('DELETE FROM product_sizes WHERE product_id = ? AND id IN (?)', [productId, removedIds]);
    }
    if (!currentSizes.length && requestedSizes.length) {
        const [used] = await connection.execute(
            'SELECT 1 FROM cart_items WHERE product_id = ? AND product_size_id IS NULL LIMIT 1', [productId]
        );
        if (used.length) rejectWrite(409, 'Amíg a termék kosárban van, nem adható hozzá méretváltozat.');
    }

    // Egy tranzakción belül két méret egymás nevét is átveheti.
    for (const { size, current } of changes) {
        if (current && current.size_name !== size.size_name) {
            await connection.execute('UPDATE product_sizes SET size_name = ? WHERE id = ?', [`temp-${randomUUID()}`, current.id]);
        }
    }
    for (const { size, current } of changes) {
        const values = sizeFields.map(key => size[key]);
        if (current) {
            await connection.execute(`UPDATE product_sizes SET ${sizeFields.map(key => `${key} = ?`).join(', ')} WHERE id = ?`,
                [...values, current.id]);
        } else {
            await connection.execute(`INSERT INTO product_sizes (product_id, ${sizeFields.join(', ')}) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                [productId, ...values]);
        }
    }
}

async function saveRules(connection, productId, rules) {
    await connection.execute('DELETE FROM product_pet_rules WHERE product_id = ?', [productId]);
    if (!rules.length) return;
    const rows = rules.map(rule => [productId, ...ruleFields.map(key => rule[key])]);
    await connection.query(`INSERT INTO product_pet_rules (product_id, ${ruleFields.join(', ')}) VALUES ?`, [rows]);
}

async function saveProduct(id, data) {
    const { sizes, rules, ...changes } = data;
    const productId = await transaction(async connection => {
        let current = null;
        if (id) {
            [[current]] = await connection.execute('SELECT * FROM products WHERE id = ? AND deleted_at IS NULL FOR UPDATE', [id]);
            if (!current) return null;
        }

        const product = { ...current, ...changes };
        const values = [product.category_id, product.name, product.description, product.species, product.price, product.stock, product.image_url];
        let savedId = id;
        if (current) {
            await connection.execute(`
                UPDATE products SET category_id = ?, name = ?, description = ?, species = ?, price = ?, stock = ?, image_url = ?
                WHERE id = ?`, [...values, id]);
        } else {
            const [result] = await connection.execute(`
                INSERT INTO products (category_id, name, description, species, price, stock, image_url)
                VALUES (?, ?, ?, ?, ?, ?, ?)`, values);
            savedId = result.insertId;
        }
        if (sizes) await saveSizes(connection, savedId, sizes);
        if (rules) await saveRules(connection, savedId, rules);
        return savedId;
    });
    return productId ? findProductById(productId) : null;
}

async function deleteProduct(id) {
    const [result] = await pool.execute('UPDATE products SET deleted_at = NOW() WHERE id = ? AND deleted_at IS NULL', [id]);
    return Boolean(result.affectedRows);
}

module.exports = { findProducts, findProductById, findRules, findCategories, saveCategory, deleteCategory, saveProduct, deleteProduct };
