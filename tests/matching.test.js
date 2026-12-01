const { test } = require('node:test');
const assert = require('node:assert/strict');
const { matchProduct } = require('../backend/services/matching');

const dog = { name: 'Bodri', species: 'dog', birth_date: '2021-08-03', weight: '12.300',
    size: 'medium', activity_level: 'medium' };
const today = new Date('2026-03-20T12:00:00Z');

test('A más fajhoz tartozó termék nem kap Smart Match pontszámot', () => {
    for (const species of ['reptile', 'fish']) {
        assert.equal(matchProduct(species, [{ species }], dog, today), null);
        assert.equal(matchProduct(species, [{ species: null }], dog, today), null);
        assert.equal(matchProduct(species, [{ species: 'dog' }], dog, today), null);
    }
});

test('A más fajra megadott szabály kimarad az azonos fajú termék értékeléséből', () => {
    const wrongRule = { species: 'cat' };
    const dogRule = { species: 'dog', min_weight: 15, activity_level: 'high' };

    assert.equal(matchProduct('dog', [wrongRule], dog, today), null);
    const match = matchProduct('dog', [wrongRule, dogRule], dog, today);
    assert.equal(match.score, 65);
    assert.equal(match.pet_name, 'Bodri');
    assert.deepEqual(match.details.filter(criterion => !criterion.matched).map(criterion => criterion.key),
        ['weight', 'activity_level']);
});

test('A faj nélküli szabály a termék saját állatfajára alkalmazható', () => {
    assert.equal(matchProduct('dog', [{ species: null }], dog, today).score, 100);
    assert.equal(matchProduct('dog', [], dog, today), null);
    assert.equal(matchProduct('dog', [{ species: 'dog' }], null, today), null);
});
