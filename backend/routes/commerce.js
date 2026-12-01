const { Router } = require('express');
const { requireAuth, requireAdmin } = require('../middleware/auth');
const shop = require('../controllers/commerce');

const router = Router();

router.get('/cart', requireAuth, shop.getCart);
router.post('/cart', requireAuth, shop.addToCart);
router.put('/cart/:id', requireAuth, shop.updateCart);
router.delete('/cart/:id', requireAuth, shop.removeFromCart);

router.get('/favourites', requireAuth, shop.getFavourites);
router.post('/favourites', requireAuth, shop.addFavourite);
router.delete('/favourites/:id', requireAuth, shop.removeFavourite);

router.get('/shipping/postcodes/:postalCode', requireAuth, shop.getPostcode);
router.get('/orders', requireAuth, shop.getOrders);
router.post('/orders', requireAuth, shop.checkout);
router.get('/admin/orders', requireAdmin, shop.getAdminOrders);
router.put('/admin/orders/:id/status', requireAdmin, shop.setOrderStatus);

router.get('/products/:id/reviews', shop.getReviews);
router.post('/products/:id/reviews', requireAuth, shop.addReview);

module.exports = router;
