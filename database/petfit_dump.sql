-- PetFit demo database export generated from MariaDB table definitions and rows.
-- Server version: 10.4.32-MariaDB
-- Import into an empty database.
SET NAMES utf8mb4;
SET @OLD_PETFIT_FK = @@FOREIGN_KEY_CHECKS;
SET @OLD_PETFIT_TZ = @@TIME_ZONE;
SET @OLD_PETFIT_SQL_MODE = @@SQL_MODE;
SET FOREIGN_KEY_CHECKS = 0;
SET TIME_ZONE = '+00:00';
SET SQL_MODE = 'NO_AUTO_VALUE_ON_ZERO';

CREATE TABLE `active_pets` (
  `user_id` int(10) unsigned NOT NULL,
  `pet_id` int(10) unsigned NOT NULL,
  PRIMARY KEY (`user_id`),
  KEY `user_id` (`user_id`,`pet_id`),
  CONSTRAINT `active_pets_ibfk_1` FOREIGN KEY (`user_id`, `pet_id`) REFERENCES `pets` (`user_id`, `id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
INSERT INTO `active_pets` (`user_id`, `pet_id`) VALUES
(1, 1);

CREATE TABLE `cart_items` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `user_id` int(10) unsigned NOT NULL,
  `product_id` int(10) unsigned NOT NULL,
  `product_size_id` int(10) unsigned DEFAULT NULL,
  `size_key` int(10) unsigned GENERATED ALWAYS AS (ifnull(`product_size_id`,0)) STORED,
  `quantity` int(10) unsigned NOT NULL CHECK (`quantity` > 0),
  PRIMARY KEY (`id`),
  UNIQUE KEY `cart_product_size` (`user_id`,`product_id`,`size_key`),
  KEY `product_id` (`product_id`,`product_size_id`),
  CONSTRAINT `cart_items_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  CONSTRAINT `cart_items_ibfk_2` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`) ON DELETE CASCADE,
  CONSTRAINT `cart_items_ibfk_3` FOREIGN KEY (`product_id`, `product_size_id`) REFERENCES `product_sizes` (`product_id`, `id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `categories` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `name` varchar(80) NOT NULL,
  `slug` varchar(80) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `name` (`name`),
  UNIQUE KEY `slug` (`slug`)
) ENGINE=InnoDB AUTO_INCREMENT=16 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
INSERT INTO `categories` (`id`, `name`, `slug`) VALUES
(1, 'Felszerelés', 'felszereles'),
(2, 'Eledel', 'eledel'),
(3, 'Játék', 'jatek'),
(4, 'Élőhely', 'elohely'),
(5, 'Fekhelyek', 'fekhelyek'),
(6, 'Ápolás', 'apolas'),
(7, 'Etetés', 'etetes'),
(8, 'Akváriumtechnika', 'akvariumtechnika');

CREATE TABLE `favourites` (
  `user_id` int(10) unsigned NOT NULL,
  `product_id` int(10) unsigned NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`user_id`,`product_id`),
  KEY `product_id` (`product_id`),
  CONSTRAINT `favourites_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  CONSTRAINT `favourites_ibfk_2` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `order_items` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `order_id` int(10) unsigned NOT NULL,
  `product_id` int(10) unsigned NOT NULL,
  `product_name` varchar(120) NOT NULL,
  `size_name` varchar(50) DEFAULT NULL,
  `quantity` int(10) unsigned NOT NULL CHECK (`quantity` > 0),
  `unit_price` decimal(10,2) NOT NULL CHECK (`unit_price` >= 0),
  PRIMARY KEY (`id`),
  KEY `order_id` (`order_id`),
  KEY `product_id` (`product_id`),
  CONSTRAINT `order_items_ibfk_1` FOREIGN KEY (`order_id`) REFERENCES `orders` (`id`) ON DELETE CASCADE,
  CONSTRAINT `order_items_ibfk_2` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
INSERT INTO `order_items` (`id`, `order_id`, `product_id`, `product_name`, `size_name`, `quantity`, `unit_price`) VALUES
(1, 1, 1, 'Állítható kutyahám', 'M', 1, '6990.00'),
(2, 1, 4, 'Bordázott jutalomlabda', NULL, 2, '2490.00'),
(3, 1, 6, 'Csúszásgátlós etetőtál', NULL, 1, '2890.00');

CREATE TABLE `orders` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `user_id` int(10) unsigned NOT NULL,
  `status` enum('pending','processing','shipped','delivered','completed','cancelled') NOT NULL DEFAULT 'pending',
  `shipping_address` varchar(500) NOT NULL,
  `shipping_method` enum('courier','pickup_point') DEFAULT NULL,
  `shipping_fee` decimal(10,2) NOT NULL DEFAULT 0.00 CHECK (`shipping_fee` >= 0),
  `shipping_details` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`shipping_details`)),
  `total_price` decimal(14,2) NOT NULL CHECK (`total_price` >= 0),
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `orders_user_date` (`user_id`,`created_at`),
  CONSTRAINT `orders_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
INSERT INTO `orders` (`id`, `user_id`, `status`, `shipping_address`, `shipping_method`, `shipping_fee`, `shipping_details`, `total_price`, `created_at`) VALUES
(1, 1, 'completed', '1117 Budapest, Bemutató utca 12.', NULL, '0.00', NULL, '14860.00', '2026-12-01 12:25:12');

CREATE TABLE `pets` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `user_id` int(10) unsigned NOT NULL,
  `name` varchar(60) NOT NULL,
  `species` enum('dog','cat','reptile','fish','rodent') NOT NULL,
  `breed` varchar(80) NOT NULL DEFAULT '',
  `birth_date` date NOT NULL,
  `weight` decimal(8,3) NOT NULL CHECK (`weight` > 0),
  `size` enum('small','medium','large') NOT NULL,
  `activity_level` enum('low','medium','high') NOT NULL,
  `gender` enum('female','male','unknown') NOT NULL DEFAULT 'unknown',
  PRIMARY KEY (`id`),
  UNIQUE KEY `pet_owner` (`user_id`,`id`),
  CONSTRAINT `pets_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
INSERT INTO `pets` (`id`, `user_id`, `name`, `species`, `breed`, `birth_date`, `weight`, `size`, `activity_level`, `gender`) VALUES
(1, 1, 'Bodri', 'dog', 'Keverék', '2023-12-01', '12.000', 'medium', 'medium', 'male');

CREATE TABLE `product_pet_rules` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `product_id` int(10) unsigned NOT NULL,
  `species` enum('dog','cat','reptile','fish','rodent') DEFAULT NULL,
  `min_age` smallint(5) unsigned DEFAULT NULL,
  `max_age` smallint(5) unsigned DEFAULT NULL,
  `min_weight` decimal(8,3) unsigned DEFAULT NULL,
  `max_weight` decimal(8,3) unsigned DEFAULT NULL,
  `pet_size` enum('small','medium','large') DEFAULT NULL,
  `activity_level` enum('low','medium','high') DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `product_id` (`product_id`),
  CONSTRAINT `product_pet_rules_ibfk_1` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`) ON DELETE CASCADE,
  CONSTRAINT `CONSTRAINT_1` CHECK (`min_age` is null or `max_age` is null or `min_age` <= `max_age`),
  CONSTRAINT `CONSTRAINT_2` CHECK (`min_weight` is null or `max_weight` is null or `min_weight` <= `max_weight`)
) ENGINE=InnoDB AUTO_INCREMENT=32 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
INSERT INTO `product_pet_rules` (`id`, `product_id`, `species`, `min_age`, `max_age`, `min_weight`, `max_weight`, `pet_size`, `activity_level`) VALUES
(1, 1, 'dog', 12, 144, '6.000', '28.000', 'medium', 'medium'),
(2, 2, 'dog', NULL, NULL, NULL, NULL, NULL, NULL),
(3, 3, 'dog', 6, NULL, '2.000', '10.000', 'small', NULL),
(4, 4, 'dog', NULL, NULL, '18.000', NULL, 'large', 'high'),
(5, 5, 'dog', 12, 120, NULL, NULL, NULL, NULL),
(6, 6, 'dog', NULL, NULL, NULL, NULL, NULL, NULL),
(7, 7, 'dog', NULL, NULL, NULL, NULL, NULL, NULL),
(8, 8, 'cat', NULL, NULL, NULL, NULL, NULL, NULL),
(9, 9, 'cat', NULL, NULL, NULL, NULL, NULL, NULL),
(10, 10, 'cat', NULL, NULL, NULL, NULL, NULL, NULL),
(11, 11, 'reptile', NULL, NULL, NULL, NULL, NULL, NULL),
(12, 12, 'reptile', NULL, NULL, NULL, NULL, NULL, NULL),
(13, 13, 'fish', NULL, NULL, NULL, NULL, NULL, NULL),
(14, 14, 'fish', NULL, NULL, NULL, NULL, NULL, NULL),
(15, 15, 'rodent', NULL, NULL, NULL, NULL, NULL, NULL),
(16, 16, 'rodent', NULL, NULL, NULL, NULL, NULL, NULL);

CREATE TABLE `product_sizes` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `product_id` int(10) unsigned NOT NULL,
  `size_name` varchar(50) NOT NULL,
  `min_neck` decimal(7,2) unsigned DEFAULT NULL,
  `max_neck` decimal(7,2) unsigned DEFAULT NULL,
  `min_chest` decimal(7,2) unsigned DEFAULT NULL,
  `max_chest` decimal(7,2) unsigned DEFAULT NULL,
  `min_weight` decimal(8,3) unsigned DEFAULT NULL,
  `max_weight` decimal(8,3) unsigned DEFAULT NULL,
  `stock` int(10) unsigned NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  UNIQUE KEY `product_size_name` (`product_id`,`size_name`),
  UNIQUE KEY `size_product` (`product_id`,`id`),
  CONSTRAINT `product_sizes_ibfk_1` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`) ON DELETE CASCADE,
  CONSTRAINT `CONSTRAINT_1` CHECK (`min_neck` is null or `max_neck` is null or `min_neck` <= `max_neck`),
  CONSTRAINT `CONSTRAINT_2` CHECK (`min_chest` is null or `max_chest` is null or `min_chest` <= `max_chest`),
  CONSTRAINT `CONSTRAINT_3` CHECK (`min_weight` is null or `max_weight` is null or `min_weight` <= `max_weight`)
) ENGINE=InnoDB AUTO_INCREMENT=8 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
INSERT INTO `product_sizes` (`id`, `product_id`, `size_name`, `min_neck`, `max_neck`, `min_chest`, `max_chest`, `min_weight`, `max_weight`, `stock`) VALUES
(1, 1, 'L', '40.00', '58.00', '62.00', '85.00', '18.000', '36.000', 6),
(2, 1, 'M', '30.00', '42.00', '48.00', '64.00', '8.000', '20.000', 12),
(3, 1, 'S', '22.00', '32.00', '36.00', '49.00', '4.000', '9.000', 8),
(4, 3, 'L', '43.00', '61.00', NULL, NULL, NULL, NULL, 5),
(5, 3, 'M', '30.00', '45.00', NULL, NULL, NULL, NULL, 8),
(6, 3, 'S', '20.00', '32.00', NULL, NULL, NULL, NULL, 7);

CREATE TABLE `products` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `category_id` int(10) unsigned NOT NULL,
  `name` varchar(120) NOT NULL,
  `description` text NOT NULL,
  `species` enum('dog','cat','reptile','fish','rodent') NOT NULL,
  `price` decimal(10,2) NOT NULL CHECK (`price` >= 0),
  `stock` int(10) unsigned NOT NULL DEFAULT 0,
  `image_url` varchar(500) DEFAULT NULL,
  `deleted_at` datetime DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `catalog_species` (`species`,`deleted_at`),
  KEY `category_id` (`category_id`),
  CONSTRAINT `products_ibfk_1` FOREIGN KEY (`category_id`) REFERENCES `categories` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=32 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
INSERT INTO `products` (`id`, `category_id`, `name`, `description`, `species`, `price`, `stock`, `image_url`, `deleted_at`, `created_at`) VALUES
(1, 1, 'Állítható kutyahám', 'Párnázott hám mindennapi sétához. Négy ponton állítható, könnyű csatokkal. A nyak- és mellkaskörfogat alapján válassz méretet.', 'dog', '6990.00', 12, '/images/products/ham.jpg', NULL, '2026-12-01 12:25:12'),
(2, 5, 'Pihe-puha kutyafekhely', 'Kerek, peremes fekhely puha béléssel és levehető huzattal. Nyugodt pihenőhely a nappaliban vagy a hálóban.', 'dog', '11990.00', 8, '/images/products/fekhely.jpg', NULL, '2026-12-01 12:25:12'),
(3, 1, 'Szövött nyakörv', 'Könnyű, szőtt nyakörv állítható csattal és fém karikával. Mérd meg a nyakkörfogatot a megfelelő változathoz.', 'dog', '3190.00', 12, '/images/products/nyakorv.jpg', NULL, '2026-12-01 12:25:12'),
(4, 3, 'Bordázott jutalomlabda', 'Rugalmas jutalomlabda játékhoz és elfoglaltsághoz. Bordázott felülete jól megfogható közepes és nagyobb kutyáknak.', 'dog', '2490.00', 20, '/images/products/labda.jpg', NULL, '2026-12-01 12:25:12'),
(5, 2, 'Csirkés szárazeledel', 'Ropogós falatok felnőtt kutyáknak. Zárható 1 kg-os tasak a könnyű tároláshoz.', 'dog', '4190.00', 23, '/images/products/kutyaeledel.jpg', NULL, '2026-12-01 12:25:12'),
(6, 7, 'Csúszásgátlós etetőtál', 'Rozsdamentes acéltál stabil, szilikonos talppal. Könnyen tisztítható, vízhez és eledelhez is használható.', 'dog', '2890.00', 16, '/images/products/tal.jpg', NULL, '2026-12-01 12:25:12'),
(7, 6, 'Fa nyelű ápolókefe', 'Kényelmes fogású kefe laza szőrszálak eltávolítására. Hosszabb bundánál kis szakaszokban használd.', 'dog', '3490.00', 14, '/images/products/kefe.jpg', NULL, '2026-12-01 12:25:12'),
(8, 3, 'Tollas macskapálca', 'Könnyű pálca tollas véggel, közös játékhoz. Használat után tedd el a játékot.', 'cat', '2290.00', 18, '/images/products/macskapalca.jpg', NULL, '2026-12-01 12:25:12'),
(9, 4, 'Kartonos kaparóágy', 'Vízszintes kaparó vastag hullámkartonból, stabil fa kerettel. Alacsony kialakítás, kényelmesen megközelíthető.', 'cat', '5290.00', 12, '/images/products/kaparo.jpg', NULL, '2026-12-01 12:25:12'),
(10, 2, 'Pulykás macskaeledel', 'Puha pulykás falatok szaftos állaggal. Egy adag 85 g-os konzervben.', 'cat', '790.00', 36, '/images/products/macskaeledel.jpg', NULL, '2026-12-01 12:25:12'),
(11, 4, 'Terráriumi búvóhely', 'Kerámia búvóhely kisebb terráriumi állatoknak. Ívelt nyílás, sima felület és természetes homokszín.', 'reptile', '3990.00', 10, '/images/products/buvobarlang.jpg', NULL, '2026-12-01 12:25:12'),
(12, 7, 'Sekély terráriumi itató', 'Kőhatású itató alacsony peremmel és stabil alappal. Kivehető és könnyen tisztítható.', 'reptile', '2590.00', 9, '/images/products/hullotal.jpg', NULL, '2026-12-01 12:25:12'),
(13, 2, 'Lemezes haltáp', 'Lemezes eledel trópusi díszhalaknak, 50 g. Kis adagokban szórd a víz felszínére.', 'fish', '1490.00', 30, '/images/products/haltap.jpg', NULL, '2026-12-01 12:25:12'),
(14, 8, 'Kompakt akváriumszűrő', 'Belső szűrő kisebb édesvízi akváriumhoz. Tapadókoronggal helyezhető az üvegfalra.', 'fish', '7990.00', 7, '/images/products/szuro.jpg', NULL, '2026-12-01 12:25:12'),
(15, 3, 'Fa rágójáték', 'Kezeletlen fából készült rágójáték kis rágcsálóknak. Különböző méretű darabokkal.', 'rodent', '1290.00', 20, '/images/products/ragojatek.jpg', NULL, '2026-12-01 12:25:12'),
(16, 4, 'Fonott bújóalagút', 'Természetes növényi rostból fonott kétvégű alagút kis rágcsálók búvóhelyéhez.', 'rodent', '2790.00', 11, '/images/products/alagut.jpg', NULL, '2026-12-01 12:25:12');

CREATE TABLE `reviews` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `user_id` int(10) unsigned NOT NULL,
  `product_id` int(10) unsigned NOT NULL,
  `rating` tinyint(3) unsigned NOT NULL CHECK (`rating` between 1 and 5),
  `comment` varchar(1000) NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `review_user_product` (`user_id`,`product_id`),
  KEY `product_id` (`product_id`),
  CONSTRAINT `reviews_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  CONSTRAINT `reviews_ibfk_2` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
INSERT INTO `reviews` (`id`, `user_id`, `product_id`, `rating`, `comment`, `created_at`) VALUES
(1, 1, 1, 5, 'Bodrihoz jól passzolt az M-es méret. Könnyű feladni.', '2026-12-01 12:25:12'),
(2, 1, 4, 5, 'Jól bírja a közös játékot a kertben.', '2026-12-01 12:25:12'),
(3, 1, 6, 5, 'A leírás alapján könnyű volt választani.', '2026-12-01 12:25:12');

CREATE TABLE `sessions` (
  `token_hash` char(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  `user_id` int(10) unsigned NOT NULL,
  `expires_at` datetime NOT NULL,
  PRIMARY KEY (`token_hash`),
  KEY `sessions_expiry` (`expires_at`),
  KEY `user_id` (`user_id`),
  CONSTRAINT `sessions_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `users` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `username` varchar(40) NOT NULL,
  `email` varchar(254) DEFAULT NULL,
  `password_hash` varchar(60) NOT NULL,
  `role` enum('user','admin') NOT NULL DEFAULT 'user',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `username` (`username`),
  UNIQUE KEY `email` (`email`)
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
INSERT INTO `users` (`id`, `username`, `email`, `password_hash`, `role`, `created_at`) VALUES
(1, 'PetFit Demo', 'demo@petfit.example', '$2b$12$8IhDiddq9FD/H3D4t6erFuXQBD.0/nA5c4J8wfG4.BukKe99hMqXW', 'user', '2026-12-01 12:25:12'),
(2, 'PetFit Admin', 'admin@petfit.example', '$2b$12$.FJE4D.jDXnLzzoPUXfnXO2qV/M3phoGOH.zLcNNf/bZkB9CsgX7m', 'admin', '2026-12-01 12:25:12');

SET SQL_MODE = @OLD_PETFIT_SQL_MODE;
SET TIME_ZONE = @OLD_PETFIT_TZ;
SET FOREIGN_KEY_CHECKS = @OLD_PETFIT_FK;
