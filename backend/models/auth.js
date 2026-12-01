const { createHash, randomBytes } = require('node:crypto');
const { pool, transaction } = require('../db');

const sessionSeconds = 7 * 24 * 60 * 60;

function tokenHash(token) {
    return createHash('sha256').update(token).digest('hex');
}

async function removeSession(token, connection = pool) {
    if (token) await connection.execute('DELETE FROM sessions WHERE token_hash = ?', [tokenHash(token)]);
}

async function insertSession(connection, userId, previousToken) {
    const token = randomBytes(32).toString('hex');
    await connection.execute(`
        INSERT INTO sessions (token_hash, user_id, expires_at)
        VALUES (?, ?, TIMESTAMPADD(SECOND, ?, UTC_TIMESTAMP()))
    `, [tokenHash(token), userId, sessionSeconds]);
    await removeSession(previousToken, connection);
    return token;
}

async function registerUser(username, email, passwordHash, previousToken) {
    return transaction(async connection => {
        const [result] = await connection.execute(
            'INSERT INTO users (username, email, password_hash) VALUES (?, ?, ?)',
            [username, email, passwordHash]
        );
        const user = { id: result.insertId, username, email, role: 'user' };
        const token = await insertSession(connection, user.id, previousToken);
        return { user, token };
    });
}

async function findUserForLogin(identifier, field) {
    const fields = 'id, username, email, role, password_hash';
    if (field === 'username' || field === 'email') {
        const [[user]] = await pool.execute(`SELECT ${fields} FROM users WHERE ${field} = ?`, [identifier]);
        return user;
    }
    const [[user]] = await pool.execute(`
        SELECT ${fields} FROM users WHERE email = ? OR username = ? ORDER BY email = ? DESC LIMIT 1
    `, [identifier, identifier, identifier]);
    return user;
}

function openSession(userId, previousToken) {
    return transaction(connection => insertSession(connection, userId, previousToken));
}

async function findSessionUser(token) {
    const [[user]] = await pool.execute(`
        SELECT u.id, u.username, u.email, u.role
        FROM sessions AS s JOIN users AS u ON u.id = s.user_id
        WHERE s.token_hash = ? AND s.expires_at > UTC_TIMESTAMP()
    `, [tokenHash(token)]);
    return user;
}

module.exports = { findSessionUser, findUserForLogin, openSession, registerUser, removeSession, sessionSeconds };
