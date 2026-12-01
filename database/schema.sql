CREATE DATABASE IF NOT EXISTS petfit CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE petfit;

CREATE TABLE IF NOT EXISTS users (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(40) NOT NULL UNIQUE,
    email VARCHAR(254) DEFAULT NULL UNIQUE,
    password_hash VARCHAR(60) NOT NULL,
    role ENUM('user', 'admin') NOT NULL DEFAULT 'user',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS sessions (
    token_hash CHAR(64) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY,
    user_id INT UNSIGNED NOT NULL,
    expires_at DATETIME NOT NULL,
    INDEX sessions_expiry (expires_at),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS pets (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    user_id INT UNSIGNED NOT NULL,
    name VARCHAR(60) NOT NULL,
    species ENUM('dog', 'cat', 'reptile', 'fish', 'rodent') NOT NULL,
    breed VARCHAR(80) NOT NULL DEFAULT '',
    birth_date DATE NOT NULL,
    weight DECIMAL(8,3) NOT NULL CHECK (weight > 0),
    size ENUM('small', 'medium', 'large') NOT NULL,
    activity_level ENUM('low', 'medium', 'high') NOT NULL,
    gender ENUM('female', 'male', 'unknown') NOT NULL DEFAULT 'unknown',
    UNIQUE KEY pet_owner (user_id, id),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS active_pets (
    user_id INT UNSIGNED PRIMARY KEY,
    pet_id INT UNSIGNED NOT NULL,
    -- Az összetett kulcs kizárja más felhasználó kisállatát.
    FOREIGN KEY (user_id, pet_id) REFERENCES pets(user_id, id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS categories (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(80) NOT NULL UNIQUE,
    slug VARCHAR(80) NOT NULL UNIQUE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS products (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    category_id INT UNSIGNED NOT NULL,
    name VARCHAR(120) NOT NULL,
    description TEXT NOT NULL,
    species ENUM('dog', 'cat', 'reptile', 'fish', 'rodent') NOT NULL,
    price DECIMAL(10,2) NOT NULL CHECK (price >= 0),
    stock INT UNSIGNED NOT NULL DEFAULT 0, -- Méretváltozat nélküli termék készlete.
    image_url VARCHAR(500) DEFAULT NULL,
    deleted_at DATETIME DEFAULT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX catalog_species (species, deleted_at),
    FOREIGN KEY (category_id) REFERENCES categories(id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS product_sizes (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    product_id INT UNSIGNED NOT NULL,
    size_name VARCHAR(50) NOT NULL,
    min_neck DECIMAL(7,2) UNSIGNED DEFAULT NULL,
    max_neck DECIMAL(7,2) UNSIGNED DEFAULT NULL,
    min_chest DECIMAL(7,2) UNSIGNED DEFAULT NULL,
    max_chest DECIMAL(7,2) UNSIGNED DEFAULT NULL,
    min_weight DECIMAL(8,3) UNSIGNED DEFAULT NULL,
    max_weight DECIMAL(8,3) UNSIGNED DEFAULT NULL,
    stock INT UNSIGNED NOT NULL DEFAULT 0,
    UNIQUE KEY product_size_name (product_id, size_name),
    UNIQUE KEY size_product (product_id, id),
    CHECK (min_neck IS NULL OR max_neck IS NULL OR min_neck <= max_neck),
    CHECK (min_chest IS NULL OR max_chest IS NULL OR min_chest <= max_chest),
    CHECK (min_weight IS NULL OR max_weight IS NULL OR min_weight <= max_weight),
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS product_pet_rules (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    product_id INT UNSIGNED NOT NULL,
    species ENUM('dog', 'cat', 'reptile', 'fish', 'rodent') DEFAULT NULL,
    min_age SMALLINT UNSIGNED DEFAULT NULL, -- Életkor betöltött hónapokban.
    max_age SMALLINT UNSIGNED DEFAULT NULL,
    min_weight DECIMAL(8,3) UNSIGNED DEFAULT NULL,
    max_weight DECIMAL(8,3) UNSIGNED DEFAULT NULL,
    pet_size ENUM('small', 'medium', 'large') DEFAULT NULL,
    activity_level ENUM('low', 'medium', 'high') DEFAULT NULL,
    CHECK (min_age IS NULL OR max_age IS NULL OR min_age <= max_age),
    CHECK (min_weight IS NULL OR max_weight IS NULL OR min_weight <= max_weight),
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS cart_items (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    user_id INT UNSIGNED NOT NULL,
    product_id INT UNSIGNED NOT NULL,
    product_size_id INT UNSIGNED DEFAULT NULL,
    -- A NULL méret is egyetlen kosársort kap a felhasználó és a termék párjához.
    size_key INT UNSIGNED GENERATED ALWAYS AS (IFNULL(product_size_id, 0)) STORED,
    quantity INT UNSIGNED NOT NULL CHECK (quantity > 0),
    UNIQUE KEY cart_product_size (user_id, product_id, size_key),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
    FOREIGN KEY (product_id, product_size_id) REFERENCES product_sizes(product_id, id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS favourites (
    user_id INT UNSIGNED NOT NULL,
    product_id INT UNSIGNED NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (user_id, product_id),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS orders (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    user_id INT UNSIGNED NOT NULL,
    status ENUM('pending', 'processing', 'shipped', 'delivered', 'completed', 'cancelled') NOT NULL DEFAULT 'pending',
    shipping_address VARCHAR(500) NOT NULL,
    shipping_method ENUM('courier', 'pickup_point') DEFAULT NULL,
    shipping_fee DECIMAL(10,2) NOT NULL DEFAULT 0 CHECK (shipping_fee >= 0),
    shipping_details JSON DEFAULT NULL,
    total_price DECIMAL(14,2) NOT NULL CHECK (total_price >= 0),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX orders_user_date (user_id, created_at),
    FOREIGN KEY (user_id) REFERENCES users(id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS order_items (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    order_id INT UNSIGNED NOT NULL,
    product_id INT UNSIGNED NOT NULL,
    product_name VARCHAR(120) NOT NULL,
    size_name VARCHAR(50) DEFAULT NULL,
    quantity INT UNSIGNED NOT NULL CHECK (quantity > 0),
    unit_price DECIMAL(10,2) NOT NULL CHECK (unit_price >= 0),
    FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
    FOREIGN KEY (product_id) REFERENCES products(id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS reviews (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    user_id INT UNSIGNED NOT NULL,
    product_id INT UNSIGNED NOT NULL,
    rating TINYINT UNSIGNED NOT NULL CHECK (rating BETWEEN 1 AND 5),
    comment VARCHAR(1000) NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY review_user_product (user_id, product_id),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
) ENGINE=InnoDB;
