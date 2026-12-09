# The 98 Brew – Pickup Ordering Website

A website for The 98 Brew café (35 San Bernardo, Pasig). Customers can browse the menu, order drinks and food for pickup, track their orders, and leave reviews. The owner gets an admin dashboard to manage orders, the menu, blog posts, gallery photos, site text, messages and reviews.

- **Front end:** HTML, CSS, JavaScript, Bootstrap 5 (loaded from the internet)
- **Back end:** Node.js + Express (`server.js`)
- **Database:** MySQL / MariaDB (comes with XAMPP)

---

## What you need to install first

1. **XAMPP** – <https://www.apachefriends.org> (gives you MySQL and phpMyAdmin)
2. **Node.js (LTS version, 20 or newer)** – <https://nodejs.org> (this also installs `npm`)
3. **VS Code** (recommended) – <https://code.visualstudio.com>
4. An **internet connection** while using the site (Bootstrap styles and Google Maps load online)

To check Node.js is installed, open a terminal and run `node -v`. It should print a version like `v20.x` or higher.

---

## Setup (do this once)

### Step 1 – Put the project folder somewhere easy

Unzip the project, for example to `Downloads\the98Brew`. The folder should contain `server.js`, `package.json`, the `.html` files and an `images` folder.

### Step 2 – Start XAMPP

Open the **XAMPP Control Panel** and click **Start** next to **Apache** and **MySQL**. Both should turn green.
(MySQL is the database. Apache is only needed so phpMyAdmin opens in the next step.)

### Step 3 – Create the database in phpMyAdmin

1. Open <http://localhost/phpmyadmin> in your browser.
2. Click the **Import** tab at the top.
3. Import these **three files in this exact order**. For each one: click **Choose File**, pick the file from the project folder, scroll down, and click **Import** (or **Go**). Wait for the green success message before doing the next one.

   | Order | File | What it does |
   |---|---|---|
   | 1 | `the98brew_database_final-1.sql` | Creates the `the98brew` database, its 14 tables, rules, and demo data |
   | 2 | `add_food_menu.sql` | Adds the 18 Café Bites food items |
   | 3 | `add_photos.sql` | Links the menu photos and adds the 12 gallery photos |

4. On the left side you should now see a database named **`the98brew`**.

> ⚠️ File 1 **deletes and rebuilds** the database. Only run it again if you want to reset everything back to the demo data (all orders, accounts and reviews you made will be erased). If you do, run files 2 and 3 again after it.

### Step 4 – Create the `.env` settings file

The server reads its settings from a file named `.env` (it is not included because it contains passwords).

1. In the project folder, make a copy of **`.env.example`** and rename the copy to **`.env`**.
   - Easiest in VS Code: right-click `.env.example` → **Copy**, then right-click the empty area → **Paste**, then rename it to `.env`.
   - In Windows File Explorer, turn on **View → Show → File name extensions** first, so the file ends up as `.env` and not `.env.txt`.
2. Open `.env` and set it like this (for a normal XAMPP install the MySQL password is **empty**):

   ```env
   PORT=3000
   NODE_ENV=development
   DB_HOST=localhost
   DB_PORT=3306
   DB_USER=root
   DB_PASSWORD=
   DB_NAME=the98brew
   JWT_SECRET=type_any_random_text_here_that_is_at_least_32_characters
   ```

   - `DB_PASSWORD=` stays blank unless you set a MySQL password in XAMPP.
   - `JWT_SECRET` can be any random text, but it **must be at least 32 characters** or the server will not start.

### Step 5 – Install the Node.js packages

1. In VS Code, go to **File → Open Folder…** and open the project folder (the one containing `server.js`).
2. Open a terminal: **Terminal → New Terminal**.
3. Run:

   ```bash
   npm.cmd install
   ```

   This creates a `node_modules` folder. You only need to do this once.
   (On Mac/Linux, type `npm install` instead. On Windows, `npm.cmd` avoids the "running scripts is disabled" PowerShell error.)

---

## Running the website (every time)

1. Make sure **MySQL is started** in XAMPP.
2. In the VS Code terminal (inside the project folder), run:

   ```bash
   npm.cmd start
   ```

3. Wait for the message: `The 98 Brew running at http://localhost:3000`
4. Open **<http://localhost:3000>** in your browser.

To check that the database is connected, open <http://localhost:3000/api/health>. It should say `"database":"connected"`.

**To stop the server:** click the terminal and press **Ctrl + C**.

**After changing code:**
- Changed an `.html`, `style.css` or `script.js` file → just refresh the browser (Ctrl + F5).
- Changed `server.js` or `.env` → stop the server (Ctrl + C) and run `npm.cmd start` again.

---

## Demo accounts

Both demo accounts use the password **`password`**.

| Role | Email | What you can do |
|---|---|---|
| Admin (owner) | `admin@example.com` | Sign in, then open **Admin dashboard** in the menu bar (or go to `/admin.html`) |
| Customer | `customer@example.com` | Order for pickup, track orders in **My orders**, write reviews on the Home page |

You can also create new customer accounts with **Create account** on the Sign in page.

---

## Pages

| Page | File | Notes |
|---|---|---|
| Home | `index.html` | Best sellers, latest 3 reviews, map and directions |
| About | `about.html` | Story, mission, values, team |
| Menu | `menu.html` | All drinks and Café Bites, customize and add to bag |
| Gallery | `gallery.html` | Photos managed from the admin dashboard |
| Blog / News | `blog.html` | Posts managed from the admin dashboard |
| Contact | `contact.html` | Contact form, map, FAQs, social links |
| Cart / Checkout | `cart.html`, `checkout.html` | Sign-in required to place a pickup order |
| Order confirmation / My orders | `order-confirmation.html`, `orders.html` | Order number, status tracking, cancel while pending |
| Sign in / Create account | `login.html`, `signup.html` | |
| Admin dashboard | `admin.html` | Overview, Orders, Menu, Add-ons, Categories, Blog, Gallery, Site Content, Messages & Reviews |

---

## Project files

```
the98Brew/
├── server.js                         Express server: website files + all /api routes
├── script.js                         Browser code for every page (one setup function per page)
├── style.css                         Custom styles (on top of Bootstrap)
├── *.html                            The pages listed above
├── images/                           Logo placeholders, menu, food, team and hero photos
├── the98brew_database_final-1.sql    Database: tables, rules (triggers/procedures), demo data
├── add_food_menu.sql                 Café Bites food items (import after the main SQL)
├── add_photos.sql                    Menu photo paths + gallery rows (import last)
├── package.json / package-lock.json  List of Node.js packages
├── .env.example                      Template for your .env file
└── .gitignore                        Keeps node_modules and .env out of Git
```

Node.js packages used: `express`, `mysql2`, `bcryptjs` (password hashing), `jsonwebtoken` (login tokens), `dotenv` (reads `.env`), `helmet` (security headers), `express-rate-limit` (limits repeated login attempts).

---

## Troubleshooting

| Problem / error message | Fix |
|---|---|
| `'npm' is not recognized` or `'node' is not recognized` | Install Node.js, then **close and reopen VS Code** (or restart the PC). |
| `running scripts is disabled on this system` | Use `npm.cmd install` and `npm.cmd start` instead of `npm …`. |
| `Could not read package.json` / `Cannot find module` | The terminal is in the wrong folder. Use **File → Open Folder** on the folder that contains `server.js`, then open a new terminal. Or type `cd` followed by the folder path. |
| `Set JWT_SECRET to a random string of at least 32 characters` | Your `.env` is missing, misnamed (e.g. `.env.txt`), or `JWT_SECRET` is too short. See Step 4. |
| `/api/health` shows an error, or `ECONNREFUSED 127.0.0.1:3306` | MySQL is not running. Start it in the XAMPP Control Panel. |
| `Access denied for user 'root'@'localhost'` | The password in `.env` does not match your MySQL password. For default XAMPP leave `DB_PASSWORD=` empty. |
| `Unknown database 'the98brew'` | The database was not imported. Do Step 3. |
| Menu has no Café Bites, or photos are missing | Files 2 and 3 in Step 3 were not imported. Import `add_food_menu.sql`, then `add_photos.sql`. |
| `EADDRINUSE: address already in use :::3000` | The server is already running in another terminal. Close it (Ctrl + C) or change `PORT=3001` in `.env` and open `http://localhost:3001`. |
| Pages look plain / unstyled, map is blank | You are offline. Bootstrap and Google Maps need internet. |
| "Too many attempts" when signing in | Wait 15 minutes (sign-in is limited to 30 tries per 15 minutes). |
| Changes to `server.js` don't show up | Restart the server (Ctrl + C, then `npm.cmd start`). |
| Signed in but still see old data | Refresh with Ctrl + F5, or sign out and sign in again. |

---

## Notes for the team

- **Never share or upload `.env`** – it contains the database password and login secret. Each person makes their own from `.env.example`.
- **Don't send `node_modules`** – it is large and is recreated by `npm.cmd install`.
- Your orders, reviews and accounts live in **your own** database. Someone else running the project starts with the demo data. To share your exact data, export it in phpMyAdmin (select `the98brew` → **Export** → **Go**) and send that `.sql` file. The other person creates an empty database named `the98brew` (phpMyAdmin → **New**), selects it, and imports only that file instead of the three in Step 3.
- When pushing to Git, `.gitignore` already leaves out `.env` and `node_modules`.
