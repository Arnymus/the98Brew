// =========================================================
// server.js - The 98 Brew backend (Node.js + Express + MySQL)
//
// Express 5 sends any error thrown inside an async route to
// the error handler at the bottom of this file.
// =========================================================

require('dotenv').config();
const express = require('express');
const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const crypto = require('crypto');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = Number(process.env.PORT || 3000);
const JWT_SECRET = process.env.JWT_SECRET;
const HOT_SURCHARGE = 10;
const ORDER_STATUSES = ['pending', 'preparing', 'ready', 'completed', 'cancelled'];

if (!JWT_SECRET || JWT_SECRET.length < 32) {
  console.error('Set JWT_SECRET to a random string of at least 32 characters in .env');
  process.exit(1);
}

// ---------- Database connection ----------
const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'the98brew',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  timezone: '+08:00',
  decimalNumbers: true,
  charset: 'utf8mb4'
});

// ---------- Middleware ----------
app.use(helmet({ contentSecurityPolicy: false }));
app.use(express.json({ limit: '8mb' })); // large enough for one 5 MB gallery photo
app.use(express.urlencoded({ extended: false, limit: '1mb' }));

// Limit repeated signup/login attempts (30 every 15 minutes)
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: true,
  legacyHeaders: false
});
app.use(['/api/signup', '/api/login'], authLimiter);

// Browsers ask for /favicon.ico on every page; use the logo so it is not a 404
app.get('/favicon.ico', (req, res) => res.redirect(301, '/images/logo.svg'));

// Serve the website files
app.use(express.static(__dirname));

// ---------- Helper functions ----------

// Returns the trimmed text, or an empty string if the value is not text
function clean(value) {
  if (typeof value !== 'string') return '';
  return value.trim();
}

function isValidEmail(email) {
  return /^[a-z0-9._%+-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)*\.[a-z]{2,}$/i.test(email);
}

// Turns a title into a URL friendly slug, e.g. "New Drinks!" -> "new-drinks"
function slugify(value) {
  return clean(value)
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '') // remove accent marks
    .replace(/[^a-z0-9]+/g, '-')     // other characters become dashes
    .replace(/^-|-$/g, '')           // no dash at the start or end
    .slice(0, 190);
}

// Removes the "Rule Violation: " prefix from messages raised by the SQL triggers
function sqlRuleMessage(error) {
  const message = error.sqlMessage || 'The request violates a database rule.';
  return message.replace(/^.*: /, '');
}

// Creates an error that the error handler will send back as "400 Bad Request"
function badRequest(message) {
  const error = new Error(message);
  error.status = 400;
  return error;
}

// ---------- Login checks ----------

// The user must send a valid token
function requireLogin(req, res, next) {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Please sign in to continue.' });
  }

  try {
    const token = header.slice(7); // remove "Bearer "
    req.user = jwt.verify(token, JWT_SECRET, { issuer: 'the98brew' });
  } catch (error) {
    return res.status(401).json({ error: 'Your session expired. Please sign in again.' });
  }
  next();
}

// The user must also be an admin
function requireAdmin(req, res, next) {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Admin access only.' });
  }
  next();
}

// =========================================================
// Public routes
// =========================================================

app.get('/api/health', async (req, res) => {
  await pool.query('SELECT 1');
  res.json({ status: 'ok', database: 'connected', message: 'The 98 Brew server and database are running.' });
});

// ---------- Signup and login ----------

app.post('/api/signup', async (req, res) => {
  const name = clean(req.body.name);
  const email = clean(req.body.email).toLowerCase();
  const password = req.body.password;

  const validName = name.length >= 2 && name.length <= 100;
  const validPassword = typeof password === 'string' && password.length >= 8 && password.length <= 72;
  if (!validName || !isValidEmail(email) || !validPassword) {
    return res.status(400).json({ error: 'Enter a valid name, email, and password of 8 to 72 characters.' });
  }

  const passwordHash = await bcrypt.hash(password, 12);
  try {
    const [result] = await pool.execute(
      `INSERT INTO users (USR_NAME, USR_EMAIL, USR_PASSWORD_HASH, USR_ROLE)
       VALUES (?, ?, ?, 'customer')`,
      [name, email, passwordHash]
    );
    res.status(201).json({ message: 'Account created.', userId: result.insertId });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }
    throw error;
  }
});

app.post('/api/login', async (req, res) => {
  const email = clean(req.body.email).toLowerCase();
  const password = req.body.password;

  const [rows] = await pool.execute(
    `SELECT USR_ID, USR_NAME, USR_EMAIL, USR_PASSWORD_HASH, USR_ROLE
     FROM users WHERE USR_EMAIL = ? LIMIT 1`,
    [email]
  );
  const user = rows[0];

  let passwordMatches = false;
  if (user && typeof password === 'string') {
    passwordMatches = await bcrypt.compare(password, user.USR_PASSWORD_HASH);
  }
  if (!passwordMatches) {
    return res.status(401).json({ error: 'Incorrect email or password.' });
  }

  const token = jwt.sign(
    { id: user.USR_ID, role: user.USR_ROLE },
    JWT_SECRET,
    { expiresIn: '7d', issuer: 'the98brew' }
  );
  res.json({
    user: { id: user.USR_ID, name: user.USR_NAME, email: user.USR_EMAIL, role: user.USR_ROLE },
    token: token
  });
});

// ---------- Menu ----------

// Name of the food category (it has no temperature)
const FOOD_CATEGORY = 'Café Bites';

const CATEGORY_IMAGES = {
  'Espresso Based': 'espresso',
  'Matcha Series': 'matcha',
  'Non-Coffee': 'noncoffee',
  'Frappuccino / Blended': 'frappe',
  'Lemonade': 'lemonade',
  [FOOD_CATEGORY]: 'food'
};

// Use the item's own photo if the file exists, otherwise the category artwork
function menuImage(imageUrl, categoryName) {
  if (imageUrl) {
    const filePath = path.join(__dirname, imageUrl.replace(/^\//, ''));
    if (fs.existsSync(filePath)) return imageUrl;
  }
  const artwork = CATEGORY_IMAGES[categoryName] || 'espresso';
  return `images/${artwork}.svg`;
}

app.get('/api/menu', async (req, res) => {
  // One row for every size of every available item
  const [rows] = await pool.query(
    `SELECT c.CAT_ID, c.CAT_NAME, m.MIT_ID, m.MIT_NAME, m.MIT_DESCRIPTION,
            m.MIT_SUPPORTS_HOT, m.MIT_IS_FEATURED, m.MIT_IMAGE_URL,
            s.MIS_ID, s.MIS_SIZE, s.MIS_PRICE
     FROM categories c
     JOIN menu_items m ON m.CAT_ID = c.CAT_ID
     JOIN menu_item_sizes s ON s.MIT_ID = m.MIT_ID
     WHERE m.MIT_IS_AVAILABLE = 1
     ORDER BY c.CAT_SORT_ORDER, m.MIT_ID, FIELD(s.MIS_SIZE, 'tall', 'grande', 'regular')`
  );
  const [addonRows] = await pool.query(
    'SELECT ADD_ID, ADD_NAME, ADD_PRICE FROM addons WHERE ADD_IS_AVAILABLE = 1 ORDER BY ADD_ID'
  );

  // Group the rows into categories -> items -> sizes
  const categories = [];
  for (const row of rows) {
    let category = categories.find(c => c.id === row.CAT_ID);
    if (!category) {
      category = { id: row.CAT_ID, name: row.CAT_NAME, items: [] };
      categories.push(category);
    }

    let item = category.items.find(i => i.id === row.MIT_ID);
    if (!item) {
      item = {
        id: row.MIT_ID,
        name: row.MIT_NAME,
        desc: row.MIT_DESCRIPTION,
        hot: Boolean(row.MIT_SUPPORTS_HOT),
        featured: Boolean(row.MIT_IS_FEATURED),
        img: menuImage(row.MIT_IMAGE_URL, row.CAT_NAME),
        sizes: []
      };
      category.items.push(item);
    }

    item.sizes.push({ id: row.MIS_ID, size: row.MIS_SIZE, price: row.MIS_PRICE });
  }

  const addons = addonRows.map(a => ({ id: a.ADD_ID, name: a.ADD_NAME, price: a.ADD_PRICE }));
  res.json({ categories: categories, addons: addons });
});

// ---------- Page content ----------

app.get('/api/content', async (req, res) => {
  const [rows] = await pool.query('SELECT CNT_KEY, CNT_VALUE FROM site_contents');

  const content = {};
  for (const row of rows) {
    content[row.CNT_KEY] = row.CNT_VALUE;
  }
  res.json({ content: content });
});

app.get('/api/posts', async (req, res) => {
  const [rows] = await pool.query(
    `SELECT PST_ID AS id, PST_TITLE AS title, PST_SLUG AS slug, PST_EXCERPT AS excerpt,
            PST_CONTENT AS body, PST_IMAGE_URL AS image, PST_SOCIAL_LINK AS socialLink,
            PST_PUBLISHED_AT AS publishedAt
     FROM posts ORDER BY PST_PUBLISHED_AT DESC`
  );
  res.json({ posts: rows });
});

app.get('/api/gallery', async (req, res) => {
  const [rows] = await pool.query(
    'SELECT GAL_ID AS id, GAL_IMAGE_URL AS image, GAL_CAPTION AS caption FROM gallery_images ORDER BY GAL_ID'
  );
  res.json({ images: rows });
});

// ---------- Customer reviews ----------

// The 3 newest reviews for the home page
app.get('/api/reviews', async (req, res) => {
  const [rows] = await pool.query(
    `SELECT r.REV_ID AS id, u.USR_NAME AS name, r.REV_RATING AS rating,
            r.REV_COMMENT AS comment, r.REV_CREATED_AT AS createdAt
     FROM customer_reviews r JOIN users u ON u.USR_ID = r.USR_ID
     ORDER BY r.REV_CREATED_AT DESC, r.REV_ID DESC LIMIT 3`
  );
  res.json({ reviews: rows });
});

// A signed in customer posts a review (same rules as the SQL table and trigger)
app.post('/api/reviews', requireLogin, async (req, res) => {
  if (req.user.role !== 'customer') {
    return res.status(403).json({ error: 'Only customer accounts can write reviews.' });
  }

  const rating = Number(req.body.rating);
  const comment = clean(req.body.comment);
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    throw badRequest('Choose a rating from 1 to 5 stars.');
  }
  if (comment.length < 10 || comment.length > 1000) {
    throw badRequest('Your review must contain 10 to 1,000 characters.');
  }

  const [same] = await pool.execute(
    'SELECT REV_ID FROM customer_reviews WHERE USR_ID = ? AND REV_COMMENT = ?',
    [req.user.id, comment]
  );
  if (same.length > 0) {
    return res.status(409).json({ error: 'You already posted this review.' });
  }

  await pool.execute(
    'INSERT INTO customer_reviews (USR_ID, REV_RATING, REV_COMMENT) VALUES (?, ?, ?)',
    [req.user.id, rating, comment]
  );
  res.status(201).json({ message: 'Review posted.' });
});

// ---------- Contact form and newsletter ----------

app.post('/api/contact', async (req, res) => {
  const name = clean(req.body.name);
  const email = clean(req.body.email).toLowerCase();
  const phone = clean(req.body.phone);
  const subject = clean(req.body.subject);
  const body = clean(req.body.body);

  const validName = name.length >= 2 && name.length <= 100;
  const validSubject = subject.length >= 2 && subject.length <= 150;
  const validBody = body.length >= 10 && body.length <= 5000;
  if (!validName || !isValidEmail(email) || !validSubject || !validBody || phone.length > 40) {
    return res.status(400).json({ error: 'Please check your contact details. Message must contain 10 to 5,000 characters.' });
  }

  try {
    await pool.execute(
      `INSERT INTO contact_messages (MSG_NAME, MSG_EMAIL, MSG_PHONE_NUMBER, MSG_SUBJECT, MSG_BODY)
       VALUES (?, ?, ?, ?, ?)`,
      [name, email, phone || null, subject, body]
    );
  } catch (error) {
    // A SQL trigger rejects duplicate messages
    if (error.code === 'ER_SIGNAL_EXCEPTION') {
      return res.status(409).json({ error: sqlRuleMessage(error) });
    }
    throw error;
  }
  res.status(201).json({ message: 'Message sent.' });
});

app.post('/api/newsletter', async (req, res) => {
  const email = clean(req.body.email).toLowerCase();
  if (!isValidEmail(email)) {
    return res.status(400).json({ error: 'Enter a valid email address.' });
  }

  try {
    await pool.execute('INSERT INTO newsletter_subscribers (SUB_EMAIL) VALUES (?)', [email]);
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ error: 'This email is already subscribed.' });
    }
    throw error;
  }
  res.status(201).json({ message: 'Subscribed.' });
});

// =========================================================
// Customer order routes
// =========================================================

// Converts a database row into the order object used by the website
function formatOrder(row, items) {
  // Show the pickup date and time in Philippine time
  const pickup = new Date(row.ORD_PICKUP_DATETIME);
  const date = pickup.toLocaleDateString('en-CA', {
    timeZone: 'Asia/Manila', year: 'numeric', month: '2-digit', day: '2-digit'
  });
  const time = pickup.toLocaleTimeString('en-GB', {
    timeZone: 'Asia/Manila', hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
  });

  return {
    id: row.ORD_ID,
    number: row.ORD_NUMBER,
    customer: row.customer, // only filled in for the admin list
    date: date,
    time: time,
    payment: row.ORD_PAYMENT_METHOD === 'cash' ? 'cash' : 'qr',
    total: row.ORD_TOTAL_AMOUNT,
    status: row.ORD_STATUS,
    notes: row.ORD_NOTES,
    createdAt: row.ORD_CREATED_AT,
    items: items
  };
}

async function getOrderItems(orderId) {
  const [rows] = await pool.execute(
    `SELECT oi.ORI_QUANTITY AS qty, oi.ORI_UNIT_PRICE AS unit, oi.ORI_TEMPERATURE AS temp,
            s.MIS_SIZE AS size, m.MIT_NAME AS name,
            GROUP_CONCAT(a.ADD_NAME ORDER BY a.ADD_ID SEPARATOR ', ') AS addons
     FROM order_items oi
     JOIN menu_item_sizes s ON s.MIS_ID = oi.MIS_ID
     JOIN menu_items m ON m.MIT_ID = s.MIT_ID
     LEFT JOIN order_item_addons oa ON oa.ORI_ID = oi.ORI_ID
     LEFT JOIN addons a ON a.ADD_ID = oa.ADD_ID
     WHERE oi.ORD_ID = ?
     GROUP BY oi.ORI_ID
     ORDER BY oi.ORI_ID`,
    [orderId]
  );

  return rows.map(row => ({
    qty: row.qty,
    unit: row.unit,
    temp: row.temp || '',
    size: row.size,
    name: row.name,
    addons: row.addons || ''
  }));
}

// Formats a list of order rows, including the items of each one
async function formatOrders(rows) {
  const orders = [];
  for (const row of rows) {
    const items = await getOrderItems(row.ORD_ID);
    orders.push(formatOrder(row, items));
  }
  return orders;
}

// Checks one cart item and saves it. Returns the price of that line.
// Prices always come from the database, never from the browser.
async function addOrderItem(connection, orderId, item) {
  const name = clean(item.name);
  const qty = Number(item.qty);
  const size = clean(item.size).toLowerCase();
  const temp = clean(item.temp).toLowerCase();

  const validQty = Number.isInteger(qty) && qty >= 1 && qty <= 20;
  const validSize = ['regular', 'tall', 'grande'].includes(size);
  if (!validQty || !validSize) {
    throw badRequest('Each item quantity must be 1 to 20 and size must be valid.');
  }

  // Find the menu item in the chosen size
  const [products] = await connection.execute(
    `SELECT s.MIS_ID, s.MIS_PRICE, m.MIT_IS_AVAILABLE, m.MIT_SUPPORTS_HOT, c.CAT_NAME
     FROM menu_item_sizes s
     JOIN menu_items m ON m.MIT_ID = s.MIT_ID
     JOIN categories c ON c.CAT_ID = m.CAT_ID
     WHERE m.MIT_NAME = ? AND s.MIS_SIZE = ? LIMIT 1`,
    [name, size]
  );
  const product = products[0];
  if (!product || !product.MIT_IS_AVAILABLE) {
    throw badRequest(`${name || 'A menu item'} is unavailable.`);
  }

  // Drinks need a temperature, food must not have one
  const isFood = product.CAT_NAME === FOOD_CATEGORY;
  const validTemp = isFood ? temp === '' : (temp === 'iced' || temp === 'hot');
  if (!validTemp) {
    throw badRequest('Choose a valid temperature for each drink. Food items do not have a temperature.');
  }
  if (temp === 'hot' && !product.MIT_SUPPORTS_HOT) {
    throw badRequest('Hot is only available for Espresso Based drinks.');
  }

  // Look up the chosen add-ons (a Set removes repeated names)
  let addonNames = [];
  if (Array.isArray(item.addons)) {
    addonNames = [...new Set(item.addons.map(clean).filter(Boolean))];
  }

  const addons = [];
  let addonTotal = 0;
  for (const addonName of addonNames) {
    const [rows] = await connection.execute(
      'SELECT ADD_ID, ADD_PRICE FROM addons WHERE ADD_NAME = ? AND ADD_IS_AVAILABLE = 1',
      [addonName]
    );
    if (rows.length === 0) {
      throw badRequest(`${addonName} is unavailable.`);
    }
    addons.push(rows[0]);
    addonTotal += rows[0].ADD_PRICE;
  }

  // Price of one = size price + hot surcharge + add-ons
  let unitPrice = product.MIS_PRICE + addonTotal;
  if (temp === 'hot') unitPrice += HOT_SURCHARGE;

  const [line] = await connection.execute(
    `INSERT INTO order_items (ORD_ID, MIS_ID, ORI_QUANTITY, ORI_UNIT_PRICE, ORI_TEMPERATURE, ORI_NOTES)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [orderId, product.MIS_ID, qty, unitPrice, isFood ? null : temp, clean(item.notes).slice(0, 500) || null]
  );

  for (const addon of addons) {
    await connection.execute(
      'INSERT INTO order_item_addons (ORI_ID, ADD_ID, OIA_PRICE_AT_PURCHASE) VALUES (?, ?, ?)',
      [line.insertId, addon.ADD_ID, addon.ADD_PRICE]
    );
  }

  return unitPrice * qty;
}

// Place a new order
app.post('/api/orders', requireLogin, async (req, res) => {
  if (req.user.role !== 'customer') {
    return res.status(403).json({ error: 'Only customer accounts can place orders.' });
  }

  const { items, date, time, payment, notes } = req.body;
  const validItems = Array.isArray(items) && items.length >= 1 && items.length <= 30;
  const validDate = /^\d{4}-\d{2}-\d{2}$/.test(date || '');
  const validTime = /^\d{2}:\d{2}$/.test(time || '');
  const validPayment = payment === 'cash' || payment === 'qr';
  if (!validItems || !validDate || !validTime || !validPayment) {
    return res.status(400).json({ error: 'Check your cart, pickup date, pickup time, and payment method.' });
  }

  const pickup = `${date} ${time}:00`;
  const paymentMethod = payment === 'cash' ? 'cash' : 'online_payment';
  const orderNumber = '98B-' + crypto.randomBytes(4).toString('hex').toUpperCase();

  // A transaction saves the whole order, or nothing if something fails
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    const [order] = await connection.execute(
      `INSERT INTO orders (USR_ID, ORD_NUMBER, ORD_PICKUP_DATETIME, ORD_PAYMENT_METHOD,
                           ORD_TOTAL_AMOUNT, ORD_STATUS, ORD_NOTES)
       VALUES (?, ?, ?, ?, 0, 'pending', ?)`,
      [req.user.id, orderNumber, pickup, paymentMethod, clean(notes).slice(0, 500) || null]
    );

    let total = 0;
    for (const item of items) {
      total += await addOrderItem(connection, order.insertId, item);
    }

    await connection.execute('UPDATE orders SET ORD_TOTAL_AMOUNT = ? WHERE ORD_ID = ?', [total, order.insertId]);
    await connection.commit();
    res.status(201).json({ order: { number: orderNumber, total: total } });
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
});

// My orders
app.get('/api/orders', requireLogin, async (req, res) => {
  const [rows] = await pool.execute(
    'SELECT * FROM orders WHERE USR_ID = ? ORDER BY ORD_CREATED_AT DESC',
    [req.user.id]
  );
  res.json({ orders: await formatOrders(rows) });
});

// One of my orders
app.get('/api/orders/:number', requireLogin, async (req, res) => {
  const [rows] = await pool.execute(
    'SELECT * FROM orders WHERE ORD_NUMBER = ? AND USR_ID = ? LIMIT 1',
    [req.params.number, req.user.id]
  );
  if (rows.length === 0) {
    return res.status(404).json({ error: 'Order not found.' });
  }
  const [order] = await formatOrders(rows);
  res.json({ order: order });
});

app.patch('/api/orders/:number/cancel', requireLogin, async (req, res) => {
  const [result] = await pool.execute(
    `UPDATE orders SET ORD_STATUS = 'cancelled'
     WHERE ORD_NUMBER = ? AND USR_ID = ? AND ORD_STATUS = 'pending'`,
    [req.params.number, req.user.id]
  );
  if (result.affectedRows === 0) {
    return res.status(409).json({ error: 'Only pending orders are eligible for cancellation.' });
  }
  res.json({ message: 'Order cancelled.' });
});

// =========================================================
// Admin routes
// =========================================================

// ---------- Orders ----------

app.get('/api/admin/orders', requireLogin, requireAdmin, async (req, res) => {
  const [rows] = await pool.query(
    `SELECT o.*, u.USR_NAME AS customer
     FROM orders o JOIN users u ON u.USR_ID = o.USR_ID
     ORDER BY o.ORD_CREATED_AT DESC`
  );
  res.json({ orders: await formatOrders(rows) });
});

app.patch('/api/admin/orders/:number', requireLogin, requireAdmin, async (req, res) => {
  const status = clean(req.body.status);
  if (!ORDER_STATUSES.includes(status)) {
    return res.status(400).json({ error: 'Invalid order status.' });
  }

  const [result] = await pool.execute(
    'UPDATE orders SET ORD_STATUS = ? WHERE ORD_NUMBER = ?',
    [status, req.params.number]
  );
  if (result.affectedRows === 0) {
    return res.status(404).json({ error: 'Order not found.' });
  }
  res.json({ message: 'Order status updated.' });
});

// ---------- Contact messages ----------

app.get('/api/admin/messages', requireLogin, requireAdmin, async (req, res) => {
  // The table has no date column, so the newest message is the one with the highest ID
  const [rows] = await pool.query(
    `SELECT MSG_ID AS id, MSG_NAME AS name, MSG_EMAIL AS email, MSG_PHONE_NUMBER AS phone,
            MSG_SUBJECT AS subject, MSG_BODY AS body, MSG_IS_READ AS isRead
     FROM contact_messages ORDER BY MSG_ID DESC`
  );
  res.json({ messages: rows });
});

app.delete('/api/admin/messages/:id', requireLogin, requireAdmin, async (req, res) => {
  const [result] = await pool.execute('DELETE FROM contact_messages WHERE MSG_ID = ?', [req.params.id]);
  if (result.affectedRows === 0) {
    return res.status(404).json({ error: 'Message not found.' });
  }
  res.json({ message: 'Message deleted.' });
});

app.patch('/api/admin/messages/:id/read', requireLogin, requireAdmin, async (req, res) => {
  const [result] = await pool.execute(
    'UPDATE contact_messages SET MSG_IS_READ = 1 WHERE MSG_ID = ?',
    [req.params.id]
  );
  if (result.affectedRows === 0) {
    return res.status(404).json({ error: 'Message not found.' });
  }
  res.json({ message: 'Message marked as read.' });
});

// ---------- Customer reviews (admin) ----------

app.get('/api/admin/reviews', requireLogin, requireAdmin, async (req, res) => {
  const [rows] = await pool.query(
    `SELECT r.REV_ID AS id, u.USR_NAME AS name, u.USR_EMAIL AS email, r.REV_RATING AS rating,
            r.REV_COMMENT AS comment, r.REV_CREATED_AT AS createdAt
     FROM customer_reviews r JOIN users u ON u.USR_ID = r.USR_ID
     ORDER BY r.REV_CREATED_AT DESC, r.REV_ID DESC`
  );
  res.json({ reviews: rows });
});

app.delete('/api/admin/reviews/:id', requireLogin, requireAdmin, async (req, res) => {
  const [result] = await pool.execute('DELETE FROM customer_reviews WHERE REV_ID = ?', [req.params.id]);
  if (result.affectedRows === 0) {
    return res.status(404).json({ error: 'Review not found.' });
  }
  res.json({ message: 'Review deleted.' });
});

// ---------- Blog posts ----------

// Reads the post form fields sent by the admin page
function readPost(body) {
  return {
    title: clean(body.title),
    excerpt: clean(body.excerpt),
    content: clean(body.body),
    image: clean(body.image) || null,
    socialLink: clean(body.socialLink) || null,
    slug: slugify(body.slug || clean(body.title))
  };
}

function hasRequiredFields(post) {
  return post.title !== '' && post.title.length <= 200
    && post.excerpt !== '' && post.excerpt.length <= 500
    && post.content !== '';
}

// Returns an error message for a bad image or link, or null if both are fine
function checkPostLinks(post) {
  if (post.image && !/^[^\s]+\.(jpe?g|png|webp)$/i.test(post.image)) {
    return 'Post image must end in JPG, JPEG, PNG, or WebP.';
  }
  if (post.socialLink && !/^https?:\/\/[^\s]+$/i.test(post.socialLink)) {
    return 'Social link must be a valid HTTP or HTTPS URL.';
  }
  return null;
}

app.post('/api/admin/posts', requireLogin, requireAdmin, async (req, res) => {
  const post = readPost(req.body);
  if (!hasRequiredFields(post)) {
    return res.status(400).json({ error: 'Title, excerpt, and post content are required.' });
  }
  const linkError = checkPostLinks(post);
  if (linkError) return res.status(400).json({ error: linkError });
  if (!post.slug) return res.status(400).json({ error: 'Enter a valid post slug.' });

  try {
    const [result] = await pool.execute(
      `INSERT INTO posts (USR_ID, PST_TITLE, PST_SLUG, PST_EXCERPT, PST_CONTENT, PST_IMAGE_URL, PST_SOCIAL_LINK)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [req.user.id, post.title, post.slug, post.excerpt, post.content, post.image, post.socialLink]
    );
    res.status(201).json({ id: result.insertId });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ error: 'A post with this slug already exists.' });
    }
    throw error;
  }
});

app.put('/api/admin/posts/:id', requireLogin, requireAdmin, async (req, res) => {
  const post = readPost(req.body);
  if (!hasRequiredFields(post) || !post.slug) {
    return res.status(400).json({ error: 'Title, slug, excerpt, and post content are required.' });
  }
  const linkError = checkPostLinks(post);
  if (linkError) return res.status(400).json({ error: linkError });

  try {
    const [result] = await pool.execute(
      `UPDATE posts SET PST_TITLE = ?, PST_SLUG = ?, PST_EXCERPT = ?, PST_CONTENT = ?,
                        PST_IMAGE_URL = ?, PST_SOCIAL_LINK = ?
       WHERE PST_ID = ?`,
      [post.title, post.slug, post.excerpt, post.content, post.image, post.socialLink, req.params.id]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Post not found.' });
    }
    res.json({ message: 'Post updated.' });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ error: 'A post with this slug already exists.' });
    }
    throw error;
  }
});

app.delete('/api/admin/posts/:id', requireLogin, requireAdmin, async (req, res) => {
  const [result] = await pool.execute('DELETE FROM posts WHERE PST_ID = ?', [req.params.id]);
  if (result.affectedRows === 0) {
    return res.status(404).json({ error: 'Post not found.' });
  }
  res.json({ message: 'Post deleted.' });
});

// ---------- Menu items ----------

// Every menu item (including unavailable ones) with its prices
app.get('/api/admin/menu', requireLogin, requireAdmin, async (req, res) => {
  const [items] = await pool.query(
    `SELECT m.MIT_ID AS id, m.MIT_NAME AS name, m.MIT_DESCRIPTION AS description,
            m.CAT_ID AS categoryId, c.CAT_NAME AS category, m.MIT_IMAGE_URL AS image,
            m.MIT_SUPPORTS_HOT AS hot, m.MIT_IS_AVAILABLE AS available, m.MIT_IS_FEATURED AS featured
     FROM menu_items m JOIN categories c ON c.CAT_ID = m.CAT_ID
     ORDER BY m.MIT_NAME`
  );
  const [sizes] = await pool.query('SELECT MIT_ID, MIS_SIZE, MIS_PRICE FROM menu_item_sizes');

  // Attach the regular / tall / grande prices to each item
  for (const item of items) {
    item.hot = Boolean(item.hot);
    item.available = Boolean(item.available);
    item.featured = Boolean(item.featured);
    item.prices = {};
    for (const size of sizes) {
      if (size.MIT_ID === item.id) item.prices[size.MIS_SIZE] = size.MIS_PRICE;
    }
  }
  res.json({ items: items });
});

// Reads the menu form fields sent by the admin page
function readMenuItem(body) {
  return {
    name: clean(body.name),
    description: clean(body.description),
    categoryId: Number(body.categoryId),
    image: clean(body.image) || null,
    hot: body.hot ? 1 : 0,
    available: body.available ? 1 : 0,
    featured: body.featured ? 1 : 0,
    // Either { tall, grande } or { regular }
    prices: body.prices || {}
  };
}

function checkMenuItem(item) {
  if (!item.name || item.name.length > 100) return 'Enter an item name of up to 100 characters.';
  if (!item.description || item.description.length > 500) return 'Enter a description of up to 500 characters.';
  if (!Number.isInteger(item.categoryId)) return 'Choose a category.';
  if (item.image && !/^[^\s]+\.(jpe?g|png|webp)$/i.test(item.image)) return 'Image must end in JPG, JPEG, PNG, or WebP.';
  const sizes = Object.keys(item.prices);
  if (sizes.length === 0) return 'Enter a price.';
  for (const size of sizes) {
    if (!['regular', 'tall', 'grande'].includes(size) || !(Number(item.prices[size]) >= 0)) return 'Enter valid prices.';
  }
  return null;
}

// Saves the prices of one item: adds or updates the sizes given, removes the others
async function saveSizes(connection, itemId, prices) {
  for (const [size, price] of Object.entries(prices)) {
    await connection.execute(
      `INSERT INTO menu_item_sizes (MIT_ID, MIS_SIZE, MIS_PRICE) VALUES (?, ?, ?)
       ON DUPLICATE KEY UPDATE MIS_PRICE = VALUES(MIS_PRICE)`,
      [itemId, size, Number(price)]
    );
  }
  const keep = Object.keys(prices);
  const [old] = await connection.execute('SELECT MIS_ID, MIS_SIZE FROM menu_item_sizes WHERE MIT_ID = ?', [itemId]);
  for (const row of old) {
    if (!keep.includes(row.MIS_SIZE)) {
      await connection.execute('DELETE FROM menu_item_sizes WHERE MIS_ID = ?', [row.MIS_ID]);
    }
  }
}

// Runs the work inside a transaction, so nothing is saved if one step fails
async function inTransaction(work) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const result = await work(connection);
    await connection.commit();
    return result;
  } catch (error) {
    await connection.rollback();
    if (error.code === 'ER_ROW_IS_REFERENCED_2') {
      throw badRequest('A size that appears in past orders cannot be removed.');
    }
    throw error;
  } finally {
    connection.release();
  }
}

app.post('/api/admin/menu', requireLogin, requireAdmin, async (req, res) => {
  const item = readMenuItem(req.body);
  const problem = checkMenuItem(item);
  if (problem) return res.status(400).json({ error: problem });

  try {
    const id = await inTransaction(async connection => {
      const [result] = await connection.execute(
        `INSERT INTO menu_items (CAT_ID, MIT_NAME, MIT_DESCRIPTION, MIT_SUPPORTS_HOT, MIT_IS_AVAILABLE, MIT_IS_FEATURED, MIT_IMAGE_URL)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [item.categoryId, item.name, item.description, item.hot, item.available, item.featured, item.image]
      );
      await saveSizes(connection, result.insertId, item.prices);
      return result.insertId;
    });
    res.status(201).json({ id: id });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') return res.status(409).json({ error: 'A menu item with this name already exists.' });
    throw error;
  }
});

app.put('/api/admin/menu/:id', requireLogin, requireAdmin, async (req, res) => {
  const item = readMenuItem(req.body);
  const problem = checkMenuItem(item);
  if (problem) return res.status(400).json({ error: problem });

  try {
    const found = await inTransaction(async connection => {
      const [result] = await connection.execute(
        `UPDATE menu_items SET CAT_ID = ?, MIT_NAME = ?, MIT_DESCRIPTION = ?, MIT_SUPPORTS_HOT = ?,
                               MIT_IS_AVAILABLE = ?, MIT_IS_FEATURED = ?, MIT_IMAGE_URL = ?
         WHERE MIT_ID = ?`,
        [item.categoryId, item.name, item.description, item.hot, item.available, item.featured, item.image, req.params.id]
      );
      if (result.affectedRows === 0) return false;
      await saveSizes(connection, req.params.id, item.prices);
      return true;
    });
    if (!found) return res.status(404).json({ error: 'Menu item not found.' });
    res.json({ message: 'Menu item updated.' });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') return res.status(409).json({ error: 'A menu item with this name already exists.' });
    throw error;
  }
});

// The Available and Featured switches in the table
app.patch('/api/admin/menu/:id', requireLogin, requireAdmin, async (req, res) => {
  const field = { available: 'MIT_IS_AVAILABLE', featured: 'MIT_IS_FEATURED' }[req.body.field];
  if (!field) return res.status(400).json({ error: 'Invalid field.' });

  const [result] = await pool.execute(
    `UPDATE menu_items SET ${field} = ? WHERE MIT_ID = ?`,
    [req.body.value ? 1 : 0, req.params.id]
  );
  if (result.affectedRows === 0) return res.status(404).json({ error: 'Menu item not found.' });
  res.json({ message: 'Menu item updated.' });
});

// Items that appear in past orders are set to unavailable instead of deleted
app.delete('/api/admin/menu/:id', requireLogin, requireAdmin, async (req, res) => {
  const [used] = await pool.execute(
    `SELECT 1 FROM order_items oi JOIN menu_item_sizes s ON s.MIS_ID = oi.MIS_ID
     WHERE s.MIT_ID = ? LIMIT 1`,
    [req.params.id]
  );
  if (used.length > 0) {
    await pool.execute('UPDATE menu_items SET MIT_IS_AVAILABLE = 0 WHERE MIT_ID = ?', [req.params.id]);
    return res.json({ message: 'This item is in past orders, so it was set to unavailable instead.' });
  }

  const [result] = await pool.execute('DELETE FROM menu_items WHERE MIT_ID = ?', [req.params.id]);
  if (result.affectedRows === 0) return res.status(404).json({ error: 'Menu item not found.' });
  res.json({ message: 'Menu item deleted.' });
});

// ---------- Add-ons ----------

app.get('/api/admin/addons', requireLogin, requireAdmin, async (req, res) => {
  const [rows] = await pool.query(
    'SELECT ADD_ID AS id, ADD_NAME AS name, ADD_PRICE AS price, ADD_IS_AVAILABLE AS available FROM addons ORDER BY ADD_ID'
  );
  rows.forEach(row => { row.available = Boolean(row.available); });
  res.json({ addons: rows });
});

function readAddon(body) {
  const addon = { name: clean(body.name), price: Number(body.price), available: body.available ? 1 : 0 };
  if (!addon.name || addon.name.length > 50 || !(addon.price >= 0)) {
    throw badRequest('Enter an add-on name of up to 50 characters and a valid price.');
  }
  return addon;
}

app.post('/api/admin/addons', requireLogin, requireAdmin, async (req, res) => {
  const addon = readAddon(req.body);
  try {
    const [result] = await pool.execute(
      'INSERT INTO addons (ADD_NAME, ADD_PRICE, ADD_IS_AVAILABLE) VALUES (?, ?, ?)',
      [addon.name, addon.price, addon.available]
    );
    res.status(201).json({ id: result.insertId });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') return res.status(409).json({ error: 'An add-on with this name already exists.' });
    throw error;
  }
});

app.put('/api/admin/addons/:id', requireLogin, requireAdmin, async (req, res) => {
  const addon = readAddon(req.body);
  try {
    const [result] = await pool.execute(
      'UPDATE addons SET ADD_NAME = ?, ADD_PRICE = ?, ADD_IS_AVAILABLE = ? WHERE ADD_ID = ?',
      [addon.name, addon.price, addon.available, req.params.id]
    );
    if (result.affectedRows === 0) return res.status(404).json({ error: 'Add-on not found.' });
    res.json({ message: 'Add-on updated.' });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') return res.status(409).json({ error: 'An add-on with this name already exists.' });
    throw error;
  }
});

// The Available switch in the table
app.patch('/api/admin/addons/:id', requireLogin, requireAdmin, async (req, res) => {
  const [result] = await pool.execute(
    'UPDATE addons SET ADD_IS_AVAILABLE = ? WHERE ADD_ID = ?',
    [req.body.value ? 1 : 0, req.params.id]
  );
  if (result.affectedRows === 0) return res.status(404).json({ error: 'Add-on not found.' });
  res.json({ message: 'Add-on updated.' });
});

// Add-ons used in past orders are set to unavailable instead of deleted
app.delete('/api/admin/addons/:id', requireLogin, requireAdmin, async (req, res) => {
  const [used] = await pool.execute('SELECT 1 FROM order_item_addons WHERE ADD_ID = ? LIMIT 1', [req.params.id]);
  if (used.length > 0) {
    await pool.execute('UPDATE addons SET ADD_IS_AVAILABLE = 0 WHERE ADD_ID = ?', [req.params.id]);
    return res.json({ message: 'This add-on is in past orders, so it was set to unavailable instead.' });
  }

  const [result] = await pool.execute('DELETE FROM addons WHERE ADD_ID = ?', [req.params.id]);
  if (result.affectedRows === 0) return res.status(404).json({ error: 'Add-on not found.' });
  res.json({ message: 'Add-on deleted.' });
});

// ---------- Categories ----------

app.get('/api/admin/categories', requireLogin, requireAdmin, async (req, res) => {
  const [rows] = await pool.query(
    `SELECT c.CAT_ID AS id, c.CAT_NAME AS name, c.CAT_SLUG AS slug, c.CAT_SORT_ORDER AS sortOrder,
            COUNT(m.MIT_ID) AS itemCount
     FROM categories c LEFT JOIN menu_items m ON m.CAT_ID = c.CAT_ID
     GROUP BY c.CAT_ID
     ORDER BY c.CAT_SORT_ORDER, c.CAT_NAME`
  );
  res.json({ categories: rows });
});

function readCategory(body) {
  const category = {
    name: clean(body.name),
    slug: slugify(body.slug || clean(body.name)).slice(0, 60),
    sortOrder: Number(body.sortOrder) || 0
  };
  if (!category.name || category.name.length > 50 || !category.slug) {
    throw badRequest('Enter a category name of up to 50 characters.');
  }
  return category;
}

app.post('/api/admin/categories', requireLogin, requireAdmin, async (req, res) => {
  const category = readCategory(req.body);
  try {
    const [result] = await pool.execute(
      'INSERT INTO categories (CAT_NAME, CAT_SLUG, CAT_SORT_ORDER) VALUES (?, ?, ?)',
      [category.name, category.slug, category.sortOrder]
    );
    res.status(201).json({ id: result.insertId });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') return res.status(409).json({ error: 'A category with this name or slug already exists.' });
    throw error;
  }
});

app.put('/api/admin/categories/:id', requireLogin, requireAdmin, async (req, res) => {
  const category = readCategory(req.body);
  try {
    const [result] = await pool.execute(
      'UPDATE categories SET CAT_NAME = ?, CAT_SLUG = ?, CAT_SORT_ORDER = ? WHERE CAT_ID = ?',
      [category.name, category.slug, category.sortOrder, req.params.id]
    );
    if (result.affectedRows === 0) return res.status(404).json({ error: 'Category not found.' });
    res.json({ message: 'Category updated.' });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') return res.status(409).json({ error: 'A category with this name or slug already exists.' });
    throw error;
  }
});

// A category that still has menu items cannot be deleted
app.delete('/api/admin/categories/:id', requireLogin, requireAdmin, async (req, res) => {
  try {
    const [result] = await pool.execute('DELETE FROM categories WHERE CAT_ID = ?', [req.params.id]);
    if (result.affectedRows === 0) return res.status(404).json({ error: 'Category not found.' });
    res.json({ message: 'Category deleted.' });
  } catch (error) {
    if (error.code === 'ER_ROW_IS_REFERENCED_2') {
      return res.status(409).json({ error: 'This category still has menu items, so it cannot be deleted.' });
    }
    throw error;
  }
});

// ---------- Gallery ----------

const GALLERY_FOLDER = path.join(__dirname, 'images', 'gallery');
const MAX_PHOTO_BYTES = 5 * 1024 * 1024;

// Saves an uploaded photo (sent as base64 text) into images/gallery
app.post('/api/admin/gallery', requireLogin, requireAdmin, async (req, res) => {
  const fileName = clean(req.body.fileName);
  const match = fileName.match(/\.(jpe?g|png|webp)$/i);
  if (!match) return res.status(400).json({ error: 'Photos must be JPEG, PNG, or WebP.' });

  const bytes = Buffer.from(clean(req.body.data), 'base64');
  if (bytes.length === 0 || bytes.length > MAX_PHOTO_BYTES) {
    return res.status(400).json({ error: 'Each photo must be 5 MB or smaller.' });
  }

  // A unique, safe file name, e.g. 1765200000000-latte.jpg
  const baseName = slugify(fileName.slice(0, -match[0].length)) || 'photo';
  const savedName = `${Date.now()}-${baseName}.${match[1].toLowerCase()}`;
  fs.mkdirSync(GALLERY_FOLDER, { recursive: true });
  fs.writeFileSync(path.join(GALLERY_FOLDER, savedName), bytes);

  const [result] = await pool.execute(
    'INSERT INTO gallery_images (GAL_IMAGE_URL, GAL_CAPTION) VALUES (?, NULL)',
    [`/images/gallery/${savedName}`]
  );
  res.status(201).json({ id: result.insertId });
});

app.put('/api/admin/gallery/:id', requireLogin, requireAdmin, async (req, res) => {
  const caption = clean(req.body.caption);
  if (caption.length > 250) return res.status(400).json({ error: 'Captions can be up to 250 characters.' });

  const [result] = await pool.execute(
    'UPDATE gallery_images SET GAL_CAPTION = ? WHERE GAL_ID = ?',
    [caption || null, req.params.id]
  );
  if (result.affectedRows === 0) return res.status(404).json({ error: 'Photo not found.' });
  res.json({ message: 'Caption saved.' });
});

app.delete('/api/admin/gallery/:id', requireLogin, requireAdmin, async (req, res) => {
  const [rows] = await pool.execute('SELECT GAL_IMAGE_URL FROM gallery_images WHERE GAL_ID = ?', [req.params.id]);
  if (rows.length === 0) return res.status(404).json({ error: 'Photo not found.' });

  await pool.execute('DELETE FROM gallery_images WHERE GAL_ID = ?', [req.params.id]);

  // Only files uploaded here are removed; menu photos used by the gallery stay
  const url = rows[0].GAL_IMAGE_URL;
  if (url.startsWith('/images/gallery/')) {
    fs.rmSync(path.join(GALLERY_FOLDER, path.basename(url)), { force: true });
  }
  res.json({ message: 'Photo removed.' });
});

// ---------- Site content ----------

const CONTENT_KEYS = ['about', 'mission', 'vision', 'audience', 'hours'];

app.put('/api/admin/content/:key', requireLogin, requireAdmin, async (req, res) => {
  const key = req.params.key;
  const value = clean(req.body.value);
  if (!CONTENT_KEYS.includes(key)) return res.status(404).json({ error: 'Unknown content.' });
  if (!value) return res.status(400).json({ error: 'The text cannot be empty.' });

  await pool.execute(
    'INSERT INTO site_contents (CNT_KEY, CNT_VALUE) VALUES (?, ?) ON DUPLICATE KEY UPDATE CNT_VALUE = VALUES(CNT_VALUE)',
    [key, value]
  );
  res.json({ message: 'Saved.' });
});

// =========================================================
// Errors
// =========================================================

app.use('/api', (req, res) => {
  res.status(404).json({ error: 'API route not found.' });
});

app.use((error, req, res, next) => {
  console.error(error);
  if (res.headersSent) return;

  if (error.code === 'ER_SIGNAL_EXCEPTION') {
    return res.status(400).json({ error: sqlRuleMessage(error) });
  }
  if (error.code === 'ER_DUP_ENTRY') {
    return res.status(409).json({ error: 'A record with these details already exists.' });
  }

  // Hide error details from visitors on the live site
  let message = error.message || 'A server error occurred.';
  if (process.env.NODE_ENV === 'production') message = 'A server error occurred.';
  res.status(error.status || 500).json({ error: message });
});

app.listen(PORT, () => console.log(`The 98 Brew running at http://localhost:${PORT}`));
