const bcrypt = require('bcrypt');
const auth = require('../models/auth');
const { cookieOptions, sessionCookie } = require('../middleware/auth');

const bcryptRounds = 12;
const dummyHash = bcrypt.hashSync('petfit-unknown-user', bcryptRounds);

function validPassword(password) {
    return typeof password === 'string' && password.length > 0 && Buffer.byteLength(password) <= 72;
}

function validEmail(email) {
    const [local, domain, extra] = email.split('@');
    if (!local || !domain || extra !== undefined || email.length > 254 || Buffer.byteLength(local) > 64) return false;
    if (!/^[\p{L}\p{N}!#$%&'*+/=?^_`{|}~.-]+$/u.test(local) || local.startsWith('.') ||
        local.endsWith('.') || local.includes('..')) return false;
    const labels = domain.split('.');
    return labels.length >= 2 && labels.every(label => /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(label));
}

function setSession(req, res, token) {
    res.cookie(sessionCookie, token, { ...cookieOptions(req), maxAge: auth.sessionSeconds * 1000 });
}

function currentUser(req, res) {
    res.set('Cache-Control', 'no-store').json({ user: req.user || null });
}

async function register(req, res) {
    const { username, email, password } = req.body || {};
    const cleanName = typeof username === 'string' ? username.trim() : '';
    const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    if (!cleanName || Array.from(cleanName).length > 40 || /[\u0000-\u001f\u007f]/.test(cleanName)) {
        return res.status(400).json({ error: 'A felhasználónév 1–40 karakterből állhat.' });
    }
    if (!validEmail(cleanEmail)) {
        return res.status(400).json({ error: 'Adj meg egy érvényes e-mail-címet.' });
    }
    if (!validPassword(password) || Array.from(password).length < 8) {
        return res.status(400).json({ error: 'A jelszó legalább 8 karakter és legfeljebb 72 bájt legyen.' });
    }

    const passwordHash = await bcrypt.hash(password, bcryptRounds);
    const { user, token } = await auth.registerUser(cleanName, cleanEmail, passwordHash, req.sessionToken);
    setSession(req, res, token);
    res.status(201).set('Cache-Control', 'no-store').json({ user });
}

async function login(req, res) {
    const body = req.body || {};
    const field = body.email !== undefined ? 'email' : body.identifier !== undefined ? 'identifier' : 'username';
    const identifier = typeof body[field] === 'string' ? body[field].trim() : '';
    if (!identifier || identifier.length > 254 || !validPassword(body.password)) {
        return res.status(400).json({ error: 'Add meg az e-mail-címedet vagy a felhasználónevedet és a jelszavadat.' });
    }

    const stored = await auth.findUserForLogin(identifier, field);
    const correct = await bcrypt.compare(body.password, stored?.password_hash || dummyHash);
    if (!stored || !correct) {
        return res.status(401).json({ error: 'Hibás bejelentkezési adatok.' });
    }
    const { password_hash, ...user } = stored;
    setSession(req, res, await auth.openSession(user.id, req.sessionToken));
    res.set('Cache-Control', 'no-store').json({ user });
}

async function logout(req, res) {
    await auth.removeSession(req.sessionToken);
    res.clearCookie(sessionCookie, cookieOptions(req));
    res.status(204).end();
}

module.exports = { currentUser, register, login, logout };
