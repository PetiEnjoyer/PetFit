const { parsePhoneNumberFromString } = require('libphonenumber-js/max');
const postcodes = require('../data/hu-postcodes.json');
const { methodById } = require('./shipping');

const streetTypes = new Set([
    'utca', 'u', 'út', 'tér', 'körút', 'krt', 'köz', 'sétány', 'fasor', 'rakpart', 'park', 'sor', 'dűlő',
    'lejtő', 'lépcső', 'lépcsősor', 'árok', 'határ', 'kert', 'major', 'tanya', 'telep', 'udvar',
    'lakótelep', 'liget', 'part', 'völgy', 'vár', 'zug', 'rét', 'gyalogút', 'sugárút', 'domb',
    'körönd', 'tere', 'szőlőhegy', 'hegy', 'puszta', 'külterület', 'zártkert', 'sziget', 'pincesor',
    'átjáró', 'határsor', 'lakópark', 'erdő', 'akna', 'kápolna', 'kilátó', 'szer', 'villasor', 'telepsor'
]);

function invalid(field, message, status = 400) {
    throw Object.assign(new Error(message), { status, field });
}

function text(value, field, label, max, optional = false) {
    if (optional && (value == null || (typeof value === 'string' && !value.trim()))) return '';
    const clean = typeof value === 'string' ? value.trim().normalize('NFC') : '';
    if (!clean || clean.length > max) invalid(field, `A(z) ${label} 1–${max} karakter hosszú lehet.`);
    return clean;
}

function normalizeCity(name) {
    return name.trim().replace(/\s+/gu, ' ').normalize('NFC').toLocaleLowerCase('hu-HU');
}

function lookupPostcode(value, notFoundStatus = 404) {
    if (typeof value !== 'string' || !/^[1-9]\d{3}$/.test(value.trim())) {
        invalid('postal_code', 'Adj meg egy négyjegyű magyar irányítószámot.');
    }
    const postalCode = value.trim();
    const cities = postcodes[postalCode];
    if (!cities?.length) invalid('postal_code', 'Ehhez az irányítószámhoz nem található kézbesítési település.', notFoundStatus);
    return { postal_code: postalCode, cities };
}

function readRecipient(value) {
    const name = text(value, 'recipient_name', 'átvevő neve', 100).replace(/[ \t]+/g, ' ');
    const nameParts = name.split(' ');
    if (nameParts.length < 2 || !nameParts.every(part => /^\p{L}[\p{L}\p{M}.'’\p{Pd}]*$/u.test(part))) {
        invalid('recipient_name', 'Add meg az átvevő teljes nevét, legalább két névrésszel.');
    }
    return name;
}

function readPhone(value) {
    const phone = text(value, 'phone', 'telefonszám', 30);
    const parsed = /^[+\d ()./-]+$/.test(phone)
        ? parsePhoneNumberFromString(phone, { defaultCountry: 'HU', extract: false }) : null;
    if (!parsed?.isValid()) invalid('phone', 'Adj meg érvényes telefonszámot, például +36 20 123 4567.');
    return parsed.number;
}

function readStreetAddress(value) {
    const address = text(value, 'street_address', 'utca és házszám', 150).replace(/[ \t]+/g, ' ');
    const propertyNumber = /^(?:[\p{L}\p{N}\p{M} .,'’()\p{Pd}]+ )?(?:hrsz\.? \d+(?:\/\d+)*|\d+(?:\/\d+)* hrsz\.?)$/iu;
    if (propertyNumber.test(address)) return address;

    const houseNumber = / [1-9]\d{0,7}[a-z]?(?: *[\/–-] *(?:\d{1,8}[a-z]?|[a-z]))?\.?$/iu.exec(address);
    const street = houseNumber ? address.slice(0, houseNumber.index).trim() : '';
    const kind = street.split(' ').pop().toLocaleLowerCase('hu-HU').replace(/\.$/, '');
    const namedStreet = (street.includes(' ') && streetTypes.has(kind))
        || /(?:major|puszta|tanya|szőlőhegy|pincesor)$/iu.test(kind);
    if (!namedStreet || !/^[\p{L}\p{M}\p{N} .,'’()\p{Pd}]+$/u.test(street)) {
        invalid('street_address', 'Add meg a közterület nevét és a házszámot, például Fő utca 12/A.');
    }
    return address;
}

function readShipping(body) {
    const method = methodById(body?.shipping_method);
    if (!method) invalid('shipping_method', 'Válassz érvényes szállítási módot.');
    const input = body?.shipping_details;
    if (!input || typeof input !== 'object' || Array.isArray(input)) {
        invalid('shipping_details', 'Add meg a részletes szállítási adatokat.');
    }

    const recipientName = readRecipient(input.recipient_name);
    const phone = readPhone(input.phone);
    const { postal_code, cities } = lookupPostcode(input.postal_code, 400);
    const cityInput = text(input.city, 'city', 'település', 80);
    const city = cities.find(option => normalizeCity(option) === normalizeCity(cityInput));
    if (!city) invalid('city', 'A település nem tartozik ehhez az irányítószámhoz. Válassz a listából.');

    const details = {
        recipient_name: recipientName,
        phone,
        postal_code,
        city,
        street_address: readStreetAddress(input.street_address),
        address_detail: method.id === 'courier' ? text(input.address_detail, 'address_detail', 'címkiegészítés', 100, true) : '',
        delivery_note: text(input.delivery_note, 'delivery_note', 'szállítási megjegyzés', 300, true),
        pickup_point: method.id === 'pickup_point' ? text(input.pickup_point, 'pickup_point', 'csomagpont neve', 120) : ''
    };
    const address = [details.pickup_point, `${postal_code} ${city}`, details.street_address, details.address_detail]
        .filter(Boolean).join(', ');
    return { method, address, details };
}

module.exports = { lookupPostcode, readShipping };
