function amountFromEnv(name, fallback) {
    const raw = process.env[name] || String(fallback);
    if (!/^\d+$/.test(raw) || Number(raw) > 99999999) {
        throw new Error(`${name} egész forintösszeg legyen 0 és 99 999 999 között.`);
    }
    return Number(raw) * 100;
}

const freeThreshold = amountFromEnv('FREE_SHIPPING_THRESHOLD', 15000);
const methods = [
    { id: 'courier', label: 'Házhozszállítás', price: amountFromEnv('COURIER_FEE', 1490) },
    { id: 'pickup_point', label: 'Csomagponti átvétel', price: amountFromEnv('PICKUP_POINT_FEE', 990) }
];

function methodById(id) {
    return methods.find(method => method.id === id);
}

function shippingFee(subtotal, method) {
    return subtotal >= freeThreshold ? 0 : method.price;
}

function money(cents) {
    return (cents / 100).toFixed(2);
}

function shippingQuote(subtotal) {
    return {
        free_threshold: money(freeThreshold),
        remaining: money(Math.max(0, freeThreshold - subtotal)),
        methods: methods.map(method => ({
            id: method.id,
            label: method.label,
            fee: money(shippingFee(subtotal, method)),
            base_fee: money(method.price)
        }))
    };
}

module.exports = { methodById, shippingFee, shippingQuote, money };
