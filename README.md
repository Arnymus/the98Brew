# The 98 Brew: website with admin dashboard

Open `index.html` in a browser (or serve the folder with any static server). No build step.

## Demo accounts
| Role | Email | Password |
|---|---|---|
| Admin | admin@the98brew.com | Admin@98brew |
| Customer | create one on `signup.html` | 8 to 72 characters |

Admins cannot be created through sign-up (sign-up always makes a Customer).

## How it fits together
| File | Purpose |
|---|---|
| `js/store.js` | Shared data layer (localStorage "database"): menu, add-ons, categories, posts, gallery, site content, messages, subscribers, users. Seeded from the original site data. |
| `js/auth.js` | Sign in / sign up / 7-day session / 5-failed-logins-per-15-min limit |
| `admin.html`, `css/admin.css`, `js/admin.js` | Admin dashboard (Overview, Orders, Menu, Add-ons, Categories, Blog, Gallery, Site Content, Messages) |
| `js/content.js` | Fills Home best sellers, Blog, Gallery, About and hours from what the admin edits |
| `js/menu.js`, `js/checkout.js`, `js/script.js` | Existing pages, now reading the shared store and session |

Public pages and the dashboard read and write the same data, so an admin change shows on the site immediately.
Checkout requires a signed-in Customer; Admin-set order statuses show live on My Orders.

Data lives in the browser's localStorage. To move to MySQL, replace the `Store.load/save` calls
(and `Auth`) with API calls; the screens do not need to change.
