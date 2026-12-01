const { randomUUID } = require('node:crypto');
const { mkdir, writeFile } = require('node:fs/promises');
const path = require('node:path');
const multer = require('multer');

const uploadDirectory = path.resolve(__dirname, '../../uploads/products');
const limit = 4 * 1024 * 1024;
const parseImage = multer({ storage: multer.memoryStorage(), limits: { fileSize: limit, files: 1, parts: 2 } }).single('image');
const pngSignature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const pngEnd = Buffer.from([0, 0, 0, 0, 0x49, 0x45, 0x4e, 0x44, 0xae, 0x42, 0x60, 0x82]);

function receiveImage(req, res, next) {
    parseImage(req, res, error => {
        if (!error) return next();
        if (error.code === 'LIMIT_FILE_SIZE') return res.status(413).json({ error: 'A kép legfeljebb 4 MB lehet.' });
        res.status(400).json({ error: 'Egy képfájlt adj meg az image mezőben.' });
    });
}

function getImageType({ buffer, mimetype }) {
    if (mimetype === 'image/jpeg' && buffer.length >= 20 && buffer.toString('hex', 0, 3) === 'ffd8ff'
        && buffer.subarray(-2).toString('hex') === 'ffd9') {
        return 'jpg';
    }
    if (mimetype === 'image/png' && buffer.length >= 45 && buffer.subarray(0, 8).equals(pngSignature)
        && buffer.toString('ascii', 12, 16) === 'IHDR' && buffer.subarray(-12).equals(pngEnd)) {
        return 'png';
    }
    if (mimetype === 'image/webp' && buffer.length >= 20 && buffer.toString('ascii', 0, 4) === 'RIFF'
        && buffer.readUInt32LE(4) + 8 === buffer.length && buffer.toString('ascii', 8, 12) === 'WEBP'
        && ['VP8 ', 'VP8L', 'VP8X'].includes(buffer.toString('ascii', 12, 16))) {
        return 'webp';
    }
    return null;
}

async function saveImage(req, res) {
    const type = req.file && getImageType(req.file);
    if (!type) return res.status(400).json({ error: 'Érvényes JPEG, PNG vagy WebP kép tölthető fel.' });

    await mkdir(uploadDirectory, { recursive: true });
    const fileName = `${randomUUID()}.${type}`;
    await writeFile(path.join(uploadDirectory, fileName), req.file.buffer, { flag: 'wx' });
    res.status(201).json({ image_url: `/uploads/products/${fileName}` });
}

module.exports = { uploadDirectory, receiveImage, saveImage };
