USE petfit;
SET NAMES utf8mb4 COLLATE utf8mb4_unicode_ci;
START TRANSACTION;

INSERT INTO categories (name, slug)
SELECT demo.name, demo.slug FROM (
    SELECT 'Felszerelés' AS name, 'felszereles' AS slug
    UNION ALL SELECT 'Eledel', 'eledel'
    UNION ALL SELECT 'Játék', 'jatek'
    UNION ALL SELECT 'Élőhely', 'elohely'
    UNION ALL SELECT 'Fekhelyek', 'fekhelyek'
    UNION ALL SELECT 'Ápolás', 'apolas'
    UNION ALL SELECT 'Etetés', 'etetes'
    UNION ALL SELECT 'Akváriumtechnika', 'akvariumtechnika'
) demo
WHERE NOT EXISTS (SELECT 1 FROM categories c WHERE c.name = demo.name OR c.slug = demo.slug);

CREATE TEMPORARY TABLE demo_products (
    name VARCHAR(120), description TEXT, species VARCHAR(10), price DECIMAL(10,2),
    stock INT, slug VARCHAR(80), photo VARCHAR(60)
) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

INSERT INTO demo_products VALUES
('Állítható kutyahám', 'Párnázott hám mindennapi sétához. Négy ponton állítható, könnyű csatokkal. A nyak- és mellkaskörfogat alapján válassz méretet.', 'dog', 6990, 12, 'felszereles', 'ham'),
('Pihe-puha kutyafekhely', 'Kerek, peremes fekhely puha béléssel és levehető huzattal. Nyugodt pihenőhely a nappaliban vagy a hálóban.', 'dog', 11990, 8, 'fekhelyek', 'fekhely'),
('Szövött nyakörv', 'Könnyű, szőtt nyakörv állítható csattal és fém karikával. Mérd meg a nyakkörfogatot a megfelelő változathoz.', 'dog', 3190, 12, 'felszereles', 'nyakorv'),
('Bordázott jutalomlabda', 'Rugalmas jutalomlabda játékhoz és elfoglaltsághoz. Bordázott felülete jól megfogható közepes és nagyobb kutyáknak.', 'dog', 2490, 20, 'jatek', 'labda'),
('Csirkés szárazeledel', 'Ropogós falatok felnőtt kutyáknak. Zárható 1 kg-os tasak a könnyű tároláshoz.', 'dog', 4190, 23, 'eledel', 'kutyaeledel'),
('Csúszásgátlós etetőtál', 'Rozsdamentes acéltál stabil, szilikonos talppal. Könnyen tisztítható, vízhez és eledelhez is használható.', 'dog', 2890, 16, 'etetes', 'tal'),
('Fa nyelű ápolókefe', 'Kényelmes fogású kefe laza szőrszálak eltávolítására. Hosszabb bundánál kis szakaszokban használd.', 'dog', 3490, 14, 'apolas', 'kefe'),
('Tollas macskapálca', 'Könnyű pálca tollas véggel, közös játékhoz. Használat után tedd el a játékot.', 'cat', 2290, 18, 'jatek', 'macskapalca'),
('Kartonos kaparóágy', 'Vízszintes kaparó vastag hullámkartonból, stabil fa kerettel. Alacsony kialakítás, kényelmesen megközelíthető.', 'cat', 5290, 12, 'elohely', 'kaparo'),
('Pulykás macskaeledel', 'Puha pulykás falatok szaftos állaggal. Egy adag 85 g-os konzervben.', 'cat', 790, 36, 'eledel', 'macskaeledel'),
('Terráriumi búvóhely', 'Kerámia búvóhely kisebb terráriumi állatoknak. Ívelt nyílás, sima felület és természetes homokszín.', 'reptile', 3990, 10, 'elohely', 'buvobarlang'),
('Sekély terráriumi itató', 'Kőhatású itató alacsony peremmel és stabil alappal. Kivehető és könnyen tisztítható.', 'reptile', 2590, 9, 'etetes', 'hullotal'),
('Lemezes haltáp', 'Lemezes eledel trópusi díszhalaknak, 50 g. Kis adagokban szórd a víz felszínére.', 'fish', 1490, 30, 'eledel', 'haltap'),
('Kompakt akváriumszűrő', 'Belső szűrő kisebb édesvízi akváriumhoz. Tapadókoronggal helyezhető az üvegfalra.', 'fish', 7990, 7, 'akvariumtechnika', 'szuro'),
('Fa rágójáték', 'Kezeletlen fából készült rágójáték kis rágcsálóknak. Különböző méretű darabokkal.', 'rodent', 1290, 20, 'jatek', 'ragojatek'),
('Fonott bújóalagút', 'Természetes növényi rostból fonott kétvégű alagút kis rágcsálók búvóhelyéhez.', 'rodent', 2790, 11, 'elohely', 'alagut');

INSERT INTO products (category_id, name, description, species, price, stock, image_url)
SELECT c.id, d.name, d.description, d.species, d.price, d.stock, CONCAT('/images/products/', d.photo, '.jpg')
FROM demo_products d JOIN categories c ON c.slug = d.slug
WHERE NOT EXISTS (SELECT 1 FROM products p WHERE p.name = d.name AND p.species = d.species);

-- A korábbi demókatalógus hiányzó képeinek pótlása.
UPDATE products p JOIN demo_products d ON p.name = d.name AND p.species = d.species
SET p.image_url = CONCAT('/images/products/', d.photo, '.jpg')
WHERE p.image_url IS NULL AND p.deleted_at IS NULL;

INSERT INTO product_pet_rules (product_id, species, min_age, max_age, min_weight, max_weight, pet_size, activity_level)
SELECT p.id, p.species,
    CASE d.photo WHEN 'ham' THEN 12 WHEN 'kutyaeledel' THEN 12 WHEN 'nyakorv' THEN 6 END,
    CASE d.photo WHEN 'ham' THEN 144 WHEN 'kutyaeledel' THEN 120 END,
    CASE d.photo WHEN 'ham' THEN 6 WHEN 'nyakorv' THEN 2 WHEN 'labda' THEN 18 END,
    CASE d.photo WHEN 'ham' THEN 28 WHEN 'nyakorv' THEN 10 END,
    CASE d.photo WHEN 'ham' THEN 'medium' WHEN 'nyakorv' THEN 'small' WHEN 'labda' THEN 'large' END,
    CASE d.photo WHEN 'ham' THEN 'medium' WHEN 'labda' THEN 'high' END
FROM products p JOIN demo_products d ON p.name = d.name AND p.species = d.species
WHERE p.deleted_at IS NULL AND NOT EXISTS (SELECT 1 FROM product_pet_rules r WHERE r.product_id = p.id);

INSERT INTO product_sizes (product_id, size_name, min_neck, max_neck, min_chest, max_chest, min_weight, max_weight, stock)
SELECT p.id, s.size_name, s.min_neck, s.max_neck, s.min_chest, s.max_chest, s.min_weight, s.max_weight, s.stock
FROM (
    SELECT 'ham' AS photo, 'S' AS size_name, 22 AS min_neck, 32 AS max_neck, 36 AS min_chest, 49 AS max_chest, 4 AS min_weight, 9 AS max_weight, 8 AS stock
    UNION ALL SELECT 'ham', 'M', 30, 42, 48, 64, 8, 20, 12
    UNION ALL SELECT 'ham', 'L', 40, 58, 62, 85, 18, 36, 6
    UNION ALL SELECT 'nyakorv', 'S', 20, 32, NULL, NULL, NULL, NULL, 7
    UNION ALL SELECT 'nyakorv', 'M', 30, 45, NULL, NULL, NULL, NULL, 8
    UNION ALL SELECT 'nyakorv', 'L', 43, 61, NULL, NULL, NULL, NULL, 5
) s JOIN demo_products d ON d.photo = s.photo
JOIN products p ON p.name = d.name AND p.species = d.species
WHERE p.deleted_at IS NULL AND NOT EXISTS (
    SELECT 1 FROM product_sizes ps WHERE ps.product_id = p.id AND ps.size_name = s.size_name
);

-- Helyi bemutatófiókokhoz előre kiszámított bcrypt hash.
INSERT INTO users (username, email, password_hash, role)
SELECT 'PetFit Demo', 'demo@petfit.example', '$2b$12$8IhDiddq9FD/H3D4t6erFuXQBD.0/nA5c4J8wfG4.BukKe99hMqXW', 'user'
WHERE NOT EXISTS (SELECT 1 FROM users WHERE email = 'demo@petfit.example' OR username = 'PetFit Demo');
INSERT INTO users (username, email, password_hash, role)
SELECT 'PetFit Admin', 'admin@petfit.example', '$2b$12$.FJE4D.jDXnLzzoPUXfnXO2qV/M3phoGOH.zLcNNf/bZkB9CsgX7m', 'admin'
WHERE NOT EXISTS (SELECT 1 FROM users WHERE email = 'admin@petfit.example' OR username = 'PetFit Admin');

SET @demo_user = (SELECT id FROM users WHERE email = 'demo@petfit.example');
INSERT INTO pets (user_id, name, species, breed, birth_date, weight, size, activity_level, gender)
SELECT @demo_user, 'Bodri', 'dog', 'Keverék', DATE_SUB(UTC_DATE(), INTERVAL 3 YEAR), 12, 'medium', 'medium', 'male'
WHERE @demo_user IS NOT NULL AND NOT EXISTS (SELECT 1 FROM pets WHERE user_id = @demo_user AND name = 'Bodri');
INSERT INTO active_pets (user_id, pet_id)
SELECT @demo_user, MIN(id) FROM pets WHERE user_id = @demo_user AND name = 'Bodri'
HAVING MIN(id) IS NOT NULL AND NOT EXISTS (SELECT 1 FROM active_pets WHERE user_id = @demo_user);

INSERT INTO reviews (user_id, product_id, rating, comment)
SELECT @demo_user, p.id, 5, CASE d.photo
    WHEN 'ham' THEN 'Bodrihoz jól passzolt az M-es méret. Könnyű feladni.'
    WHEN 'labda' THEN 'Jól bírja a közös játékot a kertben.'
    ELSE 'A leírás alapján könnyű volt választani.' END
FROM products p JOIN demo_products d ON p.name = d.name AND p.species = d.species
WHERE @demo_user IS NOT NULL AND p.deleted_at IS NULL AND d.photo IN ('ham', 'labda', 'tal')
AND NOT EXISTS (SELECT 1 FROM reviews r WHERE r.product_id = p.id AND r.user_id = @demo_user);

SET @sample_address = '1117 Budapest, Bemutató utca 12.';
INSERT INTO orders (user_id, status, shipping_address, total_price)
SELECT @demo_user, 'completed', @sample_address, SUM(p.price * IF(d.photo = 'labda', 2, 1))
FROM products p JOIN demo_products d ON p.name = d.name AND p.species = d.species
WHERE d.photo IN ('ham', 'labda', 'tal') AND p.deleted_at IS NULL AND @demo_user IS NOT NULL
HAVING COUNT(*) > 0 AND NOT EXISTS (
    SELECT 1 FROM orders WHERE user_id = @demo_user AND shipping_address = @sample_address
);
SET @sample_order = IF(ROW_COUNT() = 1, LAST_INSERT_ID(), NULL);
INSERT INTO order_items (order_id, product_id, product_name, size_name, quantity, unit_price)
SELECT @sample_order, p.id, p.name, IF(d.photo = 'ham', 'M', NULL), IF(d.photo = 'labda', 2, 1), p.price
FROM products p JOIN demo_products d ON p.name = d.name AND p.species = d.species
WHERE @sample_order IS NOT NULL AND p.deleted_at IS NULL AND d.photo IN ('ham', 'labda', 'tal');

DROP TEMPORARY TABLE demo_products;
COMMIT;
