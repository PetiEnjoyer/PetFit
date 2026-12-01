const { Router } = require('express');
const { requireAuth } = require('../middleware/auth');
const pets = require('../controllers/pets');

const router = Router();

router.use('/pets', requireAuth);
router.get('/pets', pets.listPets);
router.post('/pets', pets.createPet);
router.put('/pets/active', pets.choosePet);
router.get('/pets/:id', pets.getPet);
router.put('/pets/:id', pets.updatePet);
router.delete('/pets/:id', pets.deletePet);

module.exports = router;
