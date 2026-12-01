const { pool, transaction } = require('../db');
const { methodById, shippingFee, shippingQuote, money } = require('../services/shipping');

function fail(status, message) {
    throw Object.assign(new Error(message), { status });
}

function cents(price) {
    return Math.round(Number(price) * 100);
}

function cartTransaction(userId, work) {
    return transaction(async connection => {
        // A kosár és a pénztár műveletei felhasználónként sorban futnak.
        await connection.execute('SELECT id FROM users WHERE id = ? FOR UPDATE', [userId]);
        return work(connection);
    });
}

async function inventory(connection, productId, sizeId) {
    const [[product]] = await connection.execute(
        'SELECT id, name, price, stock FROM products WHERE id = ? AND deleted_at IS NULL FOR UPDATE', [productId]
    );
    if (!product) fail(404, 'A termék nem érhető el.');
    const [sizes] = await connection.execute(
        'SELECT id, size_name, stock FROM product_sizes WHERE product_id = ? FOR UPDATE', [productId]
    );
    const size = sizes.find(row => row.id === sizeId);
    if ((sizes.length && !size) || (sizeId !== null && !size)) {
        fail(409, 'Válassz elérhető termékméretet.');
    }
    return { product, size, stock: size?.stock ?? product.stock };
}

function checkStock(stock, quantity) {
    if (quantity > stock || quantity > 999) fail(409, `A kért mennyiség nem elérhető. Készleten ${stock} db.`);
}

async function getCart(userId) {
    const [items] = await pool.execute(`
        SELECT ci.id, ci.product_id, ci.product_size_id, p.name, ps.size_name, ci.quantity,
               p.price, p.image_url, p.price * ci.quantity AS line_total,
               CASE WHEN p.deleted_at IS NOT NULL THEN 0
                    WHEN ci.product_size_id IS NOT NULL THEN COALESCE(ps.stock, 0)
                    WHEN EXISTS (SELECT 1 FROM product_sizes WHERE product_id = p.id) THEN 0
                    ELSE p.stock END AS stock
        FROM cart_items ci JOIN products p ON p.id = ci.product_id
        LEFT JOIN product_sizes ps ON ps.id = ci.product_size_id
        WHERE ci.user_id = ? ORDER BY ci.id`, [userId]);
    const total = items.reduce((sum, item) => sum + cents(item.price) * item.quantity, 0);
    return { items, total_price: money(total), shipping: shippingQuote(total) };
}

async function addToCart(userId, productId, sizeId, quantity) {
    await cartTransaction(userId, async connection => {
        const { stock } = await inventory(connection, productId, sizeId);
        const [[item]] = await connection.execute(
            'SELECT id, quantity FROM cart_items WHERE user_id = ? AND product_id = ? AND size_key = ?',
            [userId, productId, sizeId ?? 0]
        );
        const total = (item?.quantity ?? 0) + quantity;
        checkStock(stock, total);
        if (item) {
            await connection.execute('UPDATE cart_items SET quantity = ? WHERE id = ?', [total, item.id]);
        } else {
            await connection.execute(
                'INSERT INTO cart_items (user_id, product_id, product_size_id, quantity) VALUES (?, ?, ?, ?)',
                [userId, productId, sizeId, quantity]
            );
        }
    });
    return getCart(userId);
}

async function updateCart(userId, id, quantity) {
    await cartTransaction(userId, async connection => {
        const [[item]] = await connection.execute(
            'SELECT product_id, product_size_id FROM cart_items WHERE user_id = ? AND id = ?', [userId, id]
        );
        if (!item) fail(404, 'A kosártétel nem található.');
        const { stock } = await inventory(connection, item.product_id, item.product_size_id);
        checkStock(stock, quantity);
        await connection.execute('UPDATE cart_items SET quantity = ? WHERE id = ? AND user_id = ?', [quantity, id, userId]);
    });
    return getCart(userId);
}

async function removeFromCart(userId, id) {
    await cartTransaction(userId, async connection => {
        const [result] = await connection.execute('DELETE FROM cart_items WHERE user_id = ? AND id = ?', [userId, id]);
        if (!result.affectedRows) fail(404, 'A kosártétel nem található.');
    });
}

async function getFavourites(userId) {
    const [products] = await pool.execute(`
        SELECT p.id, p.name, p.description, p.species, p.price, p.stock, p.image_url,
               c.id AS category_id, c.name AS category_name, c.slug AS category_slug,
               COALESCE((SELECT SUM(ps.stock) FROM product_sizes ps WHERE ps.product_id = p.id), p.stock) AS available_stock
        FROM favourites f JOIN products p ON p.id = f.product_id
        JOIN categories c ON c.id = p.category_id
        WHERE f.user_id = ? AND p.deleted_at IS NULL ORDER BY f.created_at DESC, p.id`, [userId]);
    return products;
}

async function requireProduct(productId) {
    const [[product]] = await pool.execute('SELECT id FROM products WHERE id = ? AND deleted_at IS NULL', [productId]);
    if (!product) fail(404, 'A termék nem található.');
}

async function addFavourite(userId, productId) {
    await requireProduct(productId);
    await pool.execute(`INSERT INTO favourites (user_id, product_id) VALUES (?, ?)
        ON DUPLICATE KEY UPDATE created_at = favourites.created_at`, [userId, productId]);
}

async function removeFavourite(userId, productId) {
    await pool.execute('DELETE FROM favourites WHERE user_id = ? AND product_id = ?', [userId, productId]);
}

async function findOrders({ userId, orderId, admin = false } = {}) {
    const conditions = [];
    const parameters = [];
    if (!admin) {
        conditions.push('o.user_id = ?');
        parameters.push(userId);
    }
    if (orderId !== undefined) {
        conditions.push('o.id = ?');
        parameters.push(orderId);
    }
    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const username = admin ? ', u.username' : '';
    const [orders] = await pool.execute(`
        SELECT o.id, o.user_id, o.status, o.shipping_address, o.shipping_method, o.shipping_fee,
               o.shipping_details, o.total_price - o.shipping_fee AS subtotal, o.total_price, o.created_at${username}
        FROM orders o JOIN users u ON u.id = o.user_id ${where} ORDER BY o.id DESC`, parameters);
    if (!orders.length) return [];
    const [items] = await pool.query(`
        SELECT id, order_id, product_id, product_name, size_name, quantity, unit_price
        FROM order_items WHERE order_id IN (?) ORDER BY id`, [orders.map(order => order.id)]);
    const byId = new Map(orders.map(order => [order.id, {
        ...order,
        shipping_method_label: methodById(order.shipping_method)?.label ?? null,
        shipping_details: typeof order.shipping_details === 'string' ? JSON.parse(order.shipping_details) : order.shipping_details,
        items: []
    }]));
    for (const item of items) byId.get(item.order_id).items.push(item);
    return [...byId.values()];
}

async function checkout(userId, shipping) {
    const orderId = await cartTransaction(userId, async connection => {
        const [cart] = await connection.execute(`
            SELECT product_id, product_size_id, quantity FROM cart_items
            WHERE user_id = ? ORDER BY product_id, product_size_id`, [userId]);
        if (!cart.length) fail(409, 'A kosarad üres.');
        const items = [];
        let subtotal = 0;
        for (const item of cart) {
            const { product, size, stock } = await inventory(connection, item.product_id, item.product_size_id);
            checkStock(stock, item.quantity);
            subtotal += cents(product.price) * item.quantity;
            items.push({ product, size, quantity: item.quantity });
        }
        const fee = shippingFee(subtotal, shipping.method);
        const total = subtotal + fee;
        if (total > 99999999999999) fail(400, 'A rendelés összege túl nagy.');
        const [order] = await connection.execute(
            `INSERT INTO orders (user_id, shipping_address, shipping_method, shipping_fee, shipping_details, total_price)
             VALUES (?, ?, ?, ?, ?, ?)`,
            [userId, shipping.address, shipping.method.id, money(fee),
                shipping.details ? JSON.stringify(shipping.details) : null, money(total)]
        );
        for (const { product, size, quantity } of items) {
            await connection.execute(`INSERT INTO order_items
                (order_id, product_id, product_name, size_name, quantity, unit_price) VALUES (?, ?, ?, ?, ?, ?)`,
            [order.insertId, product.id, product.name, size?.size_name ?? null, quantity, product.price]);
            if (size) {
                await connection.execute('UPDATE product_sizes SET stock = stock - ? WHERE id = ?', [quantity, size.id]);
            } else {
                await connection.execute('UPDATE products SET stock = stock - ? WHERE id = ?', [quantity, product.id]);
            }
        }
        await connection.execute('DELETE FROM cart_items WHERE user_id = ?', [userId]);
        return order.insertId;
    });
    const [order] = await findOrders({ userId, orderId });
    return order;
}

async function setOrderStatus(orderId, status) {
    const [result] = await pool.execute('UPDATE orders SET status = ? WHERE id = ?', [status, orderId]);
    if (!result.affectedRows) fail(404, 'A rendelés nem található.');
    const [order] = await findOrders({ orderId, admin: true });
    return order;
}

async function getReviews(productId) {
    await requireProduct(productId);
    const [reviews] = await pool.execute(`SELECT r.id, u.username, r.rating, r.comment, r.created_at
        FROM reviews r JOIN users u ON u.id = r.user_id WHERE r.product_id = ? ORDER BY r.id DESC`, [productId]);
    return reviews;
}

async function addReview(userId, productId, rating, comment) {
    await requireProduct(productId);
    const [result] = await pool.execute('INSERT INTO reviews (user_id, product_id, rating, comment) VALUES (?, ?, ?, ?)',
        [userId, productId, rating, comment]);
    return { id: result.insertId, rating, comment };
}

module.exports = { getCart, addToCart, updateCart, removeFromCart, getFavourites, addFavourite, removeFavourite,
    findOrders, checkout, setOrderStatus, getReviews, addReview };
