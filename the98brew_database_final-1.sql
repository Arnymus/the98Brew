-- ============================================================================
-- THE 98 BREW - ONLINE PICKUP ORDERING & INFORMATION MANAGEMENT SYSTEM
-- Database: the98brew | Engine: MySQL 8.0.16+ / MariaDB 10.2.1+ (InnoDB, utf8mb4)
-- ============================================================================

CREATE DATABASE IF NOT EXISTS the98brew CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE the98brew;

-- ============================================================================
-- PART 1: DDL - 14 TABLES & CONSTRAINTS
-- ============================================================================

DROP TABLE IF EXISTS order_item_addons;
DROP TABLE IF EXISTS order_items;
DROP TABLE IF EXISTS orders;
DROP TABLE IF EXISTS customer_reviews;
DROP TABLE IF EXISTS posts;
DROP TABLE IF EXISTS menu_item_sizes;
DROP TABLE IF EXISTS menu_items;
DROP TABLE IF EXISTS addons;
DROP TABLE IF EXISTS categories;
DROP TABLE IF EXISTS users;
DROP TABLE IF EXISTS gallery_images;
DROP TABLE IF EXISTS contact_messages;
DROP TABLE IF EXISTS newsletter_subscribers;
DROP TABLE IF EXISTS site_contents;

-- ---------------------------------------------------------------------
-- 1. users
-- ---------------------------------------------------------------------
CREATE TABLE users (
    USR_ID INT UNSIGNED PRIMARY KEY NOT NULL AUTO_INCREMENT,
    USR_NAME VARCHAR(100) NOT NULL,
    USR_EMAIL VARCHAR(190) NOT NULL,
    USR_PASSWORD_HASH VARCHAR(255) NOT NULL,
    USR_ROLE ENUM('customer', 'admin') NOT NULL DEFAULT 'customer',
    USR_PHONE_NUMBER VARCHAR(40) NULL,
    CONSTRAINT UQ_USERS_EMAIL UNIQUE (USR_EMAIL),
    CONSTRAINT CHK_USR_NAME CHECK (CHAR_LENGTH(TRIM(USR_NAME)) BETWEEN 2 AND 100),
    CONSTRAINT CHK_USR_EMAIL CHECK (USR_EMAIL COLLATE utf8mb4_bin REGEXP '^[a-z0-9._%+-]+@[a-z0-9-]+([.][a-z0-9-]+)*[.][a-z]{2,}$'),
    CONSTRAINT CHK_USR_PASSWORD_HASH CHECK (USR_PASSWORD_HASH COLLATE utf8mb4_bin REGEXP '^[$]2[aby][$][0-9]{2}[$][./A-Za-z0-9]{53}$')
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 2. categories
-- ---------------------------------------------------------------------
CREATE TABLE categories (
    CAT_ID INT UNSIGNED PRIMARY KEY NOT NULL AUTO_INCREMENT,
    CAT_NAME VARCHAR(50) NOT NULL,
    CAT_SLUG VARCHAR(60) NOT NULL,
    CAT_SORT_ORDER INT NOT NULL DEFAULT 0,
    CONSTRAINT UQ_CATEGORIES_NAME UNIQUE (CAT_NAME),
    CONSTRAINT UQ_CATEGORIES_SLUG UNIQUE (CAT_SLUG),
    CONSTRAINT CHK_CAT_NAME CHECK (CHAR_LENGTH(TRIM(CAT_NAME)) >= 1),
    CONSTRAINT CHK_CAT_SLUG CHECK (CAT_SLUG COLLATE utf8mb4_bin REGEXP '^[a-z0-9-]+$')
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 3. menu_items
-- ---------------------------------------------------------------------
CREATE TABLE menu_items (
    MIT_ID INT UNSIGNED PRIMARY KEY NOT NULL AUTO_INCREMENT,
    CAT_ID INT UNSIGNED NOT NULL,
    MIT_NAME VARCHAR(100) NOT NULL,
    MIT_DESCRIPTION VARCHAR(500) NOT NULL,
    MIT_SUPPORTS_HOT BOOLEAN NOT NULL DEFAULT FALSE,
    MIT_IS_AVAILABLE BOOLEAN NOT NULL DEFAULT TRUE,
    MIT_IS_FEATURED BOOLEAN NOT NULL DEFAULT FALSE,
    MIT_IMAGE_URL VARCHAR(255) NULL,
    MIT_CREATED_AT DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    MIT_UPDATED_AT DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT UQ_MENU_ITEM_NAME UNIQUE (MIT_NAME),
    CONSTRAINT CHK_MIT_NAME CHECK (CHAR_LENGTH(TRIM(MIT_NAME)) >= 1),
    CONSTRAINT CHK_MIT_DESCRIPTION CHECK (CHAR_LENGTH(TRIM(MIT_DESCRIPTION)) >= 1),
    CONSTRAINT CHK_MIT_FLAGS CHECK (MIT_SUPPORTS_HOT IN (0, 1) AND MIT_IS_AVAILABLE IN (0, 1) AND MIT_IS_FEATURED IN (0, 1)),
    CONSTRAINT CHK_MIT_IMAGE_URL CHECK (MIT_IMAGE_URL IS NULL OR MIT_IMAGE_URL REGEXP '^[^ ]+[.](jpe?g|png|webp)$'),
    CONSTRAINT FK_MENU_ITEM_CATEGORY FOREIGN KEY (CAT_ID)
        REFERENCES categories (CAT_ID) ON DELETE RESTRICT
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 4. menu_item_sizes
--    Items with sizes: one 'tall' row and one 'grande' row.
--    Items without sizes: exactly one 'regular' row.
-- ---------------------------------------------------------------------
CREATE TABLE menu_item_sizes (
    MIS_ID INT UNSIGNED PRIMARY KEY NOT NULL AUTO_INCREMENT,
    MIT_ID INT UNSIGNED NOT NULL,
    MIS_SIZE ENUM('regular', 'tall', 'grande') NOT NULL,
    MIS_PRICE DECIMAL(8, 2) NOT NULL DEFAULT 0.00,
    CONSTRAINT UQ_MENU_ITEM_SIZE UNIQUE (MIT_ID, MIS_SIZE),
    CONSTRAINT CHK_MIS_PRICE CHECK (MIS_PRICE >= 0),
    CONSTRAINT FK_MENU_ITEM_SIZE_MENU_ITEM FOREIGN KEY (MIT_ID)
        REFERENCES menu_items (MIT_ID) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 5. add_ons
-- ---------------------------------------------------------------------
CREATE TABLE addons (
    ADD_ID INT UNSIGNED PRIMARY KEY NOT NULL AUTO_INCREMENT,
    ADD_NAME VARCHAR(50) NOT NULL,
    ADD_PRICE DECIMAL(6, 2) NOT NULL DEFAULT 0.00,
    ADD_IS_AVAILABLE BOOLEAN NOT NULL DEFAULT TRUE,
    CONSTRAINT UQ_ADD_ONS_NAME UNIQUE (ADD_NAME),
    CONSTRAINT CHK_ADD_PRICE CHECK (ADD_PRICE >= 0),
    CONSTRAINT CHK_ADD_NAME CHECK (CHAR_LENGTH(TRIM(ADD_NAME)) >= 1),
    CONSTRAINT CHK_ADD_AVAILABLE CHECK (ADD_IS_AVAILABLE IN (0, 1))
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 6. orders
-- ---------------------------------------------------------------------
CREATE TABLE orders (
    ORD_ID INT UNSIGNED PRIMARY KEY NOT NULL AUTO_INCREMENT,
    USR_ID INT UNSIGNED NOT NULL,
    ORD_NUMBER CHAR(12) NOT NULL,
    ORD_PICKUP_DATETIME DATETIME NOT NULL,
    ORD_PAYMENT_METHOD ENUM('cash', 'online_payment') NOT NULL,
    ORD_TOTAL_AMOUNT DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    ORD_STATUS ENUM('pending', 'preparing', 'ready', 'completed', 'cancelled') NOT NULL DEFAULT 'pending',
    ORD_NOTES VARCHAR(500) NULL,
    ORD_CREATED_AT DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    ORD_UPDATED_AT DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT UQ_ORDERS_NUMBER UNIQUE (ORD_NUMBER),
    CONSTRAINT CHK_ORD_NUMBER CHECK (ORD_NUMBER COLLATE utf8mb4_bin REGEXP '^98B-[A-Z0-9]{8}$'),
    CONSTRAINT CHK_ORD_TOTAL CHECK (ORD_TOTAL_AMOUNT >= 0),
    CONSTRAINT FK_ORDER_USER FOREIGN KEY (USR_ID)
        REFERENCES users (USR_ID) ON DELETE RESTRICT
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 7. order_items
--    ORI_UNIT_PRICE = size price + 10.00 if hot + selected add-on prices
-- ---------------------------------------------------------------------
CREATE TABLE order_items (
    ORI_ID INT UNSIGNED PRIMARY KEY NOT NULL AUTO_INCREMENT,
    ORD_ID INT UNSIGNED NOT NULL,
    MIS_ID INT UNSIGNED NOT NULL,
    ORI_QUANTITY INT UNSIGNED NOT NULL DEFAULT 1,
    ORI_UNIT_PRICE DECIMAL(8, 2) NOT NULL DEFAULT 0.00,
    ORI_TEMPERATURE ENUM('iced', 'hot') NULL,
    ORI_NOTES VARCHAR(500) NULL,
    CONSTRAINT CHK_ORI_QUANTITY CHECK (ORI_QUANTITY BETWEEN 1 AND 20),
    CONSTRAINT CHK_ORI_UNIT_PRICE CHECK (ORI_UNIT_PRICE >= 0),
    CONSTRAINT FK_ORDER_ITEM_ORDER FOREIGN KEY (ORD_ID)
        REFERENCES orders (ORD_ID) ON DELETE CASCADE,
    CONSTRAINT FK_ORDER_ITEM_MENU_ITEM_SIZE FOREIGN KEY (MIS_ID)
        REFERENCES menu_item_sizes (MIS_ID) ON DELETE RESTRICT
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 8. order_item_add_ons
-- ---------------------------------------------------------------------
CREATE TABLE order_item_addons (
    OIA_ID INT UNSIGNED PRIMARY KEY NOT NULL AUTO_INCREMENT,
    ORI_ID INT UNSIGNED NOT NULL,
    ADD_ID INT UNSIGNED NOT NULL,
    OIA_PRICE_AT_PURCHASE DECIMAL(6, 2) NOT NULL DEFAULT 0.00,
    CONSTRAINT UQ_OIA_ITEM_ADDON UNIQUE (ORI_ID, ADD_ID),
    CONSTRAINT CHK_OIA_PRICE CHECK (OIA_PRICE_AT_PURCHASE >= 0),
    CONSTRAINT FK_OIA_ORDER_ITEM FOREIGN KEY (ORI_ID)
        REFERENCES order_items (ORI_ID) ON DELETE CASCADE,
    CONSTRAINT FK_OIA_ADDON FOREIGN KEY (ADD_ID)
        REFERENCES addons (ADD_ID) ON DELETE RESTRICT
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 9. customer_reviews
-- ---------------------------------------------------------------------
CREATE TABLE customer_reviews (
    REV_ID INT UNSIGNED PRIMARY KEY NOT NULL AUTO_INCREMENT,
    USR_ID INT UNSIGNED NOT NULL,
    REV_RATING TINYINT UNSIGNED NOT NULL,
    REV_COMMENT VARCHAR(1000) NOT NULL,
    REV_CREATED_AT DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT CHK_REVIEW_RATING CHECK (REV_RATING BETWEEN 1 AND 5),
    CONSTRAINT CHK_REVIEW_COMMENT CHECK (CHAR_LENGTH(TRIM(REV_COMMENT)) BETWEEN 10 AND 1000),
    CONSTRAINT FK_REVIEW_USER FOREIGN KEY (USR_ID)
        REFERENCES users (USR_ID) ON DELETE RESTRICT
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 10. posts
-- ---------------------------------------------------------------------
CREATE TABLE posts (
    PST_ID INT UNSIGNED PRIMARY KEY NOT NULL AUTO_INCREMENT,
    USR_ID INT UNSIGNED NOT NULL,
    PST_TITLE VARCHAR(200) NOT NULL,
    PST_SLUG VARCHAR(200) NOT NULL,
    PST_EXCERPT VARCHAR(500) NOT NULL,
    PST_CONTENT TEXT NOT NULL,
    PST_IMAGE_URL VARCHAR(255) NULL,
    PST_SOCIAL_LINK VARCHAR(255) NULL,
    PST_PUBLISHED_AT DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT UQ_POSTS_SLUG UNIQUE (PST_SLUG),
    CONSTRAINT CHK_PST_TITLE CHECK (CHAR_LENGTH(TRIM(PST_TITLE)) >= 1),
    CONSTRAINT CHK_PST_EXCERPT CHECK (CHAR_LENGTH(TRIM(PST_EXCERPT)) >= 1),
    CONSTRAINT CHK_PST_CONTENT CHECK (CHAR_LENGTH(TRIM(PST_CONTENT)) >= 1),
    CONSTRAINT CHK_PST_SLUG CHECK (PST_SLUG COLLATE utf8mb4_bin REGEXP '^[a-z0-9-]+$'),
    CONSTRAINT CHK_PST_IMAGE_URL CHECK (PST_IMAGE_URL IS NULL OR PST_IMAGE_URL REGEXP '^[^ ]+[.](jpe?g|png|webp)$'),
    CONSTRAINT CHK_PST_SOCIAL_LINK CHECK (PST_SOCIAL_LINK IS NULL OR PST_SOCIAL_LINK COLLATE utf8mb4_bin REGEXP '^https?://[^ ]+$'),
    CONSTRAINT FK_POST_USER FOREIGN KEY (USR_ID)
        REFERENCES users (USR_ID) ON DELETE RESTRICT
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 11. gallery_images
-- ---------------------------------------------------------------------
CREATE TABLE gallery_images (
    GAL_ID INT UNSIGNED PRIMARY KEY NOT NULL AUTO_INCREMENT,
    GAL_IMAGE_URL VARCHAR(255) NOT NULL,
    GAL_CAPTION VARCHAR(250) NULL,
    CONSTRAINT UQ_GALLERY_IMAGE_URL UNIQUE (GAL_IMAGE_URL),
    CONSTRAINT CHK_GAL_IMAGE_URL CHECK (GAL_IMAGE_URL REGEXP '^[^ ]+[.](jpe?g|png|webp)$')
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 12. contact_messages
-- ---------------------------------------------------------------------
CREATE TABLE contact_messages (
    MSG_ID INT UNSIGNED PRIMARY KEY NOT NULL AUTO_INCREMENT,
    MSG_NAME VARCHAR(100) NOT NULL,
    MSG_EMAIL VARCHAR(190) NOT NULL,
    MSG_PHONE_NUMBER VARCHAR(40) NULL,
    MSG_SUBJECT VARCHAR(150) NOT NULL,
    MSG_BODY TEXT NOT NULL,
    MSG_IS_READ BOOLEAN NOT NULL DEFAULT FALSE,
    CONSTRAINT CHK_MSG_NAME CHECK (CHAR_LENGTH(TRIM(MSG_NAME)) BETWEEN 2 AND 100),
    CONSTRAINT CHK_MSG_SUBJECT CHECK (CHAR_LENGTH(TRIM(MSG_SUBJECT)) BETWEEN 2 AND 150),
    CONSTRAINT CHK_MSG_BODY CHECK (CHAR_LENGTH(TRIM(MSG_BODY)) BETWEEN 10 AND 5000),
    CONSTRAINT CHK_MSG_EMAIL CHECK (MSG_EMAIL COLLATE utf8mb4_bin REGEXP '^[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+([.][A-Za-z0-9-]+)*[.][A-Za-z]{2,}$'),
    CONSTRAINT CHK_MSG_IS_READ CHECK (MSG_IS_READ IN (0, 1))
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 13. newsletter_subscribers
-- ---------------------------------------------------------------------
CREATE TABLE newsletter_subscribers (
    SUB_ID INT UNSIGNED PRIMARY KEY NOT NULL AUTO_INCREMENT,
    SUB_EMAIL VARCHAR(190) NOT NULL,
    CONSTRAINT UQ_SUBSCRIBERS_EMAIL UNIQUE (SUB_EMAIL),
    CONSTRAINT CHK_SUB_EMAIL CHECK (SUB_EMAIL COLLATE utf8mb4_bin REGEXP '^[a-z0-9._%+-]+@[a-z0-9-]+([.][a-z0-9-]+)*[.][a-z]{2,}$')
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 14. site_contents  (only the five keys below are allowed)
-- ---------------------------------------------------------------------
CREATE TABLE site_contents (
    CNT_KEY VARCHAR(30) PRIMARY KEY NOT NULL,
    CNT_VALUE TEXT NOT NULL,
    CONSTRAINT CHK_CNT_KEY CHECK (CNT_KEY IN ('about', 'mission', 'vision', 'audience', 'hours')),
    CONSTRAINT CHK_CNT_VALUE CHECK (CHAR_LENGTH(TRIM(CNT_VALUE)) >= 1)
) ENGINE=InnoDB;

-- ============================================================================
-- PART 2: SEED DATA (DML)
-- date that would fail the "15 minutes ahead" rule once that date has passed.
-- All seed rows were checked against every rule in PART 1 and PART 3.
-- ============================================================================
-- SAMPLE DATA
-- Demo logins
--   admin@example.com     / password   (admin)
--   customer@example.com  / password   (customer)
-- =====================================================================

INSERT INTO categories (CAT_ID, CAT_NAME, CAT_SLUG, CAT_SORT_ORDER) VALUES
(1, 'Espresso Based', 'espresso-based', 1),
(2, 'Matcha Series', 'matcha-series', 2),
(3, 'Non-Coffee', 'non-coffee', 3),
(4, 'Frappuccino / Blended', 'frappuccino', 4),
(5, 'Lemonade', 'lemonade', 5),
(6, 'Café Bites', 'cafe-bites', 6);

INSERT INTO users (USR_ID, USR_NAME, USR_EMAIL, USR_PASSWORD_HASH, USR_ROLE, USR_PHONE_NUMBER) VALUES
(1, 'Demo Admin', 'admin@example.com', '$2b$10$3/PY73GJtCk8aEt2JbfDo.WQNZ1GQyQfg4KkLfUbukRqi7EA922o.', 'admin', NULL),
(2, 'Demo Customer', 'customer@example.com', '$2b$10$3/PY73GJtCk8aEt2JbfDo.WQNZ1GQyQfg4KkLfUbukRqi7EA922o.', 'customer', '09171234567');

INSERT INTO addons (ADD_ID, ADD_NAME, ADD_PRICE, ADD_IS_AVAILABLE) VALUES
(1, 'Espresso Shot', 25.00, TRUE),
(2, 'Syrup', 15.00, TRUE),
(3, 'Sub-oat', 50.00, TRUE),
(4, 'Whipped Cream', 25.00, TRUE),
(5, 'Heavy Cream', 20.00, TRUE);


-- 42 menu items (Café Bites category is ready)
INSERT INTO menu_items (MIT_ID, CAT_ID, MIT_NAME, MIT_DESCRIPTION, MIT_SUPPORTS_HOT, MIT_IS_AVAILABLE, MIT_IS_FEATURED, MIT_IMAGE_URL) VALUES
(1,1,'Americano','A straightforward espresso-based coffee with a clean finish.',1,TRUE,0,'/images/menu/americano.png'),
(2,1,'Aèrocano','An aerated take on an espresso-based coffee.',1,TRUE,0,'/images/menu/aerocano.png'),
(3,1,'Café Latte','A smooth café latte for an easy coffee break.',1,TRUE,0,'/images/menu/caramel.png'),
(4,1,'Caramel Macchiato','A smooth macchiato with caramel flavor.',1,TRUE,0,'/images/menu/caramel-macchiato.png'),
(5,1,'Café Mocha','A café mocha balancing coffee and chocolate notes.',1,TRUE,0,'/images/menu/cafe-mocha.png'),
(6,1,'White Mocha','A smooth coffee drink with white mocha flavor.',1,TRUE,0,'/images/menu/white-mocha.png'),
(7,1,'Spanish Oat Latte','A Spanish-style latte with oat.',1,TRUE,1,NULL),
(8,1,'Cinnamon Latte','A smooth latte with cinnamon flavor.',1,TRUE,0,'/images/menu/cinnamon-latte.png'),
(9,1,'Salted Caramel','An espresso-based drink with salted caramel flavor.',1,TRUE,0,'/images/menu/salted-caramel.png'),
(10,1,'Brown Sugar Iced Shaken Espresso','An iced shaken espresso with brown sugar flavor.',1,TRUE,0,NULL),
(11,1,'Vanilla Iced Shaken Espresso','An iced shaken espresso with vanilla flavor.',1,TRUE,0,NULL),
(12,1,'Biscoff Latte','A smooth latte with Biscoff flavor.',1,TRUE,0,NULL),
(13,1,'Dirty Matcha','A matcha and espresso combination.',1,TRUE,0,NULL),
(14,1,'Chocnut Latte','A smooth latte with Chocnut flavor.',1,TRUE,0,NULL),
(15,1,'Coffee Jelly Latte','A latte with coffee jelly.',1,TRUE,0,NULL),
(16,2,'Matcha Latte','A smooth latte centered on matcha flavor.',0,TRUE,0,'/images/menu/matcha-latte.png'),
(17,2,'Seasalt Matcha','A matcha drink with a sea-salt note.',0,TRUE,1,NULL),
(18,2,'Strawberry Matcha','A matcha drink with strawberry flavor.',0,TRUE,0,NULL),
(19,2,'Ube Matcha','A matcha drink with ube flavor.',0,TRUE,0,NULL),
(20,3,'Strawberry Milk','A creamy milk drink with strawberry flavor.',0,TRUE,0,NULL),
(21,3,'Blueberry Milk','A creamy milk drink with blueberry flavor.',0,TRUE,0,NULL),
(22,3,'Ube Milk','A creamy milk drink with ube flavor.',0,TRUE,0,NULL),
(23,3,'Hot Chocolate','A warm chocolate drink.',0,TRUE,0,'/images/menu/hot-chocolate.png'),
(24,3,'Hot White Chocolate','A warm white chocolate drink.',0,TRUE,0,'/images/menu/hot-white-chocolate.png'),
(25,3,'Oreo Luxe','A rich non-coffee drink with Oreo flavor.',0,TRUE,0,NULL),
(26,3,'Milo Supreme','A rich non-coffee drink with Milo flavor.',0,TRUE,0,NULL),
(27,3,'Chocnut Supreme','A rich non-coffee drink with Chocnut flavor.',0,TRUE,0,NULL),
(28,4,'Mocha Frappe','A cold blended frappe with mocha flavor.',0,TRUE,0,NULL),
(29,4,'Vanilla Frappe','A cold blended frappe with vanilla flavor.',0,TRUE,0,'/images/menu/vanilla-frappe.png'),
(30,4,'Caramel Frappe','A cold blended frappe with caramel flavor.',0,TRUE,0,'/images/menu/caramel-frappe.png'),
(31,4,'Oreo Frappe','A cold blended frappe with Oreo flavor.',0,TRUE,1,'/images/menu/oreo-frappe.png'),
(32,4,'Chocolate Chip Cream','A cold blended cream drink with chocolate chips.',0,TRUE,0,'/images/menu/chocolate-chip-cream.png'),
(33,4,'Java Chip Frappe','A cold blended frappe with java chip flavor.',0,TRUE,0,NULL),
(34,4,'Strawberry Frappe','A cold blended frappe with strawberry flavor.',0,TRUE,0,'/images/menu/strawberry-frappe.png'),
(35,4,'Matcha Frappe','A cold blended frappe with matcha flavor.',0,TRUE,0,NULL),
(36,4,'Biscoff Frappe','A cold blended frappe with Biscoff flavor.',0,TRUE,0,NULL),
(37,4,'Ube Frappe','A cold blended frappe with ube flavor.',0,TRUE,0,NULL),
(38,5,'Original','A bright, refreshing original lemonade.',0,TRUE,0,'/images/menu/original-lemonade.jpg'),
(39,5,'Lychee','A refreshing lemonade with lychee flavor.',0,TRUE,0,NULL),
(40,5,'Strawberry','A refreshing lemonade with strawberry flavor.',0,TRUE,0,'/images/menu/strawberry-lemonade.jpg'),
(41,5,'Blueberry','A refreshing lemonade with blueberry flavor.',0,TRUE,0,'/images/menu/blueberry-lemonade.jpg'),
(42,5,'Passionfruit','A refreshing lemonade with passionfruit flavor.',0,TRUE,0,NULL);

-- Sizes: Tall and Grande for espresso drinks, one Regular row for everything else
INSERT INTO menu_item_sizes (MIS_ID, MIT_ID, MIS_SIZE, MIS_PRICE) VALUES
(1,1,'tall',89.00),
(2,1,'grande',99.00),
(3,2,'tall',99.00),
(4,2,'grande',109.00),
(5,3,'tall',99.00),
(6,3,'grande',109.00),
(7,4,'tall',99.00),
(8,4,'grande',115.00),
(9,5,'tall',99.00),
(10,5,'grande',115.00),
(11,6,'tall',99.00),
(12,6,'grande',115.00),
(13,7,'tall',110.00),
(14,7,'grande',125.00),
(15,8,'tall',110.00),
(16,8,'grande',125.00),
(17,9,'tall',110.00),
(18,9,'grande',125.00),
(19,10,'tall',110.00),
(20,10,'grande',125.00),
(21,11,'tall',110.00),
(22,11,'grande',125.00),
(23,12,'tall',115.00),
(24,12,'grande',135.00),
(25,13,'tall',115.00),
(26,13,'grande',135.00),
(27,14,'tall',115.00),
(28,14,'grande',135.00),
(29,15,'tall',115.00),
(30,15,'grande',135.00),
(31,16,'regular',125.00),
(32,17,'regular',125.00),
(33,18,'regular',140.00),
(34,19,'regular',140.00),
(35,20,'regular',100.00),
(36,21,'regular',100.00),
(37,22,'regular',110.00),
(38,23,'regular',110.00),
(39,24,'regular',110.00),
(40,25,'regular',110.00),
(41,26,'regular',110.00),
(42,27,'regular',120.00),
(43,28,'regular',140.00),
(44,29,'regular',140.00),
(45,30,'regular',140.00),
(46,31,'regular',140.00),
(47,32,'regular',170.00),
(48,33,'regular',170.00),
(49,34,'regular',170.00),
(50,35,'regular',170.00),
(51,36,'regular',170.00),
(52,37,'regular',170.00),
(53,38,'regular',89.00),
(54,39,'regular',89.00),
(55,40,'regular',89.00),
(56,41,'regular',89.00),
(57,42,'regular',89.00);

INSERT INTO site_contents (CNT_KEY, CNT_VALUE) VALUES
('about', 'The 98 Brew is a small coffee shop at 35 San Bernardo, Pasig, at the center of a basketball court near schools. It was founded by an owner born in 1998 who discovered her passion for coffee as a barista at Starbucks.'),
('mission', 'To foster closeness and connection among people by serving as a gathering place during both happy moments and times of misunderstanding or conflict, to build meaningful relationships.'),
('vision', 'To be San Bernardo''s warm, cozy gathering place, a lounge where students, office workers, and families can study, socialize, or unwind, and where the community grows closer together.'),
('audience', 'Students, office workers, and parents from the surrounding community.'),
('hours', 'Monday to Friday: 4:00 PM to 12:00 midnight. Saturday and Sunday: 4:00 PM to 1:00 AM.');

INSERT INTO posts (PST_ID, USR_ID, PST_TITLE, PST_SLUG, PST_EXCERPT, PST_CONTENT, PST_SOCIAL_LINK) VALUES
(1, 1, 'Welcome to The 98 Brew online', 'welcome', 'Explore the menu and plan an easy pickup from San Bernardo.', 'Sample post: This website makes it easier to browse drinks, customize an order, and plan a pickup.', 'https://www.facebook.com/the98brew'),
(2, 1, 'Find your next specialty drink', 'specialty-drinks', 'From Aèrocano and Dirty Matcha to Ube and Chocnut, there is plenty to try.', 'Sample post: Browse the current menu for specialty coffee, matcha, non-coffee drinks, frappes, and lemonade.', NULL),
(3, 1, 'How pickup ordering works', 'pickup-guide', 'Choose a drink, customize it, pick a time, and pay at the store.', 'Sample post: Add drinks to the cart, sign in, choose a pickup time at least 15 minutes ahead within opening hours, and pay in cash or by scanning the QR code at the store when you pick up.', NULL);

INSERT INTO customer_reviews (REV_ID, USR_ID, REV_RATING, REV_COMMENT) VALUES
(1, 2, 5, 'Cozy place with great drinks. The Spanish Oat Latte is my favorite!'),
(2, 2, 4, 'Easy to order online and pick up. Will order again.');

-- Sample order (test case TC-22):
-- 2 x Grande Spanish Oat Latte (Iced) with Espresso Shot + Syrup
-- unit price = 125.00 + 25.00 + 15.00 = 165.00 ; line total = 330.00
INSERT INTO orders (ORD_ID, USR_ID, ORD_NUMBER, ORD_PICKUP_DATETIME, ORD_PAYMENT_METHOD, ORD_TOTAL_AMOUNT, ORD_STATUS, ORD_NOTES) VALUES
(1, 2, '98B-DEMO0001', '2026-12-05 18:00:00', 'cash', 330.00, 'pending', 'Sample order for testing');

INSERT INTO order_items (ORI_ID, ORD_ID, MIS_ID, ORI_QUANTITY, ORI_UNIT_PRICE, ORI_TEMPERATURE, ORI_NOTES) VALUES
(1, 1, 14, 2, 165.00, 'iced', NULL);

INSERT INTO order_item_addons (OIA_ID, ORI_ID, ADD_ID, OIA_PRICE_AT_PURCHASE) VALUES
(1, 1, 1, 25.00),
(2, 1, 2, 15.00);



INSERT INTO contact_messages (MSG_ID, MSG_NAME, MSG_EMAIL, MSG_PHONE_NUMBER, MSG_SUBJECT, MSG_BODY) VALUES
(1, 'Sample Visitor', 'visitor@example.com', NULL, 'Opening hours', 'Hi! Are you open on Sundays after 12 midnight? Thank you.');

INSERT INTO newsletter_subscribers (SUB_ID, SUB_EMAIL) VALUES
(1, 'subscriber@example.com');

-- ============================================================================
-- PART 3: STORED PROCEDURES & TRIGGERS
-- ============================================================================
DROP PROCEDURE IF EXISTS SP_CHK_USER_ROLE;
DROP PROCEDURE IF EXISTS SP_CHK_MENU_ITEM;
DROP PROCEDURE IF EXISTS SP_CHK_SIZE;
DROP PROCEDURE IF EXISTS SP_CHK_PICKUP_TIME;
DROP PROCEDURE IF EXISTS SP_CHK_ORDER_ITEM;

DROP PROCEDURE IF EXISTS SP_UPDATE_USER;
DROP PROCEDURE IF EXISTS SP_DELETE_USER;
DROP PROCEDURE IF EXISTS SP_UPDATE_CATEGORY;
DROP PROCEDURE IF EXISTS SP_DELETE_CATEGORY;
DROP PROCEDURE IF EXISTS SP_UPDATE_MENU_ITEM;
DROP PROCEDURE IF EXISTS SP_DELETE_MENU_ITEM;
DROP PROCEDURE IF EXISTS SP_UPDATE_MENU_ITEM_SIZE;
DROP PROCEDURE IF EXISTS SP_DELETE_MENU_ITEM_SIZE;
DROP PROCEDURE IF EXISTS SP_UPDATE_ADDON;
DROP PROCEDURE IF EXISTS SP_DELETE_ADDON;
DROP PROCEDURE IF EXISTS SP_UPDATE_ORDER;
DROP PROCEDURE IF EXISTS SP_DELETE_ORDER;
DROP PROCEDURE IF EXISTS SP_UPDATE_ORDER_ITEM;
DROP PROCEDURE IF EXISTS SP_DELETE_ORDER_ITEM;
DROP PROCEDURE IF EXISTS SP_UPDATE_ORDER_ITEM_ADDON;
DROP PROCEDURE IF EXISTS SP_DELETE_ORDER_ITEM_ADDON;
DROP PROCEDURE IF EXISTS SP_UPDATE_REVIEW;
DROP PROCEDURE IF EXISTS SP_DELETE_REVIEW;
DROP PROCEDURE IF EXISTS SP_UPDATE_POST;
DROP PROCEDURE IF EXISTS SP_DELETE_POST;
DROP PROCEDURE IF EXISTS SP_UPDATE_GALLERY_IMAGE;
DROP PROCEDURE IF EXISTS SP_DELETE_GALLERY_IMAGE;
DROP PROCEDURE IF EXISTS SP_UPDATE_CONTACT_MESSAGE;
DROP PROCEDURE IF EXISTS SP_DELETE_CONTACT_MESSAGE;
DROP PROCEDURE IF EXISTS SP_UPDATE_SUBSCRIBER;
DROP PROCEDURE IF EXISTS SP_DELETE_SUBSCRIBER;
DROP PROCEDURE IF EXISTS SP_UPDATE_SITE_CONTENT;
DROP PROCEDURE IF EXISTS SP_DELETE_SITE_CONTENT;
DROP PROCEDURE IF EXISTS SP_UPDATE_ORDER_STATUS;

DELIMITER $$

-- ---------------------------------------------------------------------------
-- 3A. HELPER PROCEDURES USED BY THE TRIGGERS (business-rule integrity)
-- ---------------------------------------------------------------------------

-- Role rule: only customers order / review (VR-AC5, VR-AC...); only admins author posts.
CREATE PROCEDURE SP_CHK_USER_ROLE(
    IN p_usr_id INT UNSIGNED,
    IN p_role VARCHAR(10),
    IN p_msg VARCHAR(128)
)
BEGIN
    DECLARE v_role VARCHAR(10);
    SET v_role = (SELECT USR_ROLE FROM users WHERE USR_ID = p_usr_id);
    IF v_role IS NOT NULL AND v_role <> p_role THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = p_msg;
    END IF;
END$$

-- Hot option is only for Espresso Based items
CREATE PROCEDURE SP_CHK_MENU_ITEM(
    IN p_cat_id INT UNSIGNED,
    IN p_supports_hot TINYINT
)
BEGIN
    DECLARE v_cat VARCHAR(50);
    SET v_cat = (SELECT CAT_NAME FROM categories WHERE CAT_ID = p_cat_id);
    IF p_supports_hot = 1 AND v_cat IS NOT NULL AND v_cat <> 'Espresso Based' THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Rule Violation: Hot option is only allowed for Espresso Based items.';
    END IF;
END$$

-- Size and price-range rules
CREATE PROCEDURE SP_CHK_SIZE(
    IN p_mit_id INT UNSIGNED,
    IN p_size VARCHAR(10),
    IN p_price DECIMAL(8,2)
)
BEGIN
    DECLARE v_cat VARCHAR(50);
    SET v_cat = (SELECT c.CAT_NAME FROM menu_items m
                   JOIN categories c ON c.CAT_ID = m.CAT_ID
                  WHERE m.MIT_ID = p_mit_id);

    IF v_cat = 'Espresso Based' THEN
        IF p_size NOT IN ('tall', 'grande') THEN
            SIGNAL SQLSTATE '45000'
                SET MESSAGE_TEXT = 'Rule Violation: Espresso Based drinks are sold in Tall or Grande only.';
        END IF;
        IF p_size = 'tall' AND p_price NOT BETWEEN 89 AND 115 THEN
            SIGNAL SQLSTATE '45000'
                SET MESSAGE_TEXT = 'Rule Violation: Espresso Based Tall price must be 89.00 to 115.00.';
        END IF;
        IF p_size = 'grande' AND p_price NOT BETWEEN 99 AND 135 THEN
            SIGNAL SQLSTATE '45000'
                SET MESSAGE_TEXT = 'Rule Violation: Espresso Based Grande price must be 99.00 to 135.00.';
        END IF;
    ELSEIF v_cat IS NOT NULL THEN
        IF p_size <> 'regular' THEN
            SIGNAL SQLSTATE '45000'
                SET MESSAGE_TEXT = 'Rule Violation: Items without sizes are sold at a single Regular price.';
        END IF;
        IF v_cat = 'Matcha Series' AND p_price NOT BETWEEN 125 AND 140 THEN
            SIGNAL SQLSTATE '45000'
                SET MESSAGE_TEXT = 'Rule Violation: Matcha Series price must be 125.00 to 140.00.';
        END IF;
        IF v_cat = 'Non-Coffee' AND p_price NOT BETWEEN 100 AND 120 THEN
            SIGNAL SQLSTATE '45000'
                SET MESSAGE_TEXT = 'Rule Violation: Non-Coffee price must be 100.00 to 120.00.';
        END IF;
        IF v_cat = 'Frappuccino / Blended' AND p_price NOT BETWEEN 140 AND 170 THEN
            SIGNAL SQLSTATE '45000'
                SET MESSAGE_TEXT = 'Rule Violation: Frappuccino / Blended price must be 140.00 to 170.00.';
        END IF;
        IF v_cat = 'Lemonade' AND p_price <> 89 THEN
            SIGNAL SQLSTATE '45000'
                SET MESSAGE_TEXT = 'Rule Violation: Lemonade price must be exactly 89.00.';
        END IF;
    END IF;
END$$

-- Pickup rules VR-P1 to VR-P6, evaluated in Philippine time (UTC+8) regardless of server time zone.
CREATE PROCEDURE SP_CHK_PICKUP_TIME(IN p_pickup DATETIME)
BEGIN
    DECLARE v_now DATETIME;
    DECLARE v_min DATETIME;
    DECLARE v_time TIME;

    SET v_now = CONVERT_TZ(UTC_TIMESTAMP(), '+00:00', '+08:00');
    SET v_min = DATE_ADD(DATE_FORMAT(v_now, '%Y-%m-%d %H:%i:00'), INTERVAL 15 MINUTE);
    SET v_time = TIME(p_pickup);

    -- VR-P1: at least 15 minutes from now (minute precision, exactly 15 is allowed)
    IF p_pickup < v_min THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Rule Violation: Pickup time must be at least 15 minutes from now.';
    END IF;

    -- 4:00 PM-12:00 AM Mon-Fri; 4:00 PM-1:00 AM Sat-Sun.
    -- After-midnight times belong to the evening before (DAYOFWEEK: 1 = Sun, 7 = Sat).
    IF NOT (v_time >= '16:00:00'
            OR v_time = '00:00:00'
            OR (v_time <= '01:00:00' AND DAYOFWEEK(DATE_SUB(DATE(p_pickup), INTERVAL 1 DAY)) IN (1, 7))) THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Rule Violation: Pickup time must be within our operating hours.';
    END IF;

    -- No more than 7 calendar days ahead
    IF DATE(p_pickup) > DATE_ADD(DATE(v_now), INTERVAL 7 DAY) THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Rule Violation: Pickup date cannot exceed 7 days in advance.';
    END IF;
END$$

-- Order item rules: availability, temperature, price floor.
CREATE PROCEDURE SP_CHK_ORDER_ITEM(
    IN p_size_id INT UNSIGNED,
    IN p_temperature VARCHAR(10),
    IN p_unit_price DECIMAL(8,2),
    IN p_check_price TINYINT,
    IN p_check_available TINYINT
)
BEGIN
    DECLARE v_found INT;
    DECLARE v_cat VARCHAR(50);
    DECLARE v_available TINYINT;
    DECLARE v_hot TINYINT;
    DECLARE v_size_price DECIMAL(8,2);

    SET v_found = (SELECT COUNT(*) FROM menu_item_sizes WHERE MIS_ID = p_size_id);
    IF v_found = 1 THEN
        SELECT m.MIT_IS_AVAILABLE, m.MIT_SUPPORTS_HOT, c.CAT_NAME, s.MIS_PRICE
          INTO v_available, v_hot, v_cat, v_size_price
          FROM menu_item_sizes s
          JOIN menu_items m ON m.MIT_ID = s.MIT_ID
          JOIN categories c ON c.CAT_ID = m.CAT_ID
         WHERE s.MIS_ID = p_size_id;

        IF p_check_available = 1 AND v_available = 0 THEN
            SIGNAL SQLSTATE '45000'
                SET MESSAGE_TEXT = 'Rule Violation: This menu item is Unavailable and cannot be ordered.';
        END IF;
        IF v_cat = 'Café Bites' AND p_temperature IS NOT NULL THEN
            SIGNAL SQLSTATE '45000'
                SET MESSAGE_TEXT = 'Rule Violation: Food items must not have a temperature.';
        END IF;
        IF v_cat <> 'Café Bites' AND p_temperature IS NULL THEN
            SIGNAL SQLSTATE '45000'
                SET MESSAGE_TEXT = 'Rule Violation: A temperature (iced or hot) is required for drinks.';
        END IF;
        IF p_temperature = 'hot' AND v_hot = 0 THEN
            SIGNAL SQLSTATE '45000'
                SET MESSAGE_TEXT = 'Rule Violation: Hot is only available for Espresso Based drinks.';
        END IF;
        IF p_check_price = 1
           AND p_unit_price < v_size_price + IF(p_temperature = 'hot', 10, 0) THEN
            SIGNAL SQLSTATE '45000'
                SET MESSAGE_TEXT = 'Rule Violation: Unit price is below size price plus the hot surcharge.';
        END IF;
    END IF;
END$$

-- ---------------------------------------------------------------------------
-- 3B. TRIGGERS
-- ---------------------------------------------------------------------------

CREATE TRIGGER TRG_BEFORE_MENU_ITEM_INSERT
BEFORE INSERT ON menu_items
FOR EACH ROW
BEGIN
    CALL SP_CHK_MENU_ITEM(NEW.CAT_ID, NEW.MIT_SUPPORTS_HOT);
END$$

CREATE TRIGGER TRG_BEFORE_MENU_ITEM_UPDATE
BEFORE UPDATE ON menu_items
FOR EACH ROW
BEGIN
    CALL SP_CHK_MENU_ITEM(NEW.CAT_ID, NEW.MIT_SUPPORTS_HOT);
END$$

CREATE TRIGGER TRG_BEFORE_MENU_ITEM_SIZE_INSERT
BEFORE INSERT ON menu_item_sizes
FOR EACH ROW
BEGIN
    CALL SP_CHK_SIZE(NEW.MIT_ID, NEW.MIS_SIZE, NEW.MIS_PRICE);
END$$

CREATE TRIGGER TRG_BEFORE_MENU_ITEM_SIZE_UPDATE
BEFORE UPDATE ON menu_item_sizes
FOR EACH ROW
BEGIN
    CALL SP_CHK_SIZE(NEW.MIT_ID, NEW.MIS_SIZE, NEW.MIS_PRICE);
END$$

CREATE TRIGGER TRG_BEFORE_ORDER_INSERT
BEFORE INSERT ON orders
FOR EACH ROW
BEGIN
    CALL SP_CHK_USER_ROLE(NEW.USR_ID, 'customer', 'Rule Violation: Only customer accounts can place orders.');
    IF NEW.ORD_STATUS <> 'pending' THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Rule Violation: A new order must start as Pending.';
    END IF;
    CALL SP_CHK_PICKUP_TIME(NEW.ORD_PICKUP_DATETIME);
END$$

CREATE TRIGGER TRG_BEFORE_ORDER_UPDATE
BEFORE UPDATE ON orders
FOR EACH ROW
BEGIN
    -- Pickup rules are re-checked only when the pickup time is changed (customer edit),
    -- so an Admin status change never fails because of an old pickup time.
    IF NOT (NEW.ORD_PICKUP_DATETIME <=> OLD.ORD_PICKUP_DATETIME) THEN
        CALL SP_CHK_PICKUP_TIME(NEW.ORD_PICKUP_DATETIME);
    END IF;
END$$

CREATE TRIGGER TRG_BEFORE_ORDER_ITEM_INSERT
BEFORE INSERT ON order_items
FOR EACH ROW
BEGIN
    CALL SP_CHK_ORDER_ITEM(NEW.MIS_ID, NEW.ORI_TEMPERATURE, NEW.ORI_UNIT_PRICE, 1, 1);
END$$

CREATE TRIGGER TRG_BEFORE_ORDER_ITEM_UPDATE
BEFORE UPDATE ON order_items
FOR EACH ROW
BEGIN
    IF NOT (NEW.MIS_ID <=> OLD.MIS_ID) OR NOT (NEW.ORI_TEMPERATURE <=> OLD.ORI_TEMPERATURE) THEN
        CALL SP_CHK_ORDER_ITEM(NEW.MIS_ID, NEW.ORI_TEMPERATURE, NEW.ORI_UNIT_PRICE, 0,
                               NOT (NEW.MIS_ID <=> OLD.MIS_ID));
    END IF;
END$$

-- Add-on must be available, and its price is copied from the catalog at purchase time
-- (Historical Price Preservation): any price typed in is ignored.
CREATE TRIGGER TRG_BEFORE_ORDER_ITEM_ADDON_INSERT
BEFORE INSERT ON order_item_addons
FOR EACH ROW
BEGIN
    DECLARE v_available TINYINT;
    DECLARE v_price DECIMAL(6,2);
    SET v_available = (SELECT ADD_IS_AVAILABLE FROM addons WHERE ADD_ID = NEW.ADD_ID);
    SET v_price     = (SELECT ADD_PRICE FROM addons WHERE ADD_ID = NEW.ADD_ID);
    IF v_available = 0 THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Rule Violation: This add-on is Unavailable and cannot be ordered.';
    END IF;
    IF v_price IS NOT NULL THEN
        SET NEW.OIA_PRICE_AT_PURCHASE = v_price;
    END IF;
END$$

CREATE TRIGGER TRG_BEFORE_REVIEW_INSERT
BEFORE INSERT ON customer_reviews
FOR EACH ROW
BEGIN
    CALL SP_CHK_USER_ROLE(NEW.USR_ID, 'customer', 'Rule Violation: Only customer accounts can submit reviews.');
    IF EXISTS (SELECT 1 FROM customer_reviews
                WHERE USR_ID = NEW.USR_ID AND REV_COMMENT = NEW.REV_COMMENT) THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Rule Violation: Duplicate review - the same comment was already posted.';
    END IF;
END$$

CREATE TRIGGER TRG_BEFORE_POST_INSERT
BEFORE INSERT ON posts
FOR EACH ROW
BEGIN
    CALL SP_CHK_USER_ROLE(NEW.USR_ID, 'admin', 'Rule Violation: Only an Admin account can author posts.');
END$$

CREATE TRIGGER TRG_BEFORE_POST_UPDATE
BEFORE UPDATE ON posts
FOR EACH ROW
BEGIN
    CALL SP_CHK_USER_ROLE(NEW.USR_ID, 'admin', 'Rule Violation: Only an Admin account can author posts.');
END$$

CREATE TRIGGER TRG_BEFORE_CONTACT_MESSAGE_INSERT
BEFORE INSERT ON contact_messages
FOR EACH ROW
BEGIN
    IF EXISTS (SELECT 1 FROM contact_messages
                WHERE MSG_EMAIL = NEW.MSG_EMAIL
                  AND MSG_SUBJECT = NEW.MSG_SUBJECT
                  AND MSG_BODY = NEW.MSG_BODY) THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Rule Violation: Duplicate message - this message was already sent.';
    END IF;
END$$

-- ---------------------------------------------------------------------------
-- 3C. REQUIREMENT (f): SP_UPDATE_* / SP_DELETE_* WARN WHEN THE RECORD DOES NOT EXIST
-- ---------------------------------------------------------------------------
CREATE PROCEDURE SP_UPDATE_USER(
    IN p_usr_id INT UNSIGNED,
    IN p_usr_name VARCHAR(100),
    IN p_usr_email VARCHAR(190),
    IN p_usr_password_hash VARCHAR(255),
    IN p_usr_role ENUM('customer', 'admin'),
    IN p_usr_phone_number VARCHAR(40)
)
BEGIN
    IF NOT EXISTS (SELECT 1 FROM users WHERE USR_ID = p_usr_id) THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Warning: Cannot update - User record does not exist.';
    END IF;

    UPDATE users
       SET USR_NAME = p_usr_name,
           USR_EMAIL = p_usr_email,
           USR_PASSWORD_HASH = p_usr_password_hash,
           USR_ROLE = p_usr_role,
           USR_PHONE_NUMBER = p_usr_phone_number
     WHERE USR_ID = p_usr_id;
END$$

CREATE PROCEDURE SP_DELETE_USER(IN p_usr_id INT UNSIGNED)
BEGIN
    IF NOT EXISTS (SELECT 1 FROM users WHERE USR_ID = p_usr_id) THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Warning: Cannot delete - User record does not exist.';
    END IF;

    DELETE FROM users WHERE USR_ID = p_usr_id;
END$$

CREATE PROCEDURE SP_UPDATE_CATEGORY(
    IN p_cat_id INT UNSIGNED,
    IN p_cat_name VARCHAR(50),
    IN p_cat_slug VARCHAR(60),
    IN p_cat_sort_order INT
)
BEGIN
    IF NOT EXISTS (SELECT 1 FROM categories WHERE CAT_ID = p_cat_id) THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Warning: Cannot update - Category record does not exist.';
    END IF;

    UPDATE categories
       SET CAT_NAME = p_cat_name,
           CAT_SLUG = p_cat_slug,
           CAT_SORT_ORDER = p_cat_sort_order
     WHERE CAT_ID = p_cat_id;
END$$

CREATE PROCEDURE SP_DELETE_CATEGORY(IN p_cat_id INT UNSIGNED)
BEGIN
    IF NOT EXISTS (SELECT 1 FROM categories WHERE CAT_ID = p_cat_id) THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Warning: Cannot delete - Category record does not exist.';
    END IF;

    DELETE FROM categories WHERE CAT_ID = p_cat_id;
END$$

CREATE PROCEDURE SP_UPDATE_MENU_ITEM(
    IN p_mit_id INT UNSIGNED,
    IN p_cat_id INT UNSIGNED,
    IN p_mit_name VARCHAR(100),
    IN p_mit_description VARCHAR(500),
    IN p_mit_supports_hot BOOLEAN,
    IN p_mit_is_available BOOLEAN,
    IN p_mit_is_featured BOOLEAN,
    IN p_mit_image_url VARCHAR(255)
)
BEGIN
    IF NOT EXISTS (SELECT 1 FROM menu_items WHERE MIT_ID = p_mit_id) THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Warning: Cannot update - Menu Item record does not exist.';
    END IF;

    UPDATE menu_items
       SET CAT_ID = p_cat_id,
           MIT_NAME = p_mit_name,
           MIT_DESCRIPTION = p_mit_description,
           MIT_SUPPORTS_HOT = p_mit_supports_hot,
           MIT_IS_AVAILABLE = p_mit_is_available,
           MIT_IS_FEATURED = p_mit_is_featured,
           MIT_IMAGE_URL = p_mit_image_url
     WHERE MIT_ID = p_mit_id;
END$$

CREATE PROCEDURE SP_DELETE_MENU_ITEM(IN p_mit_id INT UNSIGNED)
BEGIN
    IF NOT EXISTS (SELECT 1 FROM menu_items WHERE MIT_ID = p_mit_id) THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Warning: Cannot delete - Menu Item record does not exist.';
    END IF;

    DELETE FROM menu_items WHERE MIT_ID = p_mit_id;
END$$

CREATE PROCEDURE SP_UPDATE_MENU_ITEM_SIZE(
    IN p_mis_id INT UNSIGNED,
    IN p_mit_id INT UNSIGNED,
    IN p_mis_size ENUM('regular', 'tall', 'grande'),
    IN p_mis_price DECIMAL(8,2)
)
BEGIN
    IF NOT EXISTS (SELECT 1 FROM menu_item_sizes WHERE MIS_ID = p_mis_id) THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Warning: Cannot update - Menu Item Size record does not exist.';
    END IF;

    UPDATE menu_item_sizes
       SET MIT_ID = p_mit_id,
           MIS_SIZE = p_mis_size,
           MIS_PRICE = p_mis_price
     WHERE MIS_ID = p_mis_id;
END$$

CREATE PROCEDURE SP_DELETE_MENU_ITEM_SIZE(IN p_mis_id INT UNSIGNED)
BEGIN
    IF NOT EXISTS (SELECT 1 FROM menu_item_sizes WHERE MIS_ID = p_mis_id) THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Warning: Cannot delete - Menu Item Size record does not exist.';
    END IF;

    DELETE FROM menu_item_sizes WHERE MIS_ID = p_mis_id;
END$$

CREATE PROCEDURE SP_UPDATE_ADDON(
    IN p_add_id INT UNSIGNED,
    IN p_add_name VARCHAR(50),
    IN p_add_price DECIMAL(6,2),
    IN p_add_is_available BOOLEAN
)
BEGIN
    IF NOT EXISTS (SELECT 1 FROM addons WHERE ADD_ID = p_add_id) THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Warning: Cannot update - Addon record does not exist.';
    END IF;

    UPDATE addons
       SET ADD_NAME = p_add_name,
           ADD_PRICE = p_add_price,
           ADD_IS_AVAILABLE = p_add_is_available
     WHERE ADD_ID = p_add_id;
END$$

CREATE PROCEDURE SP_DELETE_ADDON(IN p_add_id INT UNSIGNED)
BEGIN
    IF NOT EXISTS (SELECT 1 FROM addons WHERE ADD_ID = p_add_id) THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Warning: Cannot delete - Addon record does not exist.';
    END IF;

    DELETE FROM addons WHERE ADD_ID = p_add_id;
END$$

CREATE PROCEDURE SP_UPDATE_ORDER(
    IN p_ord_id INT UNSIGNED,
    IN p_usr_id INT UNSIGNED,
    IN p_ord_number CHAR(12),
    IN p_ord_pickup_datetime DATETIME,
    IN p_ord_payment_method ENUM('cash', 'online_payment'),
    IN p_ord_total_amount DECIMAL(10,2),
    IN p_ord_status ENUM('pending', 'preparing', 'ready', 'completed', 'cancelled'),
    IN p_ord_notes VARCHAR(500)
)
BEGIN
    IF NOT EXISTS (SELECT 1 FROM orders WHERE ORD_ID = p_ord_id) THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Warning: Cannot update - Order record does not exist.';
    END IF;

    UPDATE orders
       SET USR_ID = p_usr_id,
           ORD_NUMBER = p_ord_number,
           ORD_PICKUP_DATETIME = p_ord_pickup_datetime,
           ORD_PAYMENT_METHOD = p_ord_payment_method,
           ORD_TOTAL_AMOUNT = p_ord_total_amount,
           ORD_STATUS = p_ord_status,
           ORD_NOTES = p_ord_notes
     WHERE ORD_ID = p_ord_id;
END$$

CREATE PROCEDURE SP_DELETE_ORDER(IN p_ord_id INT UNSIGNED)
BEGIN
    IF NOT EXISTS (SELECT 1 FROM orders WHERE ORD_ID = p_ord_id) THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Warning: Cannot delete - Order record does not exist.';
    END IF;

    DELETE FROM orders WHERE ORD_ID = p_ord_id;
END$$

CREATE PROCEDURE SP_UPDATE_ORDER_ITEM(
    IN p_ori_id INT UNSIGNED,
    IN p_ord_id INT UNSIGNED,
    IN p_mis_id INT UNSIGNED,
    IN p_ori_quantity INT UNSIGNED,
    IN p_ori_unit_price DECIMAL(8,2),
    IN p_ori_temperature ENUM('iced', 'hot'),
    IN p_ori_notes VARCHAR(500)
)
BEGIN
    IF NOT EXISTS (SELECT 1 FROM order_items WHERE ORI_ID = p_ori_id) THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Warning: Cannot update - Order Item record does not exist.';
    END IF;

    UPDATE order_items
       SET ORD_ID = p_ord_id,
           MIS_ID = p_mis_id,
           ORI_QUANTITY = p_ori_quantity,
           ORI_UNIT_PRICE = p_ori_unit_price,
           ORI_TEMPERATURE = p_ori_temperature,
           ORI_NOTES = p_ori_notes
     WHERE ORI_ID = p_ori_id;
END$$

CREATE PROCEDURE SP_DELETE_ORDER_ITEM(IN p_ori_id INT UNSIGNED)
BEGIN
    IF NOT EXISTS (SELECT 1 FROM order_items WHERE ORI_ID = p_ori_id) THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Warning: Cannot delete - Order Item record does not exist.';
    END IF;

    DELETE FROM order_items WHERE ORI_ID = p_ori_id;
END$$

CREATE PROCEDURE SP_UPDATE_ORDER_ITEM_ADDON(
    IN p_oia_id INT UNSIGNED,
    IN p_ori_id INT UNSIGNED,
    IN p_add_id INT UNSIGNED,
    IN p_oia_price_at_purchase DECIMAL(6,2)
)
BEGIN
    IF NOT EXISTS (SELECT 1 FROM order_item_addons WHERE OIA_ID = p_oia_id) THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Warning: Cannot update - Order Item Addon record does not exist.';
    END IF;

    UPDATE order_item_addons
       SET ORI_ID = p_ori_id,
           ADD_ID = p_add_id,
           OIA_PRICE_AT_PURCHASE = p_oia_price_at_purchase
     WHERE OIA_ID = p_oia_id;
END$$

CREATE PROCEDURE SP_DELETE_ORDER_ITEM_ADDON(IN p_oia_id INT UNSIGNED)
BEGIN
    IF NOT EXISTS (SELECT 1 FROM order_item_addons WHERE OIA_ID = p_oia_id) THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Warning: Cannot delete - Order Item Addon record does not exist.';
    END IF;

    DELETE FROM order_item_addons WHERE OIA_ID = p_oia_id;
END$$

CREATE PROCEDURE SP_UPDATE_REVIEW(
    IN p_rev_id INT UNSIGNED,
    IN p_usr_id INT UNSIGNED,
    IN p_rev_rating TINYINT UNSIGNED,
    IN p_rev_comment VARCHAR(1000)
)
BEGIN
    IF NOT EXISTS (SELECT 1 FROM customer_reviews WHERE REV_ID = p_rev_id) THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Warning: Cannot update - Review record does not exist.';
    END IF;

    UPDATE customer_reviews
       SET USR_ID = p_usr_id,
           REV_RATING = p_rev_rating,
           REV_COMMENT = p_rev_comment
     WHERE REV_ID = p_rev_id;
END$$

CREATE PROCEDURE SP_DELETE_REVIEW(IN p_rev_id INT UNSIGNED)
BEGIN
    IF NOT EXISTS (SELECT 1 FROM customer_reviews WHERE REV_ID = p_rev_id) THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Warning: Cannot delete - Review record does not exist.';
    END IF;

    DELETE FROM customer_reviews WHERE REV_ID = p_rev_id;
END$$

CREATE PROCEDURE SP_UPDATE_POST(
    IN p_pst_id INT UNSIGNED,
    IN p_usr_id INT UNSIGNED,
    IN p_pst_title VARCHAR(200),
    IN p_pst_slug VARCHAR(200),
    IN p_pst_excerpt VARCHAR(500),
    IN p_pst_content TEXT,
    IN p_pst_image_url VARCHAR(255),
    IN p_pst_social_link VARCHAR(255),
    IN p_pst_published_at DATETIME
)
BEGIN
    IF NOT EXISTS (SELECT 1 FROM posts WHERE PST_ID = p_pst_id) THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Warning: Cannot update - Post record does not exist.';
    END IF;

    UPDATE posts
       SET USR_ID = p_usr_id,
           PST_TITLE = p_pst_title,
           PST_SLUG = p_pst_slug,
           PST_EXCERPT = p_pst_excerpt,
           PST_CONTENT = p_pst_content,
           PST_IMAGE_URL = p_pst_image_url,
           PST_SOCIAL_LINK = p_pst_social_link,
           PST_PUBLISHED_AT = p_pst_published_at
     WHERE PST_ID = p_pst_id;
END$$

CREATE PROCEDURE SP_DELETE_POST(IN p_pst_id INT UNSIGNED)
BEGIN
    IF NOT EXISTS (SELECT 1 FROM posts WHERE PST_ID = p_pst_id) THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Warning: Cannot delete - Post record does not exist.';
    END IF;

    DELETE FROM posts WHERE PST_ID = p_pst_id;
END$$

CREATE PROCEDURE SP_UPDATE_GALLERY_IMAGE(
    IN p_gal_id INT UNSIGNED,
    IN p_gal_image_url VARCHAR(255),
    IN p_gal_caption VARCHAR(250)
)
BEGIN
    IF NOT EXISTS (SELECT 1 FROM gallery_images WHERE GAL_ID = p_gal_id) THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Warning: Cannot update - Gallery Image record does not exist.';
    END IF;

    UPDATE gallery_images
       SET GAL_IMAGE_URL = p_gal_image_url,
           GAL_CAPTION = p_gal_caption
     WHERE GAL_ID = p_gal_id;
END$$

CREATE PROCEDURE SP_DELETE_GALLERY_IMAGE(IN p_gal_id INT UNSIGNED)
BEGIN
    IF NOT EXISTS (SELECT 1 FROM gallery_images WHERE GAL_ID = p_gal_id) THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Warning: Cannot delete - Gallery Image record does not exist.';
    END IF;

    DELETE FROM gallery_images WHERE GAL_ID = p_gal_id;
END$$

CREATE PROCEDURE SP_UPDATE_CONTACT_MESSAGE(
    IN p_msg_id INT UNSIGNED,
    IN p_msg_name VARCHAR(100),
    IN p_msg_email VARCHAR(190),
    IN p_msg_phone_number VARCHAR(40),
    IN p_msg_subject VARCHAR(150),
    IN p_msg_body TEXT,
    IN p_msg_is_read BOOLEAN
)
BEGIN
    IF NOT EXISTS (SELECT 1 FROM contact_messages WHERE MSG_ID = p_msg_id) THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Warning: Cannot update - Contact Message record does not exist.';
    END IF;

    UPDATE contact_messages
       SET MSG_NAME = p_msg_name,
           MSG_EMAIL = p_msg_email,
           MSG_PHONE_NUMBER = p_msg_phone_number,
           MSG_SUBJECT = p_msg_subject,
           MSG_BODY = p_msg_body,
           MSG_IS_READ = p_msg_is_read
     WHERE MSG_ID = p_msg_id;
END$$

CREATE PROCEDURE SP_DELETE_CONTACT_MESSAGE(IN p_msg_id INT UNSIGNED)
BEGIN
    IF NOT EXISTS (SELECT 1 FROM contact_messages WHERE MSG_ID = p_msg_id) THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Warning: Cannot delete - Contact Message record does not exist.';
    END IF;

    DELETE FROM contact_messages WHERE MSG_ID = p_msg_id;
END$$

CREATE PROCEDURE SP_UPDATE_SUBSCRIBER(
    IN p_sub_id INT UNSIGNED,
    IN p_sub_email VARCHAR(190)
)
BEGIN
    IF NOT EXISTS (SELECT 1 FROM newsletter_subscribers WHERE SUB_ID = p_sub_id) THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Warning: Cannot update - Subscriber record does not exist.';
    END IF;

    UPDATE newsletter_subscribers
       SET SUB_EMAIL = p_sub_email
     WHERE SUB_ID = p_sub_id;
END$$

CREATE PROCEDURE SP_DELETE_SUBSCRIBER(IN p_sub_id INT UNSIGNED)
BEGIN
    IF NOT EXISTS (SELECT 1 FROM newsletter_subscribers WHERE SUB_ID = p_sub_id) THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Warning: Cannot delete - Subscriber record does not exist.';
    END IF;

    DELETE FROM newsletter_subscribers WHERE SUB_ID = p_sub_id;
END$$

CREATE PROCEDURE SP_UPDATE_SITE_CONTENT(
    IN p_cnt_key VARCHAR(30),
    IN p_cnt_value TEXT
)
BEGIN
    IF NOT EXISTS (SELECT 1 FROM site_contents WHERE CNT_KEY = p_cnt_key) THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Warning: Cannot update - Site Content record does not exist.';
    END IF;

    UPDATE site_contents
       SET CNT_VALUE = p_cnt_value
     WHERE CNT_KEY = p_cnt_key;
END$$

CREATE PROCEDURE SP_DELETE_SITE_CONTENT(IN p_cnt_key VARCHAR(30))
BEGIN
    IF NOT EXISTS (SELECT 1 FROM site_contents WHERE CNT_KEY = p_cnt_key) THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Warning: Cannot delete - Site Content record does not exist.';
    END IF;

    DELETE FROM site_contents WHERE CNT_KEY = p_cnt_key;
END$$

-- Admin status control: any valid status, contents untouched.
CREATE PROCEDURE SP_UPDATE_ORDER_STATUS(
    IN p_ord_id INT UNSIGNED,
    IN p_status ENUM('pending', 'preparing', 'ready', 'completed', 'cancelled')
)
BEGIN
    IF NOT EXISTS (SELECT 1 FROM orders WHERE ORD_ID = p_ord_id) THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Warning: Cannot update - Order record does not exist.';
    END IF;

    UPDATE orders SET ORD_STATUS = p_status WHERE ORD_ID = p_ord_id;
END$$

DELIMITER ;
