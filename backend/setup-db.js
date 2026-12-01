const fs = require('node:fs/promises');
const path = require('node:path');
const mysql = require('mysql2/promise');
const { databaseOptions } = require('./db');

async function setupDatabase({ name = databaseOptions.database, seed = true } = {}) {
    if (!/^[a-zA-Z0-9_]{1,64}$/.test(name)) throw new Error('Érvénytelen adatbázisnév.');
    const connection = await mysql.createConnection({ ...databaseOptions, database: undefined, multipleStatements: true });
    const directory = path.resolve(__dirname, '../database');
    try {
        const schema = await fs.readFile(path.join(directory, 'schema.sql'), 'utf8');
        await connection.query(schema
            .replace('CREATE DATABASE IF NOT EXISTS petfit ', `CREATE DATABASE IF NOT EXISTS \`${name}\` `)
            .replace('USE petfit;', `USE \`${name}\`;`));

        // A korábbi PetFit séma a meglévő fiókok és rendelések megőrzésével bővül.
        const [[email]] = await connection.query("SHOW COLUMNS FROM users LIKE 'email'");
        if (!email) await connection.query('ALTER TABLE users ADD COLUMN email VARCHAR(254) DEFAULT NULL UNIQUE AFTER username');
        const [orderColumns] = await connection.query('SHOW COLUMNS FROM orders');
        const status = orderColumns.find(column => column.Field === 'status');
        if (!status.Type.includes("'cancelled'") || !status.Type.includes("'completed'")) {
            await connection.query(`ALTER TABLE orders MODIFY status
                ENUM('pending', 'processing', 'shipped', 'delivered', 'completed', 'cancelled') NOT NULL DEFAULT 'pending'`);
        }
        const shippingColumns = {
            shipping_method: "ENUM('courier', 'pickup_point') DEFAULT NULL AFTER shipping_address",
            shipping_fee: 'DECIMAL(10,2) NOT NULL DEFAULT 0 CHECK (shipping_fee >= 0) AFTER shipping_method',
            shipping_details: 'JSON DEFAULT NULL AFTER shipping_fee'
        };
        const existingColumns = new Set(orderColumns.map(column => column.Field));
        const additions = Object.entries(shippingColumns)
            .filter(([column]) => !existingColumns.has(column))
            .map(([column, definition]) => `ADD COLUMN ${column} ${definition}`);
        if (additions.length) await connection.query(`ALTER TABLE orders ${additions.join(', ')}`);

        if (seed) {
            const data = await fs.readFile(path.join(directory, 'seed.sql'), 'utf8');
            await connection.query(data.replace('USE petfit;', `USE \`${name}\`;`));
        }
    } finally {
        await connection.end();
    }
}

if (require.main === module) {
    const seed = !process.argv.includes('--schema-only');
    setupDatabase({ seed }).then(() => {
        console.log(seed ? 'A PetFit adatbázis és a bemutatóadatok elkészültek.' : 'A PetFit séma elkészült.');
    }).catch(error => {
        console.error('Az adatbázis beállítása sikertelen.', error.code || error.message);
        process.exitCode = 1;
    });
}

module.exports = { setupDatabase };
