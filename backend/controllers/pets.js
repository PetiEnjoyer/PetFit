const pets = require('../models/pets');

const speciesValues = ['dog', 'cat', 'reptile', 'fish', 'rodent'];
const sizeValues = ['small', 'medium', 'large'];
const activityValues = ['low', 'medium', 'high'];
const genderValues = ['female', 'male', 'unknown'];

function parseId(value) {
    if ((typeof value !== 'string' && typeof value !== 'number') || !/^\d+$/.test(String(value))) return null;
    const id = Number(value);
    return id >= 1 && id <= 4294967295 ? id : null;
}

function validBirthDate(value) {
    if (typeof value !== 'string' || !/^[1-9]\d{3}-\d{2}-\d{2}$/.test(value)) return false;
    const date = new Date(`${value}T00:00:00Z`);
    const today = new Date();
    const localDate = [today.getFullYear(), String(today.getMonth() + 1).padStart(2, '0'),
        String(today.getDate()).padStart(2, '0')].join('-');
    return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value && value <= localDate;
}

function parseWeight(value) {
    if (typeof value !== 'string' && typeof value !== 'number') return null;
    const text = String(value).trim();
    if (!/^\d{1,5}(\.\d{1,3})?$/.test(text) || Number(text) === 0) return null;
    return Number(text).toFixed(3);
}

function readPet(body = {}) {
    const { name, species, breed = '', birth_date, weight, size, activity_level, gender = 'unknown' } = body || {};
    const cleanName = typeof name === 'string' ? name.trim() : '';
    const cleanBreed = typeof breed === 'string' ? breed.trim() : null;
    const cleanWeight = parseWeight(weight);
    if (!cleanName || Array.from(cleanName).length > 60) return { error: 'A kisállat neve 1–60 karakterből állhat.' };
    if (!speciesValues.includes(species)) return { error: 'Válassz érvényes állatfajt.' };
    if (cleanBreed === null || Array.from(cleanBreed).length > 80) return { error: 'A fajta legfeljebb 80 karakter lehet.' };
    if (!validBirthDate(birth_date)) return { error: 'Adj meg egy érvényes születési dátumot.' };
    if (!cleanWeight) return { error: 'A súly pozitív szám legyen, legfeljebb három tizedesjeggyel.' };
    if (!sizeValues.includes(size)) return { error: 'Válassz érvényes testméretet.' };
    if (!activityValues.includes(activity_level)) return { error: 'Válassz érvényes aktivitási szintet.' };
    if (!genderValues.includes(gender)) return { error: 'Válassz érvényes nemet.' };
    return {
        pet: { name: cleanName, species, breed: cleanBreed, birth_date, weight: cleanWeight,
            size, activity_level, gender }
    };
}

function invalidId(res) {
    return res.status(400).json({ error: 'Érvénytelen kisállat-azonosító.' });
}

function missingPet(res) {
    return res.status(404).json({ error: 'A kisállat nem található.' });
}

async function listPets(req, res) {
    res.set('Cache-Control', 'no-store').json(await pets.findPets(req.user.id));
}

async function getPet(req, res) {
    const id = parseId(req.params.id);
    if (!id) return invalidId(res);
    const pet = await pets.findPet(req.user.id, id);
    if (!pet) return missingPet(res);
    res.set('Cache-Control', 'no-store').json({ pet });
}

async function createPet(req, res) {
    const { pet, error } = readPet(req.body);
    if (error) return res.status(400).json({ error });
    res.status(201).json({ pet: await pets.addPet(req.user.id, pet) });
}

async function updatePet(req, res) {
    const id = parseId(req.params.id);
    if (!id) return invalidId(res);
    const { pet, error } = readPet(req.body);
    if (error) return res.status(400).json({ error });
    const updated = await pets.changePet(req.user.id, id, pet);
    if (!updated) return missingPet(res);
    res.json({ pet: updated });
}

async function deletePet(req, res) {
    const id = parseId(req.params.id);
    if (!id) return invalidId(res);
    if (!await pets.removePet(req.user.id, id)) return missingPet(res);
    res.status(204).end();
}

async function choosePet(req, res) {
    const requested = req.body?.pet_id;
    const id = parseId(requested);
    if (requested !== null && !id) return invalidId(res);
    if (!await pets.setActivePet(req.user.id, id)) return missingPet(res);
    res.json({ active_pet_id: id });
}

module.exports = { listPets, getPet, createPet, updatePet, deletePet, choosePet };
