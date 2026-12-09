-- Adds photos for the drinks that had none, and fills the Gallery page.
-- Only fills empty picture paths and adds missing gallery rows, so it is safe to run twice.
USE the98brew;

UPDATE menu_items SET MIT_IMAGE_URL = '/images/menu/spanish-oat-latte.jpg' WHERE MIT_NAME = 'Spanish Oat Latte' AND MIT_IMAGE_URL IS NULL;
UPDATE menu_items SET MIT_IMAGE_URL = '/images/menu/brown-sugar-shaken-espresso.jpg' WHERE MIT_NAME = 'Brown Sugar Iced Shaken Espresso' AND MIT_IMAGE_URL IS NULL;
UPDATE menu_items SET MIT_IMAGE_URL = '/images/menu/vanilla-shaken-espresso.jpg' WHERE MIT_NAME = 'Vanilla Iced Shaken Espresso' AND MIT_IMAGE_URL IS NULL;
UPDATE menu_items SET MIT_IMAGE_URL = '/images/menu/biscoff-latte.jpg' WHERE MIT_NAME = 'Biscoff Latte' AND MIT_IMAGE_URL IS NULL;
UPDATE menu_items SET MIT_IMAGE_URL = '/images/menu/dirty-matcha.jpg' WHERE MIT_NAME = 'Dirty Matcha' AND MIT_IMAGE_URL IS NULL;
UPDATE menu_items SET MIT_IMAGE_URL = '/images/menu/chocnut-latte.jpg' WHERE MIT_NAME = 'Chocnut Latte' AND MIT_IMAGE_URL IS NULL;
UPDATE menu_items SET MIT_IMAGE_URL = '/images/menu/coffee-jelly-latte.jpg' WHERE MIT_NAME = 'Coffee Jelly Latte' AND MIT_IMAGE_URL IS NULL;
UPDATE menu_items SET MIT_IMAGE_URL = '/images/menu/seasalt-matcha.jpg' WHERE MIT_NAME = 'Seasalt Matcha' AND MIT_IMAGE_URL IS NULL;
UPDATE menu_items SET MIT_IMAGE_URL = '/images/menu/strawberry-matcha.jpg' WHERE MIT_NAME = 'Strawberry Matcha' AND MIT_IMAGE_URL IS NULL;
UPDATE menu_items SET MIT_IMAGE_URL = '/images/menu/ube-matcha.jpg' WHERE MIT_NAME = 'Ube Matcha' AND MIT_IMAGE_URL IS NULL;
UPDATE menu_items SET MIT_IMAGE_URL = '/images/menu/strawberry-milk.jpg' WHERE MIT_NAME = 'Strawberry Milk' AND MIT_IMAGE_URL IS NULL;
UPDATE menu_items SET MIT_IMAGE_URL = '/images/menu/blueberry-milk.jpg' WHERE MIT_NAME = 'Blueberry Milk' AND MIT_IMAGE_URL IS NULL;
UPDATE menu_items SET MIT_IMAGE_URL = '/images/menu/ube-milk.jpg' WHERE MIT_NAME = 'Ube Milk' AND MIT_IMAGE_URL IS NULL;
UPDATE menu_items SET MIT_IMAGE_URL = '/images/menu/oreo-luxe.jpg' WHERE MIT_NAME = 'Oreo Luxe' AND MIT_IMAGE_URL IS NULL;
UPDATE menu_items SET MIT_IMAGE_URL = '/images/menu/milo-supreme.jpg' WHERE MIT_NAME = 'Milo Supreme' AND MIT_IMAGE_URL IS NULL;
UPDATE menu_items SET MIT_IMAGE_URL = '/images/menu/chocnut-supreme.jpg' WHERE MIT_NAME = 'Chocnut Supreme' AND MIT_IMAGE_URL IS NULL;
UPDATE menu_items SET MIT_IMAGE_URL = '/images/menu/mocha-frappe.jpg' WHERE MIT_NAME = 'Mocha Frappe' AND MIT_IMAGE_URL IS NULL;
UPDATE menu_items SET MIT_IMAGE_URL = '/images/menu/java-chip-frappe.jpg' WHERE MIT_NAME = 'Java Chip Frappe' AND MIT_IMAGE_URL IS NULL;
UPDATE menu_items SET MIT_IMAGE_URL = '/images/menu/matcha-frappe.jpg' WHERE MIT_NAME = 'Matcha Frappe' AND MIT_IMAGE_URL IS NULL;
UPDATE menu_items SET MIT_IMAGE_URL = '/images/menu/biscoff-frappe.jpg' WHERE MIT_NAME = 'Biscoff Frappe' AND MIT_IMAGE_URL IS NULL;
UPDATE menu_items SET MIT_IMAGE_URL = '/images/menu/ube-frappe.jpg' WHERE MIT_NAME = 'Ube Frappe' AND MIT_IMAGE_URL IS NULL;
UPDATE menu_items SET MIT_IMAGE_URL = '/images/menu/lychee-lemonade.jpg' WHERE MIT_NAME = 'Lychee' AND MIT_IMAGE_URL IS NULL;
UPDATE menu_items SET MIT_IMAGE_URL = '/images/menu/passionfruit-lemonade.jpg' WHERE MIT_NAME = 'Passionfruit' AND MIT_IMAGE_URL IS NULL;

INSERT INTO gallery_images (GAL_IMAGE_URL, GAL_CAPTION)
SELECT g.url, g.caption FROM (
  SELECT '/images/menu/americano.png' AS url, 'Americano' AS caption
  UNION ALL SELECT '/images/menu/aerocano.png', 'Aèrocano'
  UNION ALL SELECT '/images/menu/caramel-macchiato.png', 'Caramel Macchiato'
  UNION ALL SELECT '/images/menu/matcha-latte.png', 'Matcha Latte'
  UNION ALL SELECT '/images/menu/cafe-mocha.png', 'Café Mocha'
  UNION ALL SELECT '/images/menu/strawberry-frappe.png', 'Strawberry Frappe'
  UNION ALL SELECT '/images/menu/salted-caramel.png', 'Salted Caramel'
  UNION ALL SELECT '/images/menu/cinnamon-latte.png', 'Cinnamon Latte'
  UNION ALL SELECT '/images/menu/chocolate-chip-cream.png', 'Chocolate Chip Cream'
  UNION ALL SELECT '/images/menu/strawberry-lemonade.jpg', 'Strawberry Lemonade'
  UNION ALL SELECT '/images/menu/caramel.png', 'Café Latte'
  UNION ALL SELECT '/images/menu/hot-chocolate.png', 'Hot Chocolate'
) AS g
WHERE NOT EXISTS (SELECT 1 FROM gallery_images x WHERE x.GAL_IMAGE_URL = g.url);
