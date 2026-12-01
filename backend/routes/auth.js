const { Router } = require('express');
const auth = require('../controllers/auth');

const router = Router();
const attempts = new Map();
const windowMs = 15 * 60 * 1000;
const maxAttempts = 20;
let cleanupAfter = 0;

function limitLogin(req, res, next) {
    const now = Date.now();
    if (now >= cleanupAfter) {
        for (const [ip, entry] of attempts) {
            if (entry.expires <= now) attempts.delete(ip);
        }
        cleanupAfter = now + windowMs;
    }

    let entry = attempts.get(req.ip);
    if (!entry || entry.expires <= now) {
        entry = { count: 0, expires: now + windowMs };
        attempts.set(req.ip, entry);
    }
    if (entry.count >= maxAttempts) {
        res.set('Retry-After', String(Math.ceil((entry.expires - now) / 1000)));
        return res.status(429).json({ error: 'Túl sok bejelentkezési kísérlet. Próbáld újra később.' });
    }
    entry.count++;
    next();
}

router.get('/auth/me', auth.currentUser);
router.post('/auth/register', auth.register);
router.post('/auth/login', limitLogin, auth.login);
router.post('/auth/logout', auth.logout);

module.exports = router;
