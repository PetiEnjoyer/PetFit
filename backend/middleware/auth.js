const { findSessionUser } = require('../models/auth');

const sessionCookie = 'petfit_session';

function cookieOptions(req) {
    return {
        httpOnly: true,
        sameSite: 'lax',
        secure: req.secure || process.env.COOKIE_SECURE === 'true',
        path: '/'
    };
}

async function loadUser(req, res, next) {
    const cookie = (req.headers.cookie || '').split(';')
        .map(part => part.trim())
        .find(part => part.startsWith(`${sessionCookie}=`));
    const token = cookie?.slice(sessionCookie.length + 1);
    if (/^[0-9a-f]{64}$/.test(token || '')) {
        req.sessionToken = token;
        req.user = await findSessionUser(token);
    }
    next();
}

function requireAuth(req, res, next) {
    if (!req.user) return res.status(401).json({ error: 'Ehhez be kell jelentkezni.' });
    next();
}

function requireAdmin(req, res, next) {
    if (!req.user) return res.status(401).json({ error: 'Ehhez be kell jelentkezni.' });
    if (req.user.role !== 'admin') return res.status(403).json({ error: 'Adminisztrátori jogosultság szükséges.' });
    next();
}

module.exports = { loadUser, requireAuth, requireAdmin, sessionCookie, cookieOptions };
