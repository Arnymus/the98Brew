-- Adds the Cafe Bites food menu. Import AFTER the98brew_database_final-1.sql.
-- It only adds rows. Nothing is deleted, and it is safe to import twice.
USE the98brew;

-- A scratch table that copies the column types of menu_items
DROP TEMPORARY TABLE IF EXISTS new_food;
CREATE TEMPORARY TABLE new_food
SELECT MIT_NAME AS name, MIT_DESCRIPTION AS description,
       CAST(0 AS DECIMAL(8,2)) AS price, MIT_IMAGE_URL AS image
FROM menu_items LIMIT 0;

INSERT INTO new_food (name, description, price, image) VALUES
  ('Mini Donuts 3pcs', 'Three mini donuts with chocolate drizzle and marshmallows.', 30, '/images/food/mini-donuts.jpg'),
  ('Mini Donuts 6pcs', 'Six mini donuts with chocolate drizzle and marshmallows.', 50, '/images/food/mini-donuts.jpg'),
  ('Waffles', 'A sweet waffle with toppings.', 75, '/images/food/waffles.jpg'),
  ('Twister Fries Solo', 'A solo serving of twister fries.', 65, '/images/food/twister-fries.jpg'),
  ('Twister Fries Double', 'A double serving of twister fries.', 130, '/images/food/twister-fries.jpg'),
  ('Mojos Solo', 'A solo serving of crispy potato mojos.', 65, '/images/food/mojos.jpg'),
  ('Mojos Double', 'A double serving of crispy potato mojos.', 130, '/images/food/mojos.jpg'),
  ('Chicken Nuggets', 'Crispy chicken nuggets with dipping sauce.', 80, '/images/food/chicken-nuggets.jpg'),
  ('New Yorker Hotdog Sandwich', 'A loaded hotdog sandwich.', 75, '/images/food/hotdog-sandwich.jpg'),
  ('Nachos Solo', 'A solo serving of loaded nachos.', 90, '/images/food/nachos.jpg'),
  ('Nachos Double', 'A double serving of loaded nachos.', 180, '/images/food/nachos.jpg'),
  ('Soft Tacos Solo', 'A solo serving of soft tacos.', 120, '/images/food/soft-tacos.jpg'),
  ('Soft Tacos Double', 'A double serving of soft tacos.', 240, '/images/food/soft-tacos.jpg'),
  ('Cheesy Canton', 'Pancit canton with cheese.', 60, '/images/food/cheesy-canton.jpg'),
  ('98 Cheesy Canton', 'Cheesy canton with egg and spam.', 98, '/images/food/98-cheesy-canton.jpg'),
  ('Baked Macaroni', 'Baked macaroni pasta.', 150, '/images/food/baked-macaroni.jpg'),
  ('Creamy White Sauce', 'Pasta in a creamy white sauce.', 170, '/images/food/creamy-white-sauce.jpg'),
  ('Penne Pesto', 'Penne pasta with pesto.', 190, '/images/food/penne-pesto.jpg');

INSERT INTO menu_items (CAT_ID, MIT_NAME, MIT_DESCRIPTION, MIT_IMAGE_URL)
SELECT c.CAT_ID, f.name, f.description, f.image
FROM new_food f
JOIN categories c ON c.CAT_NAME = 'Café Bites'
WHERE NOT EXISTS (SELECT 1 FROM menu_items m WHERE m.MIT_NAME = f.name);

INSERT INTO menu_item_sizes (MIT_ID, MIS_SIZE, MIS_PRICE)
SELECT m.MIT_ID, 'regular', f.price
FROM new_food f
JOIN menu_items m ON m.MIT_NAME = f.name
WHERE NOT EXISTS (SELECT 1 FROM menu_item_sizes s WHERE s.MIT_ID = m.MIT_ID);

DROP TEMPORARY TABLE new_food;
