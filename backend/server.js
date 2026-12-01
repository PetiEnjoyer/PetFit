const express = require('express');
const path = require('node:path');
const http = require('node:http');
const https = require('node:https');
const fs = require('node:fs');
const { pool } = require('./db');
const { loadUser } = require('./middleware/auth');
const { uploadDirectory } = require('./services/product-images');

const app = express();
app.disable('x-powered-by');
app.use((req, res, next) => {
    res.set({ 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'strict-origin-when-cross-origin',
        'X-Frame-Options': 'DENY' });
    next();
});
app.use('/api', (req, res, next) => {
    res.set('Cache-Control', 'no-store');
    const fetchSite = req.get('Sec-Fetch-Site');
    if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method) && ['same-site', 'cross-site'].includes(fetchSite)) {
        return res.status(403).json({ error: 'Ez a művelet a PetFit oldaláról indítható.' });
    }
    next();
});
app.use(express.json({ limit: '100kb' }));

app.get('/api/health', async (req, res) => {
    try {
        await pool.query('SELECT 1');
        res.json({ status: 'ok', database: 'ok' });
    } catch (error) {
        console.error('Adatbázis-kapcsolat:', error.code || error.message);
        res.status(503).json({ error: 'Az adatbázis jelenleg nem érhető el.' });
    }
});

app.use('/api', loadUser, require('./routes/auth'), require('./routes/pets'),
    require('./routes/catalog'), require('./routes/commerce'));
app.use('/api', (req, res) => res.status(404).json({ error: 'Ismeretlen API-végpont.' }));
app.get('/admin.html', loadUser, (req, res) => {
    res.set('Cache-Control', 'no-store');
    if (!req.user) return res.redirect('/login.html?return=%2Fadmin.html');
    if (req.user.role !== 'admin') return res.status(403).send('Az oldalhoz adminisztrátori jogosultság szükséges.');
    res.sendFile('admin.html', { root: path.join(__dirname, 'views') });
});
app.use('/uploads/products', express.static(uploadDirectory, { index: false }));
app.use(express.static(path.resolve(__dirname, '../Vizsgaremek')));

app.use((error, req, res, next) => {
    if (res.headersSent) return next(error);
    if (error.code === 'ER_DUP_ENTRY') {
        return res.status(409).json({ error: 'Ez az adat már létezik.' });
    }
    if (error.code === 'ER_ROW_IS_REFERENCED_2' || error.code === 'ER_NO_REFERENCED_ROW_2') {
        return res.status(409).json({ error: 'A kapcsolódó adatok miatt a művelet nem hajtható végre.' });
    }
    if (error.type === 'entity.parse.failed') {
        return res.status(400).json({ error: 'Érvénytelen JSON-adat.' });
    }
    if (error.type === 'entity.too.large') {
        return res.status(413).json({ error: 'A kérés túl nagy.' });
    }
    if (error.code === 'ENOENT' && error.status === 404) {
        return res.status(404).json({ error: 'A kért fájl nem található.' });
    }
    if (error.status && error.status < 500) {
        return res.status(error.status).json({ error: error.message, ...(error.field ? { field: error.field } : {}) });
    }
    if (['ER_LOCK_DEADLOCK', 'ER_LOCK_WAIT_TIMEOUT'].includes(error.code)) {
        return res.status(409).json({ error: 'Az adatok éppen módosulnak. Próbáld újra.' });
    }
    console.error(error.code || error.message);
    res.status(500).json({ error: 'Váratlan szerverhiba történt.' });
});

if (require.main === module) {
    const port = Number(process.env.PORT || 3000);
    const host = process.env.HOST || '127.0.0.1';
    const { TLS_CERT, TLS_KEY } = process.env;
    if (Boolean(TLS_CERT) !== Boolean(TLS_KEY)) throw new Error('A HTTPS-hez a TLS_CERT és a TLS_KEY egyaránt szükséges.');
    const server = TLS_CERT ? https.createServer({ cert: fs.readFileSync(TLS_CERT), key: fs.readFileSync(TLS_KEY) }, app) : http.createServer(app);
    const protocol = TLS_CERT ? 'https' : 'http';
    server.on('error', error => {
        console.error('A PetFit nem indítható.', error.code || error.message);
        process.exitCode = 1;
    });
    server.listen(port, host, () => console.log(`PetFit: ${protocol}://${host}:${port}`));
}

module.exports = app;
