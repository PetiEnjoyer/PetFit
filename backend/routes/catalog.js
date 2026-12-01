const { Router } = require('express');
const catalog = require('../controllers/catalog');
const { requireAuth, requireAdmin } = require('../middleware/auth');
const { receiveImage, saveImage } = require('../services/product-images');

const router = Router();

router.get('/products', catalog.listProducts);
router.get('/products/:id', catalog.getProduct);
router.get('/products/:id/match/:petId', requireAuth, catalog.getMatch);
router.get('/products/:id/size-recommendation', catalog.getSizeRecommendation);
router.post('/products', requireAdmin, catalog.createProduct);
router.put('/products/:id', requireAdmin, catalog.updateProduct);
router.delete('/products/:id', requireAdmin, catalog.removeProduct);

router.get('/categories', catalog.listCategories);
router.post('/categories', requireAdmin, catalog.createCategory);
router.put('/categories/:id', requireAdmin, catalog.updateCategory);
router.delete('/categories/:id', requireAdmin, catalog.removeCategory);
router.post('/admin/images', requireAdmin, receiveImage, saveImage);

module.exports = router;
