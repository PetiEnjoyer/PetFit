function ageInMonths(birthDate, today = new Date()) {
    const [year, month, day] = birthDate.split('-').map(Number);
    const monthDifference = (today.getUTCFullYear() - year) * 12 + today.getUTCMonth() + 1 - month;
    return monthDifference - Number(today.getUTCDate() < day);
}

function inRange(value, min, max) {
    if (min == null && max == null) return true;
    return value != null && (min == null || value >= Number(min)) && (max == null || value <= Number(max));
}

function matchProduct(productSpecies, rules, pet, today = new Date()) {
    if (!pet || pet.species !== productSpecies || !rules.length) return null;

    const age = ageInMonths(pet.birth_date, today);
    const weight = Number(pet.weight);
    let best = null;

    for (const rule of rules) {
        if (rule.species != null && rule.species !== productSpecies) continue;
        const criteria = [
            ['species', 'Állatfaj', 30, true],
            ['weight', 'Testsúly', 20, inRange(weight, rule.min_weight, rule.max_weight)],
            ['age', 'Életkor', 15, inRange(age, rule.min_age, rule.max_age)],
            ['size', 'Testméret', 20, rule.pet_size == null || rule.pet_size === pet.size],
            ['activity_level', 'Aktivitás', 15, rule.activity_level == null || rule.activity_level === pet.activity_level]
        ];
        const details = criteria.map(([key, label, , matched]) => ({ key, label, matched }));
        const score = criteria.reduce((sum, [, , points, matched]) => sum + (matched ? points : 0), 0);

        if (!best || score > best.score) best = { score, pet_name: pet.name, details };
    }

    return best;
}

function recommendSize(sizes, measurements) {
    return sizes.find(size => {
        if (size.stock === 0) return false;
        const dimensions = ['neck', 'chest', 'weight'].filter(dimension =>
            size[`min_${dimension}`] != null || size[`max_${dimension}`] != null
        );
        return dimensions.length > 0 && dimensions.every(dimension =>
            inRange(measurements[dimension], size[`min_${dimension}`], size[`max_${dimension}`])
        );
    }) || null;
}

module.exports = { matchProduct, recommendSize };
