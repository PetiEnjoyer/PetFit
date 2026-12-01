const { pool, transaction } = require('../db');

const petFields = 'p.id, p.name, p.species, p.breed, p.birth_date, p.weight, p.size, p.activity_level, p.gender';

async function findPets(userId) {
    const [rows] = await pool.execute(`
        SELECT ${petFields}, a.pet_id AS active_pet_id
        FROM pets AS p
        LEFT JOIN active_pets AS a ON a.user_id = p.user_id AND a.pet_id = p.id
        WHERE p.user_id = ? ORDER BY p.id
    `, [userId]);
    const activeId = rows.find(row => row.active_pet_id !== null)?.active_pet_id ?? null;
    return { pets: rows.map(({ active_pet_id, ...pet }) => pet), active_pet_id: activeId };
}

async function findPet(userId, petId, connection = pool) {
    const [[pet]] = await connection.execute(`
        SELECT ${petFields} FROM pets AS p WHERE p.user_id = ? AND p.id = ?
    `, [userId, petId]);
    return pet || null;
}

async function findActivePet(userId, connection = pool) {
    const [[pet]] = await connection.execute(`
        SELECT ${petFields} FROM active_pets AS a
        JOIN pets AS p ON a.user_id = p.user_id AND a.pet_id = p.id
        WHERE a.user_id = ?
    `, [userId]);
    return pet || null;
}

function petValues(pet) {
    return [pet.name, pet.species, pet.breed, pet.birth_date, pet.weight, pet.size, pet.activity_level, pet.gender];
}

async function addPet(userId, pet) {
    const [result] = await pool.execute(`
        INSERT INTO pets (user_id, name, species, breed, birth_date, weight, size, activity_level, gender)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [userId, ...petValues(pet)]);
    return { id: result.insertId, ...pet };
}

async function changePet(userId, petId, pet) {
    const [result] = await pool.execute(`
        UPDATE pets SET name = ?, species = ?, breed = ?, birth_date = ?, weight = ?,
                        size = ?, activity_level = ?, gender = ?
        WHERE user_id = ? AND id = ?
    `, [...petValues(pet), userId, petId]);
    return result.affectedRows ? { id: petId, ...pet } : findPet(userId, petId);
}

async function removePet(userId, petId) {
    const [result] = await pool.execute('DELETE FROM pets WHERE user_id = ? AND id = ?', [userId, petId]);
    return result.affectedRows > 0;
}

async function setActivePet(userId, petId) {
    if (petId === null) {
        await pool.execute('DELETE FROM active_pets WHERE user_id = ?', [userId]);
        return true;
    }
    return transaction(async connection => {
        const [[pet]] = await connection.execute('SELECT id FROM pets WHERE user_id = ? AND id = ? FOR UPDATE',
            [userId, petId]);
        if (!pet) return false;
        await connection.execute(`
            INSERT INTO active_pets (user_id, pet_id) VALUES (?, ?)
            ON DUPLICATE KEY UPDATE pet_id = ?
        `, [userId, petId, petId]);
        return true;
    });
}

module.exports = { findPets, findPet, findActivePet, addPet, changePet, removePet, setActivePet };
