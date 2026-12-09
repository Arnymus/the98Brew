// =========================================================
// script.js - The 98 Brew (runs in the browser)
//
// 1. Backup data      5. Cart and checkout pages
// 2. Helpers          6. Orders pages
// 3. Header/footer    7. Forms, login and signup
// 4. Pages and menu   8. Admin dashboard
//
// Each page has a setup function. It does nothing if the
// page does not have the element it needs.
// =========================================================

// =========================================================
// 1. Backup data (shown while the database cannot be reached)
// =========================================================

const HOT_SURCHARGE = 10;
const FEATURED = ["Spanish Oat Latte", "Seasalt Matcha", "Oreo Frappe"];

const CONTENT = {
  about: "The owner of The 98 Brew was born in 1998. After graduating, her first job was as a barista at Starbucks, where she discovered her passion for coffee. That experience inspired her to open The 98 Brew and create a place of her own for the community.",
  mission: "To foster closeness and connection among people, as a gathering place during both happy moments and times of misunderstanding or conflict, to build meaningful relationships.",
  vision: "The café is a cozy lounge with yellow-toned lighting where people can study, socialize, or unwind. It sits in the middle of a basketball court near schools, with a view of children playing outside.",
  hours: "Monday–Friday: 4:00 PM–12:00 midnight\nSaturday–Sunday: 4:00 PM–1:00 AM"
};

// Name of the food category (it has no temperature and no add-ons)
const FOOD_CATEGORY = "Café Bites";

// Each category has a name, an image name, whether its drinks can be hot,
// and items written as [name, description, prices, picture (food only)]
const MENU = [
  { name: "Espresso Based", img: "espresso", hot: true, items: [
    ["Americano", "A satisfying americano to enjoy your way.", [89, 99]],
    ["Caramel Macchiato", "A satisfying caramel macchiato to enjoy your way.", [99, 115]],
    ["Spanish Oat Latte", "A smooth spanish oat latte made for a relaxed break.", [110, 125]],
    ["Brown Sugar Iced Shaken Espresso", "A satisfying brown sugar iced shaken espresso to enjoy your way.", [110, 125]],
    ["Dirty Matcha", "A refreshing drink centered on matcha flavor.", [115, 135]],
    ["Aèrocano", "A satisfying aèrocano to enjoy your way.", [99, 109]],
    ["Café Mocha", "A satisfying café mocha to enjoy your way.", [99, 115]],
    ["Cinnamon Latte", "A smooth cinnamon latte made for a relaxed break.", [110, 125]],
    ["Vanilla Iced Shaken Espresso", "A satisfying vanilla iced shaken espresso to enjoy your way.", [110, 125]],
    ["Chocnut Latte", "A smooth chocnut latte made for a relaxed break.", [115, 135]],
    ["Café Latte", "A smooth café latte made for a relaxed break.", [99, 109]],
    ["White Mocha", "A satisfying white mocha to enjoy your way.", [99, 115]],
    ["Salted Caramel", "A satisfying salted caramel to enjoy your way.", [110, 125]],
    ["Biscoff Latte", "A smooth biscoff latte made for a relaxed break.", [115, 135]],
    ["Coffee Jelly Latte", "A smooth coffee jelly latte made for a relaxed break.", [115, 135]]
  ]},
  { name: "Matcha Series", img: "matcha", hot: true, items: [
    ["Matcha Latte", "A smooth matcha latte made for a relaxed break.", [125]],
    ["Seasalt Matcha", "A refreshing drink centered on matcha flavor.", [125]],
    ["Strawberry Matcha", "A refreshing drink centered on matcha flavor.", [140]],
    ["Ube Matcha", "A refreshing drink centered on matcha flavor.", [140]]
  ]},
  { name: "Non-Coffee", img: "noncoffee", hot: true, items: [
    ["Strawberry Milk", "A satisfying strawberry milk to enjoy your way.", [100]],
    ["Blueberry Milk", "A satisfying blueberry milk to enjoy your way.", [100]],
    ["Ube Milk", "A satisfying ube milk to enjoy your way.", [110]],
    ["Hot Chocolate", "A satisfying hot chocolate to enjoy your way.", [110]],
    ["Hot White Chocolate", "A satisfying hot white chocolate to enjoy your way.", [110]],
    ["Oreo Luxe", "A satisfying oreo luxe to enjoy your way.", [110]],
    ["Milo Supreme", "A satisfying milo supreme to enjoy your way.", [110]],
    ["Chocnut Supreme", "A satisfying chocnut supreme to enjoy your way.", [120]]
  ]},
  { name: "Frappuccino / Blended", img: "frappe", hot: false, items: [
    ["Mocha Frappe", "A cold, blended mocha frappe treat.", [140]],
    ["Vanilla Frappe", "A cold, blended vanilla frappe treat.", [140]],
    ["Caramel Frappe", "A cold, blended caramel frappe treat.", [140]],
    ["Oreo Frappe", "A cold, blended oreo frappe treat.", [140]],
    ["Chocolate Chip Cream", "A cold, blended chocolate chip cream treat.", [170]],
    ["Java Chip Frappe", "A cold, blended java chip frappe treat.", [170]],
    ["Strawberry Frappe", "A cold, blended strawberry frappe treat.", [170]],
    ["Matcha Frappe", "A cold, blended matcha frappe treat.", [170]],
    ["Biscoff Frappe", "A cold, blended biscoff frappe treat.", [170]],
    ["Ube Frappe", "A cold, blended ube frappe treat.", [170]]
  ]},
  { name: "Lemonade", img: "lemonade", hot: false, items: [
    ["Original Lemonade", "A bright, refreshing original lemonade.", [89]],
    ["Lychee Lemonade", "A bright, refreshing lychee lemonade.", [89]],
    ["Strawberry Lemonade", "A bright, refreshing strawberry lemonade.", [89]],
    ["Blueberry Lemonade", "A bright, refreshing blueberry lemonade.", [89]],
    ["Passionfruit Lemonade", "A bright, refreshing passionfruit lemonade.", [89]]
  ]},
  { name: FOOD_CATEGORY, img: "food", hot: false, items: [
    ["Mini Donuts 3pcs", "Three mini donuts with chocolate drizzle and marshmallows.", [30], "/images/food/mini-donuts.jpg"],
    ["Mini Donuts 6pcs", "Six mini donuts with chocolate drizzle and marshmallows.", [50], "/images/food/mini-donuts.jpg"],
    ["Waffles", "A sweet waffle with toppings.", [75], "/images/food/waffles.jpg"],
    ["Twister Fries Solo", "A solo serving of twister fries.", [65], "/images/food/twister-fries.jpg"],
    ["Twister Fries Double", "A double serving of twister fries.", [130], "/images/food/twister-fries.jpg"],
    ["Mojos Solo", "A solo serving of crispy potato mojos.", [65], "/images/food/mojos.jpg"],
    ["Mojos Double", "A double serving of crispy potato mojos.", [130], "/images/food/mojos.jpg"],
    ["Chicken Nuggets", "Crispy chicken nuggets with dipping sauce.", [80], "/images/food/chicken-nuggets.jpg"],
    ["New Yorker Hotdog Sandwich", "A loaded hotdog sandwich.", [75], "/images/food/hotdog-sandwich.jpg"],
    ["Nachos Solo", "A solo serving of loaded nachos.", [90], "/images/food/nachos.jpg"],
    ["Nachos Double", "A double serving of loaded nachos.", [180], "/images/food/nachos.jpg"],
    ["Soft Tacos Solo", "A solo serving of soft tacos.", [120], "/images/food/soft-tacos.jpg"],
    ["Soft Tacos Double", "A double serving of soft tacos.", [240], "/images/food/soft-tacos.jpg"],
    ["Cheesy Canton", "Pancit canton with cheese.", [60], "/images/food/cheesy-canton.jpg"],
    ["98 Cheesy Canton", "Cheesy canton with egg and spam.", [98], "/images/food/98-cheesy-canton.jpg"],
    ["Baked Macaroni", "Baked macaroni pasta.", [150], "/images/food/baked-macaroni.jpg"],
    ["Creamy White Sauce", "Pasta in a creamy white sauce.", [170], "/images/food/creamy-white-sauce.jpg"],
    ["Penne Pesto", "Penne pasta with pesto.", [190], "/images/food/penne-pesto.jpg"]
  ]}
];

let ADDONS = [
  { name: "Espresso Shot", price: 25 },
  { name: "Syrup", price: 15 },
  { name: "Sub-oat", price: 50 },
  { name: "Whipped Cream", price: 25 },
  { name: "Heavy Cream", price: 20 }
];

let POSTS = [
  { id: 1, title: "Welcome to The 98 Brew online", excerpt: "Watch this space for new drinks, food items, and café promos.", body: "Watch this space for new drinks, food items, and café promos. Pickup ordering is now open every day from 4:00 PM. Follow our Facebook and Instagram pages for the latest news.", date: "2026-01-10", image: "images/blog-01.svg" },
  { id: 2, title: "New drinks and café updates", excerpt: "Follow upcoming drink releases and seasonal updates.", body: "Follow upcoming drink releases and seasonal updates. Pickup ordering is now open every day from 4:00 PM. Follow our Facebook and Instagram pages for the latest news.", date: "2026-01-11", image: "images/blog-02.svg" },
  { id: 3, title: "Food and promo announcements", excerpt: "See the latest food additions and special promotions.", body: "See the latest food additions and special promotions. Pickup ordering is now open every day from 4:00 PM. Follow our Facebook and Instagram pages for the latest news.", date: "2026-01-12", image: "images/blog-03.svg" }
];

const FAQS = [
  ["What are your hours?", "Monday–Friday: 4:00 PM–12:00 midnight. Saturday–Sunday: 4:00 PM–1:00 AM."],
  ["How does pickup work?", "Place a pickup order, choose a date and time, then pay at the store when you collect it."],
  ["What sizes are available?", "Most drinks come in Tall and Grande. The menu shows both prices."],
  ["Can drinks be hot?", "Espresso, matcha and non-coffee drinks can be hot or iced. Blended drinks and lemonades are iced."],
  ["What add-ons are offered?", "Pick add-ons such as an extra espresso shot when you customize a drink."],
  ["Do you have Wi-Fi?", "Please ask our baristas at the counter."],
  ["How can I reach the shop?", "Visit 35 San Bernardo, Pasig, 1601 Metro Manila, or message us on Facebook or Instagram."]
];

// One flat list of drinks and food. It is replaced by the database menu in loadMenu().
let ITEMS = [];
for (const category of MENU) {
  for (const [name, desc, prices, picture] of category.items) {
    ITEMS.push({
      name: name,
      desc: desc,
      prices: prices,
      catName: category.name,
      img: picture || `images/${category.img}.svg`,
      hot: category.hot
    });
  }
}

// =========================================================
// 2. Helpers
// =========================================================

// Get an element by its id, or the value typed in it
function byId(id) {
  return document.getElementById(id);
}

function valueOf(id) {
  return byId(id).value.trim();
}

// Makes text safe to put inside HTML
function esc(text) {
  return String(text ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function peso(number) {
  return "₱" + Number(number).toLocaleString("en-PH");
}

function formatDate(text) {
  const date = new Date(text);
  if (isNaN(date)) return "";
  return date.toLocaleDateString("en-PH", { year: "numeric", month: "short", day: "numeric" });
}

// Small popup message at the bottom of the screen
function toast(text) {
  const box = document.createElement("div");
  box.className = "brew-toast shadow";
  box.textContent = text;
  document.body.appendChild(box);
  setTimeout(() => box.remove(), 1800);
}

// Green or red message under a form
function setMessage(element, text, success) {
  element.className = "form-msg small mt-2 mb-0 text-center " + (success ? "text-success" : "text-danger");
  element.textContent = text;
}

// The only function that talks to the server (see server.js for the routes)
async function api(path, method = "GET", body) {
  const headers = { "Content-Type": "application/json" };
  const token = localStorage.getItem("token98");
  if (token) headers.Authorization = `Bearer ${token}`;

  const response = await fetch("/api" + path, {
    method: method,
    headers: headers,
    body: body ? JSON.stringify(body) : undefined
  });
  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.error || "Something went wrong. Please try again.");
  }
  return data;
}

// Get the menu and add-ons from MySQL. If it fails, the backup data stays.
async function loadMenu() {
  try {
    const { categories, addons } = await api("/menu");
    const items = [];
    for (const category of categories) {
      for (const item of category.items) {
        items.push({
          name: item.name,
          desc: item.desc,
          prices: item.sizes.map(size => size.price),
          catName: category.name,
          img: item.img,
          hot: item.hot
        });
      }
    }
    ITEMS = items;
    ADDONS = addons;
  } catch (error) {
    // keep the backup menu
  }
}

// Pages wait for this before showing the menu
const menuLoaded = loadMenu();

// ---------- Cart (saved in the browser) ----------

function getCart() {
  return JSON.parse(localStorage.getItem("cart98") || "[]");
}

function saveCart(cart) {
  localStorage.setItem("cart98", JSON.stringify(cart));
  updateBagCount();
}

function updateBagCount() {
  const badge = byId("bag-count");
  if (badge) badge.textContent = countItems(getCart());
}

function countItems(cart) {
  return cart.reduce((sum, item) => sum + item.qty, 0);
}

function cartTotal(cart) {
  return cart.reduce((sum, item) => sum + item.unit * item.qty, 0);
}

// ---------- Login session ----------

// The logged in user ({id, name, email, role}), or null
function getSession() {
  try {
    return JSON.parse(localStorage.getItem("session98") || "null");
  } catch (error) {
    return null;
  }
}

function signOut(nextPage) {
  localStorage.removeItem("session98");
  localStorage.removeItem("token98");
  location.href = nextPage;
}

// =========================================================
// 3. Shared header and footer
// =========================================================

function setupHeader() {
  const header = byId("site-header");
  if (!header) return;

  const user = getSession();
  const currentPage = location.pathname.split("/").pop() || "index.html";

  const links = [
    ["index.html", "Home"], ["about.html", "About"], ["menu.html", "Menu"],
    ["gallery.html", "Gallery"], ["blog.html", "Blog / News"], ["contact.html", "Contact"]
  ];
  if (user && user.role === "admin") links.push(["admin.html", "Admin dashboard"]);
  else if (user) links.push(["orders.html", "My orders"]);

  const linksHtml = links.map(([href, label]) =>
    `<li class="nav-item"><a class="nav-link${href === currentPage ? " active" : ""}" href="${href}">${label}</a></li>`
  ).join("");

  const authHtml = user
    ? `<a class="btn-signin-nav" href="#" id="sign-out">Sign out (${esc(user.name.split(" ")[0])})</a>`
    : `<a class="btn-signin-nav" href="login.html">Sign in</a>`;

  header.innerHTML = `
    <div class="bg-topbar text-center py-1 px-2">Open from 4:00 PM · Late-night coffee every day</div>
    <nav class="navbar navbar-expand-md navbar-dark sticky-top bg-brown py-3">
      <div class="container">
        <a class="navbar-brand logo fs-4 text-white" href="index.html">the <span class="text-gold">98</span> BREW</a>
        <div class="d-flex align-items-center gap-3 order-md-3">
          <a class="bag-link" href="cart.html" aria-label="Shopping bag">Bag<span class="bag-badge" id="bag-count">0</span></a>
          ${authHtml}
          <button class="navbar-toggler border-0" type="button" data-bs-toggle="collapse" data-bs-target="#mainNav">
            <span class="navbar-toggler-icon"></span>
          </button>
        </div>
        <div class="collapse navbar-collapse order-md-2" id="mainNav">
          <ul class="navbar-nav ms-auto me-md-3 gap-md-1">${linksHtml}</ul>
        </div>
      </div>
    </nav>
  `;

  updateBagCount();

  if (user) {
    byId("sign-out").addEventListener("click", event => {
      event.preventDefault();
      signOut("index.html");
    });
  }
}

function setupFooter() {
  const footer = byId("site-footer");
  if (!footer) return;

  // Each line looks like "Monday–Friday: 4:00 PM–12:00 midnight"
  const hoursHtml = CONTENT.hours.split("\n").map(line => {
    const colon = line.indexOf(":");
    const day = line.slice(0, colon);
    const time = line.slice(colon + 1);
    return `<p class="mb-1 small"><strong class="text-white">${esc(day)}:</strong>${esc(time)}</p>`;
  }).join("");

  footer.innerHTML = `
    <footer class="site-footer bg-brown-dark text-cream-muted py-5 mt-auto">
      <div class="container py-2">
        <div class="row g-4">
          <div class="col-12 col-md-5">
            <p class="logo fs-4 text-gold mb-2">the 98 BREW</p>
            <p class="small mb-2">Your afternoon-to-night coffee spot in San Bernardo.</p>
            <p class="small mb-0" style="color: #9e8e7e;">School project for ICS2608, UST CICS.</p>
          </div>
          <div class="col-12 col-md-3">
            <h3 class="h6 fw-bold text-white mb-2">Explore</h3>
            <ul class="list-unstyled small mb-0">
              <li class="mb-1"><a href="about.html">About</a></li>
              <li class="mb-1"><a href="menu.html">Menu</a></li>
              <li class="mb-1"><a href="gallery.html">Gallery</a></li>
              <li class="mb-1"><a href="blog.html">Blog / News</a></li>
              <li><a href="contact.html">Contact</a></li>
            </ul>
          </div>
          <div class="col-12 col-md-4">
            <h3 class="h6 fw-bold text-white mb-2">Visit</h3>
            <p class="small mb-2">35 San Bernardo, Pasig,<br>1601 Metro Manila</p>
            ${hoursHtml}
            <div class="mt-2 small">
              <a href="https://www.facebook.com/the98brew" target="_blank" rel="noopener">Facebook</a> ·
              <a href="https://www.instagram.com/the98brew" target="_blank" rel="noopener">Instagram</a>
            </div>
          </div>
        </div>
      </div>
    </footer>
  `;
}

// =========================================================
// 4. Pages: about text, best sellers, blog, gallery, FAQ, menu
// =========================================================

// Fills every element that has a data-content attribute
async function setupPageContent() {
  let content = CONTENT;
  try {
    content = (await api("/content")).content;
  } catch (error) {
    // keep the backup text
  }

  document.querySelectorAll("[data-content]").forEach(element => {
    const text = content[element.dataset.content];
    if (text) element.innerHTML = esc(text).replace(/\n/g, "<br>");
  });
}

function priceText(item) {
  if (item.prices[0] === 0) return "Details coming soon";
  return item.prices.map(peso).join(" / ");
}

// Best sellers on the home page
async function setupFeatured() {
  const box = byId("featured");
  if (!box) return;

  await menuLoaded;
  const featured = ITEMS.filter(item => FEATURED.includes(item.name));

  box.innerHTML = featured.map(item => `
    <div class="col">
      <article class="brew-card product-card h-100 overflow-hidden d-flex flex-column">
        <img src="${esc(item.img)}" alt="${esc(item.name)}">
        <div class="p-3 p-md-4 d-flex flex-column flex-grow-1">
          <span class="badge-sand align-self-start mb-2">Best seller</span>
          <h3 class="h5 fw-bold">${esc(item.name)}</h3>
          <p class="text-muted-custom small flex-grow-1">${esc(item.desc)}</p>
          <div class="d-flex justify-content-between align-items-center mt-2">
            <strong class="text-brown">${priceText(item)}</strong>
            <a class="btn btn-brew btn-sm px-3" href="menu.html">View Menu</a>
          </div>
        </div>
      </article>
    </div>
  `).join("");
}

// ---------- Customer reviews (home page) ----------

// 4 -> "★★★★☆"
function starsText(rating) {
  return "★".repeat(rating) + "☆".repeat(5 - rating);
}

// "2026-12-08T12:54:49.000Z" -> "Dec 8, 2026"
function shortDate(value) {
  return new Date(value).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

// Shows the 3 newest reviews. If there are none, the "No reviews yet" box stays.
async function loadReviews() {
  let reviews = [];
  try {
    reviews = (await api("/reviews")).reviews;
  } catch (error) {
    return;
  }
  if (reviews.length === 0) return;

  byId("reviews").innerHTML = reviews.map(review => `
    <div class="col">
      <article class="brew-card p-4 h-100 d-flex flex-column">
        <div class="text-tan fs-5 mb-2" aria-label="${review.rating} out of 5 stars">${starsText(review.rating)}</div>
        <p class="flex-grow-1 mb-3">“${esc(review.comment)}”</p>
        <p class="small mb-0"><strong class="text-brown">${esc(review.name)}</strong>
          <span class="text-muted-custom">· ${shortDate(review.createdAt)}</span></p>
      </article>
    </div>
  `).join("");
}

function setupReviews() {
  if (!byId("reviews")) return;
  loadReviews();

  // Visitors keep the sign-in link. Admins cannot post reviews.
  const user = getSession();
  const box = byId("review-box");
  if (!user) return;
  if (user.role !== "customer") {
    box.innerHTML = "";
    return;
  }

  const options = [5, 4, 3, 2, 1].map(n => `<option value="${n}">${starsText(n)} (${n})</option>`).join("");
  box.className = "brew-card p-4 mx-auto";
  box.style.maxWidth = "560px";
  box.innerHTML = `
    <form id="review-form" novalidate>
      <h3 class="h5 fw-bold mb-3">Write a review</h3>
      <div class="mb-3"><label for="r-rating" class="form-label small fw-semibold">Rating</label>
        <select class="form-select" id="r-rating">${options}</select></div>
      <div class="mb-3"><label for="r-comment" class="form-label small fw-semibold">Your review</label>
        <textarea class="form-control" id="r-comment" rows="3" maxlength="1000" placeholder="Tell us about your visit (at least 10 characters)"></textarea></div>
      <button class="btn btn-brew" type="submit">Post review</button>
      <p class="form-msg small mb-0 mt-2"></p>
    </form>`;

  byId("review-form").addEventListener("submit", async event => {
    event.preventDefault();
    const form = event.target;
    const message = form.querySelector(".form-msg");
    const comment = valueOf("r-comment");

    if (comment.length < 10) {
      setMessage(message, "Your review must have at least 10 characters.", false);
      return;
    }
    try {
      await api("/reviews", "POST", { rating: Number(byId("r-rating").value), comment });
      setMessage(message, "Thanks! Your review was posted.", true);
      form.reset();
      loadReviews();
    } catch (error) {
      setMessage(message, error.message, false);
    }
  });
}

// ---------- Blog ----------

function setupBlog() {
  const grid = byId("blog-grid");
  if (!grid) return;

  async function showPosts() {
    try {
      POSTS = (await api("/posts")).posts;
    } catch (error) {
      grid.innerHTML = `<p class="text-muted-custom">Unable to load posts. Please try again later.</p>`;
      return;
    }

    grid.innerHTML = POSTS.map(post => `
      <div class="col">
        <article class="brew-card overflow-hidden h-100 d-flex flex-column">
          <img src="${esc(post.image || "images/blog-01.svg")}" alt="${esc(post.title)}" class="w-100" style="aspect-ratio: 3/2; object-fit: cover;">
          <div class="p-3 p-md-4 d-flex flex-column flex-grow-1">
            <span class="badge-sand align-self-start mb-2">Announcement</span>
            <h3 class="h5 fw-bold">${esc(post.title)}</h3>
            <p class="text-muted-custom small flex-grow-1">${esc(post.excerpt)}</p>
            <a href="#" class="small fw-semibold text-brown text-decoration-underline align-self-start" data-post="${post.id}">Read post →</a>
          </div>
        </article>
      </div>
    `).join("");
  }

  // "Read post" opens the post in a popup
  grid.addEventListener("click", event => {
    const link = event.target.closest("[data-post]");
    if (!link) return;
    event.preventDefault();

    const post = POSTS.find(p => p.id === Number(link.dataset.post));
    if (!post) return;

    const socialHtml = post.socialLink
      ? `<p><a href="${esc(post.socialLink)}" target="_blank" rel="noopener">Follow the update</a></p>`
      : "";

    byId("pm-date").textContent = formatDate(post.publishedAt || post.date);
    byId("pm-body").innerHTML = `
      <h2 class="h3 fw-bold mb-3">${esc(post.title)}</h2>
      <img src="${esc(post.image || "images/blog-01.svg")}" alt="" class="img-fluid rounded-3 mb-3 w-100">
      <p>${esc(post.body)}</p>${socialHtml}
    `;
    new bootstrap.Modal(byId("postModal")).show();
  });

  showPosts();
}

// ---------- Gallery and FAQ ----------

async function setupGallery() {
  const grid = byId("gallery-grid");
  if (!grid) return;

  let images = [];
  try {
    images = (await api("/gallery")).images;
  } catch (error) {
    // show the placeholder pictures below
  }

  if (images.length > 0) {
    grid.innerHTML = images.map(photo => {
      const caption = photo.caption ? `<figcaption>${esc(photo.caption)}</figcaption>` : "";
      return `<figure><img src="${esc(photo.image)}" alt="${esc(photo.caption || "The 98 Brew gallery photo")}" loading="lazy">${caption}</figure>`;
    }).join("");
    return;
  }

  // No photos yet: show the 8 placeholders
  let html = "";
  for (let i = 1; i <= 8; i++) {
    html += `<img src="images/gallery-0${i}.svg" alt="Gallery photo ${i}" loading="lazy">`;
  }
  grid.innerHTML = html;
}

function setupFaq() {
  const box = byId("faq");
  if (!box) return;

  box.innerHTML = FAQS.map(([question, answer], i) => `
    <div class="accordion-item bg-transparent border-bottom" style="border-color: #d5cab9 !important;">
      <h3 class="accordion-header">
        <button class="accordion-button collapsed bg-transparent fw-semibold text-brown px-0" type="button" data-bs-toggle="collapse" data-bs-target="#faq-${i}">${question}</button>
      </h3>
      <div id="faq-${i}" class="accordion-collapse collapse" data-bs-parent="#faq">
        <div class="accordion-body px-0 pt-0 text-muted-custom small">${answer}</div>
      </div>
    </div>
  `).join("");
}

// ---------- Menu page: tabs, search and the customize popup ----------

function setupMenuPage() {
  const grid = byId("products");
  if (!grid) return;

  const tabs = byId("tabs");
  const search = byId("search");
  const form = byId("m-form");
  const sizeSelect = byId("m-size");
  const tempSelect = byId("m-temp");
  const addonBox = byId("m-addons");
  const qtyInput = byId("m-qty");
  const popup = new bootstrap.Modal(byId("itemModal"));

  let activeCategory = MENU[0].name;
  let selected = null; // the item being customized

  tabs.innerHTML = MENU.map(category =>
    `<li class="nav-item"><button class="nav-link" type="button">${esc(category.name)}</button></li>`
  ).join("");

  // Shows the active category, or the search results
  function showMenu() {
    const searchText = search.value.trim().toLowerCase();
    const list = ITEMS.filter(item => {
      if (searchText) return item.name.toLowerCase().includes(searchText);
      return item.catName === activeCategory;
    });

    tabs.querySelectorAll("button").forEach(button => {
      button.classList.toggle("active", !searchText && button.textContent === activeCategory);
    });

    if (list.length === 0) {
      grid.innerHTML = `<div class="col-12"><p class="text-muted-custom">No drinks found.</p></div>`;
      return;
    }

    grid.innerHTML = list.map(item => {
      const button = item.prices[0] === 0
        ? ""
        : `<button class="btn btn-brew btn-sm px-3" data-customize="${ITEMS.indexOf(item)}">Customize</button>`;

      return `
        <div class="col">
          <article class="brew-card product-card h-100 overflow-hidden d-flex flex-column">
            <img src="${esc(item.img)}" alt="${esc(item.name)}" loading="lazy">
            <div class="p-3 p-md-4 d-flex flex-column flex-grow-1">
              <span class="badge-sand align-self-start mb-2">${esc(item.catName)}</span>
              <h3 class="h5 fw-bold">${esc(item.name)}</h3>
              <p class="text-muted-custom small flex-grow-1">${esc(item.desc)}</p>
              <div class="d-flex justify-content-between align-items-center mt-2">
                <strong class="text-brown">${priceText(item)}</strong>
                ${button}
              </div>
            </div>
          </article>
        </div>
      `;
    }).join("");
  }

  // The add-ons that are ticked in the popup
  function checkedAddons() {
    return [...addonBox.querySelectorAll("input:checked")].map(box => ADDONS[box.value]);
  }

  function quantity() {
    return Math.max(1, Number(qtyInput.value) || 1);
  }

  // Price of one: size price + add-ons + hot surcharge
  function unitPrice() {
    let price = selected.prices[Number(sizeSelect.value)];
    for (const addon of checkedAddons()) {
      price += addon.price;
    }
    if (tempSelect.value === "Hot") price += HOT_SURCHARGE;
    return price;
  }

  function updateTotal() {
    byId("m-total").textContent = peso(unitPrice() * quantity());
  }

  function openPopup(item) {
    selected = item;
    byId("m-name").textContent = item.name;

    if (item.prices.length > 1) {
      sizeSelect.innerHTML = `<option value="0">Tall (${peso(item.prices[0])})</option><option value="1">Grande (${peso(item.prices[1])})</option>`;
    } else {
      sizeSelect.innerHTML = `<option value="0">Regular (${peso(item.prices[0])})</option>`;
    }

    const isFood = item.catName === FOOD_CATEGORY;
    if (isFood) tempSelect.innerHTML = `<option value="">Not applicable</option>`;
    else if (!item.hot) tempSelect.innerHTML = `<option value="Iced">Iced</option>`;
    else if (item.name.startsWith("Hot")) tempSelect.innerHTML = `<option>Hot</option><option>Iced</option>`;
    else tempSelect.innerHTML = `<option>Iced</option><option>Hot</option>`;
    tempSelect.disabled = isFood;

    // The add-ons are for drinks only
    addonBox.hidden = isFood;
    const choices = isFood ? [] : ADDONS;

    addonBox.innerHTML = `<legend class="form-label small fw-semibold mb-2">Add-ons</legend>` +
      choices.map((addon, i) => `
        <div class="form-check mb-1">
          <input class="form-check-input" type="checkbox" id="ao-${i}" value="${i}">
          <label class="form-check-label small" for="ao-${i}">${esc(addon.name)} (+${peso(addon.price)})</label>
        </div>
      `).join("");

    qtyInput.value = 1;
    updateTotal();
    popup.show();
  }

  function addToCart() {
    const addons = checkedAddons().map(addon => addon.name);
    let size = "regular";
    if (selected.prices.length > 1) size = sizeSelect.value === "0" ? "tall" : "grande";
    const temp = tempSelect.value.toLowerCase();

    // The same drink with the same options has the same key, so only its quantity goes up
    const key = [selected.name, size, temp, addons.join("+")].join("|");
    const cart = getCart();
    const existing = cart.find(item => item.key === key);

    if (existing) {
      existing.qty += quantity();
    } else {
      cart.push({
        key: key,
        name: selected.name,
        img: selected.img,
        size: size,
        temp: temp,
        addons: addons,
        qty: quantity(),
        unit: unitPrice()
      });
    }

    saveCart(cart);
    popup.hide();
    toast("Added to cart");
  }

  tabs.addEventListener("click", event => {
    if (event.target.tagName !== "BUTTON") return;
    activeCategory = event.target.textContent;
    search.value = "";
    showMenu();
  });

  search.addEventListener("input", showMenu);

  grid.addEventListener("click", event => {
    const button = event.target.closest("[data-customize]");
    if (button) openPopup(ITEMS[Number(button.dataset.customize)]);
  });

  form.addEventListener("input", updateTotal);
  form.addEventListener("submit", event => {
    event.preventDefault();
    addToCart();
  });

  menuLoaded.then(showMenu);
}

// =========================================================
// 5. Cart and checkout pages
// =========================================================

function setupCartPage() {
  const box = byId("cart-items");
  if (!box) return;

  const mainButton = byId("cart-cta");
  const roundButtonStyle = "width:24px;height:24px;padding:0;line-height:1;";

  function drawCart() {
    const cart = getCart();
    byId("cart-total").textContent = peso(cartTotal(cart));

    if (cart.length === 0) {
      box.innerHTML = `
        <div class="dashed-box p-5 text-center d-flex flex-column align-items-center justify-content-center" style="min-height: 220px;">
          <h2 class="h3 fw-bold mb-3">Your cart is empty</h2>
          <a class="btn btn-brew" href="menu.html">Browse menu</a>
        </div>`;
      mainButton.textContent = "View menu";
      mainButton.href = "menu.html";
      return;
    }

    box.innerHTML = cart.map((item, i) => {
      const addons = item.addons.length ? " · " + esc(item.addons.join(", ")) : "";

      return `
        <div class="border-bottom pb-3 mb-3 d-flex justify-content-between align-items-start gap-3">
          <div class="d-flex gap-3 align-items-center">
            <img src="${esc(item.img)}" alt="${esc(item.name)}" class="rounded-3" style="width: 64px; height: 64px; object-fit: cover;">
            <div>
              <h3 class="h5 fw-bold mb-1">${esc(item.name)}</h3>
              <small class="text-muted-custom d-block">${esc(item.size)}${item.temp ? " · " + esc(item.temp) : ""}${addons}</small>
              <div class="d-inline-flex align-items-center gap-2 mt-1">
                <small class="text-muted-custom">Qty ${item.qty}</small>
                <button class="btn btn-sm btn-outline-secondary rounded-circle" style="${roundButtonStyle}" data-dec="${i}">−</button>
                <button class="btn btn-sm btn-outline-secondary rounded-circle" style="${roundButtonStyle}" data-inc="${i}">+</button>
              </div>
            </div>
          </div>
          <div class="text-end">
            <strong class="d-block text-brown">${peso(item.unit * item.qty)}</strong>
            <button class="btn btn-link text-brown p-0 small fw-semibold text-decoration-none mt-1" data-rm="${i}">Remove</button>
          </div>
        </div>
      `;
    }).join("");

    mainButton.textContent = "Continue to checkout";
    mainButton.href = "checkout.html";
  }

  // The −, + and Remove buttons
  box.addEventListener("click", event => {
    const { inc, dec, rm } = event.target.dataset;
    const cart = getCart();

    if (inc !== undefined) cart[inc].qty++;
    else if (dec !== undefined) cart[dec].qty = Math.max(1, cart[dec].qty - 1);
    else if (rm !== undefined) cart.splice(rm, 1);
    else return;

    saveCart(cart);
    drawCart();
  });

  drawCart();
}

// One line in the checkout summary or in an order.
// priceTag is "strong" (bold) or "span" (normal).
function orderLineHtml(item, addonText, priceTag) {
  const addons = addonText
    ? `<small class="d-block text-muted-custom">Add-ons: ${esc(addonText)}</small>`
    : "";

  return `
    <div class="d-flex justify-content-between py-1 small">
      <span>${item.qty}× ${esc(item.name)} <span class="text-muted-custom">${esc(item.size)} ${esc(item.temp)}</span>${addons}</span>
      <${priceTag}>${peso(item.unit * item.qty)}</${priceTag}>
    </div>
  `;
}

function setupCheckoutPage() {
  const form = byId("checkout-form");
  if (!form) return;

  if (!getSession()) {
    location.href = "login.html?next=checkout.html";
    return;
  }
  const cart = getCart();
  if (cart.length === 0) {
    location.href = "cart.html";
    return;
  }

  byId("co-count").textContent = countItems(cart) + " item(s)";
  byId("co-items").innerHTML = cart.map(item => orderLineHtml(item, item.addons.join(", "), "strong")).join("");
  byId("co-total").textContent = peso(cartTotal(cart));

  form.addEventListener("submit", async event => {
    event.preventDefault();
    const errorText = byId("co-error");
    const date = byId("pickup-date").value;
    const time = byId("pickup-time").value;

    if (!date || !time) {
      errorText.textContent = "Choose a pickup date and time.";
      return;
    }

    try {
      const { order } = await api("/orders", "POST", {
        items: cart,
        date: date,
        time: time,
        payment: form.payment.value,
        notes: valueOf("notes")
      });
      localStorage.setItem("last98", order.number);
      saveCart([]);
      location.href = "order-confirmation.html";
    } catch (error) {
      errorText.textContent = error.message;
    }
  });
}

// =========================================================
// 6. Order confirmation and "My orders" pages
// =========================================================

async function setupConfirmationPage() {
  const box = byId("confirm-box");
  if (!box) return;

  const steps = ["pending", "preparing", "ready", "completed"];
  const orderNumber = localStorage.getItem("last98");

  function showNoOrder() {
    box.innerHTML = `<h1 class="fw-bold mb-3">No recent order</h1><a class="btn btn-brew" href="menu.html">Start an order</a>`;
  }

  if (!orderNumber) {
    showNoOrder();
    return;
  }

  try {
    const { order } = await api("/orders/" + encodeURIComponent(orderNumber));
    byId("order-number").textContent = order.number;
    byId("pay-note").textContent = order.payment === "cash"
      ? "Pay with cash at the store when you pick up your order."
      : "Pay with the store's QR code when you pick up your order.";

    // Mark every step up to the current status
    const current = steps.indexOf(order.status);
    byId("steps").innerHTML = steps.map((step, i) =>
      `<li class="${i <= current ? "done" : ""}">${step}</li>`
    ).join("");
  } catch (error) {
    showNoOrder();
  }
}

function setupOrdersPage() {
  const list = byId("orders-list");
  if (!list) return;

  if (!getSession()) {
    location.href = "login.html?next=orders.html";
    return;
  }

  function orderCardHtml(order) {
    const items = order.items.map(item => orderLineHtml(item, item.addons, "span")).join("");
    const payment = order.payment === "cash" ? "Cash" : "Online Payment (QR)";
    const cancelButton = order.status === "pending"
      ? `<button class="btn btn-link text-danger p-0 text-decoration-underline mt-1" data-cancel="${esc(order.number)}">Cancel order</button>`
      : "";

    return `
      <article class="brew-card p-4 mb-3">
        <div class="d-flex justify-content-between align-items-center mb-2">
          <h3 class="h5 fw-bold mb-0">Order ${esc(order.number)}</h3>
          <span class="badge-sand text-capitalize">${esc(order.status)}</span>
        </div>
        <p class="text-muted-custom small mb-2">Pickup: ${esc(order.date)} at ${esc(order.time)} · ${payment}</p>
        ${items}
        <div class="d-flex justify-content-between py-2 border-top mt-2">
          <strong>Total</strong><strong>${peso(order.total)}</strong>
        </div>
        ${cancelButton}
      </article>
    `;
  }

  async function drawOrders() {
    let orders = [];
    try {
      orders = (await api("/orders")).orders;
    } catch (error) {
      // show "No orders yet"
    }

    if (orders.length === 0) {
      list.innerHTML = `
        <div class="dashed-box p-5 text-center d-flex flex-column align-items-center justify-content-center" style="min-height: 220px;">
          <h2 class="h3 fw-bold mb-3">No orders yet</h2>
          <a class="btn btn-brew" href="menu.html">Start an order</a>
        </div>`;
      return;
    }

    list.innerHTML = orders.map(orderCardHtml).join("");
  }

  list.addEventListener("click", async event => {
    const orderNumber = event.target.dataset.cancel;
    if (!orderNumber) return;

    try {
      await api(`/orders/${encodeURIComponent(orderNumber)}/cancel`, "PATCH");
    } catch (error) {
      toast(error.message);
    }
    drawOrders();
  });

  drawOrders();
}

// =========================================================
// 7. Contact, newsletter, login and signup forms
// =========================================================

// Forms with data-validate: data-store says where to send them
function setupContactForms() {
  document.querySelectorAll("form[data-validate]").forEach(form => {
    form.addEventListener("submit", async event => {
      event.preventDefault();
      const message = form.querySelector(".form-msg");

      function show(text, success) {
        message.style.color = success ? "#2e7d32" : "#b3261e";
        message.textContent = text;
      }

      const hasEmptyField = [...form.querySelectorAll("[required]")].some(field => !field.value.trim());
      if (hasEmptyField) {
        show("Please fill out all required fields.", false);
        return;
      }

      try {
        if (form.dataset.store === "contact") {
          await api("/contact", "POST", {
            name: valueOf("c-name"),
            email: valueOf("c-email"),
            phone: valueOf("c-phone"),
            subject: valueOf("c-subject"),
            body: valueOf("c-msg")
          });
        } else if (form.dataset.store === "newsletter") {
          await api("/newsletter", "POST", { email: valueOf("news-email") });
        }
        show(form.dataset.success || "Submitted!", true);
        form.reset();
      } catch (error) {
        show(error.message, false);
      }
    });
  });
}

// Where to go after signing in. Only our own pages are allowed in ?next=
function pageAfterLogin(user) {
  if (user.role === "admin") return "admin.html";
  const next = new URLSearchParams(location.search).get("next");
  if (next === "checkout.html" || next === "orders.html") return next;
  return "index.html";
}

function setupLoginForm() {
  const form = byId("login-form");
  if (!form) return;

  form.addEventListener("submit", async event => {
    event.preventDefault();
    const message = form.querySelector(".form-msg");

    try {
      const { user, token } = await api("/login", "POST", {
        email: valueOf("l-email").toLowerCase(),
        password: byId("l-pass").value
      });
      localStorage.setItem("session98", JSON.stringify(user));
      localStorage.setItem("token98", token);
      setMessage(message, "Signed in! Redirecting…", true);
      setTimeout(() => { location.href = pageAfterLogin(user); }, 500);
    } catch (error) {
      setMessage(message, error.message, false);
    }
  });
}

function setupSignupForm() {
  const form = byId("signup-form");
  if (!form) return;

  form.addEventListener("submit", async event => {
    event.preventDefault();
    const message = form.querySelector(".form-msg");
    const name = valueOf("s-name");
    const email = valueOf("s-email").toLowerCase();
    const password = byId("s-pass").value;

    if (!name || !email || password.length < 8 || password.length > 72) {
      setMessage(message, "Name, email, and a password of 8 to 72 characters are required.", false);
      return;
    }

    try {
      await api("/signup", "POST", { name, email, password });
      setMessage(message, "Account created! Redirecting to sign in…", true);
      setTimeout(() => { location.href = "login.html"; }, 600);
    } catch (error) {
      setMessage(message, error.message, false);
    }
  });
}

// =========================================================
// 8. Admin dashboard
//
// A sidebar with nine tabs. Every tab is drawn by its own
// "...Tab" function from the data in adminData.
// =========================================================

const ORDER_STATUSES = ["pending", "preparing", "ready", "completed", "cancelled"];
const PAGE_SIZE = 10;

const ADMIN_TABS = [
  { key: "overview", label: "Overview", icon: "bi-grid" },
  { key: "orders", label: "Orders", icon: "bi-receipt" },
  { key: "menu", label: "Menu", icon: "bi-list" },
  { key: "addons", label: "Add-ons", icon: "bi-plus-circle" },
  { key: "categories", label: "Categories", icon: "bi-grid-3x3-gap" },
  { key: "blog", label: "Blog", icon: "bi-journal-text" },
  { key: "gallery", label: "Gallery", icon: "bi-image" },
  { key: "content", label: "Site Content", icon: "bi-file-earmark-text" },
  { key: "messages", label: "Messages & Reviews", icon: "bi-chat-left-text" }
];

const CONTENT_LABELS = {
  about: "About story", mission: "Mission", vision: "Vision", audience: "Audience", hours: "Opening hours"
};

// Everything the dashboard shows, loaded from the server
let adminData = {};

// What the admin is currently looking at
const adminState = {
  tab: "overview",
  tables: {},                       // sort column and page of each table
  orderFilter: { status: "", date: "" },
  openOrder: null,                  // order number of the expanded row
  openMessage: null,
  openContent: "about"
};

// ---------- Small helpers ----------

function todayInManila() {
  return new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Manila" });
}

// "2026-11-30" + "17:15" -> "Nov 30, 2026 · 5:15 PM"
function pickupText(order) {
  const date = new Date(`${order.date}T${order.time}`);
  const day = date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  const time = date.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
  return `${day} · ${time}`;
}

function statusPill(status) {
  return `<span class="admin-pill pill-${status}">${status}</span>`;
}

function switchHtml(checked, attributes) {
  return `<div class="form-check form-switch m-0"><input class="form-check-input admin-switch" type="checkbox" ${checked ? "checked" : ""} ${attributes}></div>`;
}

function actionButtons(type, id) {
  return `
    <button class="admin-btn-sm" data-edit="${type}" data-id="${id}">Edit</button>
    <button class="admin-btn-sm admin-btn-danger" data-delete="${type}" data-id="${id}">Delete</button>`;
}

// A white card with a small label, a title and an optional button on the right
function cardHtml(label, title, rightHtml, bodyHtml) {
  return `
    <section class="admin-card">
      <div class="d-flex justify-content-between align-items-end mb-3">
        <div><p class="admin-eyebrow">${label}</p><h2 class="admin-card-title">${title}</h2></div>
        <div>${rightHtml}</div>
      </div>
      ${bodyHtml}
    </section>`;
}

function addButton(type, label) {
  return `<button class="admin-btn-add" data-add="${type}">+ ${label}</button>`;
}

// ---------- Sortable, paged table ----------

// columns: [{ label, key }] where key is the field used for sorting (or null)
// rowHtml(row) returns the <tr> for one row
function tableHtml(name, columns, rows, rowHtml) {
  const state = adminState.tables[name] || { sortKey: null, ascending: true, page: 1 };
  adminState.tables[name] = state;

  let sorted = rows;
  if (state.sortKey) {
    sorted = [...rows].sort((a, b) => {
      const x = a[state.sortKey], y = b[state.sortKey];
      const result = typeof x === "number" ? x - y : String(x).localeCompare(String(y));
      return state.ascending ? result : -result;
    });
  }

  const pageCount = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE));
  state.page = Math.min(state.page, pageCount);
  const start = (state.page - 1) * PAGE_SIZE;
  const pageRows = sorted.slice(start, start + PAGE_SIZE);

  const headers = columns.map(column => {
    if (!column.key) return `<th>${column.label}</th>`;
    return `<th class="admin-sortable" data-sort="${name}" data-key="${column.key}">${column.label} <i class="bi bi-arrow-down-up"></i></th>`;
  }).join("");

  const body = pageRows.length
    ? pageRows.map(rowHtml).join("")
    : `<tr><td colspan="${columns.length}" class="text-center text-muted-custom py-4">Nothing here yet.</td></tr>`;

  const first = sorted.length ? start + 1 : 0;
  const last = start + pageRows.length;

  return `
    <div class="table-responsive">
      <table class="table admin-table align-middle mb-0">
        <thead><tr>${headers}</tr></thead>
        <tbody>${body}</tbody>
      </table>
    </div>
    <div class="d-flex justify-content-between align-items-center mt-3 small text-muted-custom">
      <span>Showing ${first}–${last} of ${sorted.length}</span>
      <div class="d-flex align-items-center gap-2">
        <button class="admin-page-btn" data-page="${name}" data-to="${state.page - 1}" ${state.page === 1 ? "disabled" : ""}>Previous</button>
        <span class="admin-page-count">${state.page} / ${pageCount}</span>
        <button class="admin-page-btn" data-page="${name}" data-to="${state.page + 1}" ${state.page === pageCount ? "disabled" : ""}>Next</button>
      </div>
    </div>`;
}

// ---------- Tabs ----------

function orderTableRow(order) {
  const isOpen = adminState.openOrder === order.number;
  let html = `
    <tr class="admin-row-click" data-order-row="${esc(order.number)}">
      <td>${esc(order.number)}</td>
      <td>${esc(order.customer || "Guest")}</td>
      <td>${pickupText(order)}</td>
      <td>${peso(order.total)}</td>
      <td>${statusPill(order.status)}</td>
    </tr>`;

  // The expanded row with what was ordered
  if (isOpen) {
    const items = order.items.map(item => orderLineHtml(item, item.addons, "span")).join("");
    const options = ORDER_STATUSES.map(status =>
      `<option value="${status}" ${order.status === status ? "selected" : ""}>${status}</option>`
    ).join("");

    html += `
      <tr class="admin-order-details">
        <td colspan="5">
          <div class="row g-3">
            <div class="col-md-7">${items}</div>
            <div class="col-md-5 small">
              <p class="mb-1"><strong>Payment:</strong> ${order.payment === "cash" ? "Cash" : "Online Payment (QR)"}</p>
              <p class="mb-2"><strong>Notes:</strong> ${esc(order.notes || "None")}</p>
              <label class="form-label small mb-1">Change status</label>
              <select class="form-select form-select-sm text-capitalize" data-order-status="${esc(order.number)}">${options}</select>
            </div>
          </div>
        </td>
      </tr>`;
  }
  return html;
}

// Adds fields used for sorting the order tables
function sortableOrders(orders) {
  return orders.map(order => ({ ...order, pickup: `${order.date} ${order.time}` }));
}

const ORDER_COLUMNS = [
  { label: "Order #", key: "number" },
  { label: "Customer", key: "customer" },
  { label: "Pickup time", key: "pickup" },
  { label: "Total", key: "total" },
  { label: "Status", key: "status" }
];

function overviewTab() {
  const orders = adminData.orders;
  const today = todayInManila();

  const placedToday = orders.filter(order =>
    new Date(order.createdAt).toLocaleDateString("en-CA", { timeZone: "Asia/Manila" }) === today
  );
  const pending = orders.filter(order => order.status === "pending");
  const completedToday = orders.filter(order => order.status === "completed" && order.date === today);
  const revenue = completedToday.reduce((sum, order) => sum + order.total, 0);
  const unread = adminData.messages.filter(message => !message.isRead);

  const stat = (label, value, note) => `
    <div class="col"><div class="admin-stat">
      <small>${label}</small><h3>${value}</h3><small>${note}</small>
    </div></div>`;

  return `
    <div class="row row-cols-1 row-cols-sm-2 row-cols-xl-4 g-3 mb-3">
      ${stat("Orders today", placedToday.length, "Placed today")}
      ${stat("Pending orders", pending.length, "Needs attention")}
      ${stat("Revenue today", peso(revenue), "Completed pickups")}
      ${stat("Unread messages", unread.length, "New enquiries")}
    </div>
    ${cardHtml("Live queue", "Recent Orders", `<a href="#" class="admin-link" data-tab="orders">View all</a>`,
      tableHtml("recent", ORDER_COLUMNS, sortableOrders(orders.slice(0, PAGE_SIZE)), orderTableRow))}`;
}

function ordersTab() {
  const filter = adminState.orderFilter;
  const orders = adminData.orders.filter(order =>
    (!filter.status || order.status === filter.status) && (!filter.date || order.date === filter.date)
  );

  const statusOptions = ORDER_STATUSES.map(status =>
    `<option value="${status}" ${filter.status === status ? "selected" : ""}>${status}</option>`
  ).join("");

  const filters = `
    <div class="d-flex flex-wrap gap-3 mb-3">
      <div><label class="form-label small mb-1">Status</label>
        <select class="form-select form-select-sm text-capitalize admin-filter" data-filter="status">
          <option value="">All statuses</option>${statusOptions}
        </select></div>
      <div><label class="form-label small mb-1">Pickup date</label>
        <input type="date" class="form-control form-control-sm admin-filter" data-filter="date" value="${filter.date}"></div>
    </div>`;

  return cardHtml("Pickup queue", "Orders", "",
    filters + tableHtml("orders", ORDER_COLUMNS, sortableOrders(orders), orderTableRow));
}

function menuTab() {
  const rows = adminData.menu.map(item => ({
    ...item,
    tallPrice: item.prices.tall ?? item.prices.regular ?? 0,
    grandePrice: item.prices.grande ?? 0
  }));

  const columns = [
    { label: "Item", key: "name" }, { label: "Tall / Regular", key: "tallPrice" }, { label: "Grande", key: "grandePrice" },
    { label: "Available", key: "available" }, { label: "Featured", key: "featured" }, { label: "Actions", key: null }
  ];

  const rowHtml = item => `
    <tr>
      <td><div class="d-flex align-items-center gap-2">
        <span class="admin-avatar">${esc(item.name.charAt(0))}</span>
        <div><div>${esc(item.name)}</div><small class="text-muted-custom">${esc(item.category)}</small></div>
      </div></td>
      <td>${peso(item.tallPrice)}</td>
      <td>${item.grandePrice ? peso(item.grandePrice) : "—"}</td>
      <td>${switchHtml(item.available, `data-toggle="menu" data-field="available" data-id="${item.id}"`)}</td>
      <td>${switchHtml(item.featured, `data-toggle="menu" data-field="featured" data-id="${item.id}"`)}</td>
      <td>${actionButtons("menu", item.id)}</td>
    </tr>`;

  return cardHtml("Catalog", "Menu", addButton("menu", "Add item"), tableHtml("menu", columns, rows, rowHtml));
}

function addonsTab() {
  const columns = [{ label: "Add-on", key: "name" }, { label: "Price", key: "price" }, { label: "Available", key: "available" }, { label: "Actions", key: null }];
  const rowHtml = addon => `
    <tr>
      <td>${esc(addon.name)}</td>
      <td>${peso(addon.price)}</td>
      <td>${switchHtml(addon.available, `data-toggle="addons" data-id="${addon.id}"`)}</td>
      <td>${actionButtons("addons", addon.id)}</td>
    </tr>`;
  return cardHtml("Customizations", "Add-ons", addButton("addons", "Add add-on"), tableHtml("addons", columns, adminData.addons, rowHtml));
}

function categoriesTab() {
  const columns = [
    { label: "Category", key: "name" }, { label: "Slug", key: "slug" }, { label: "Sort order", key: "sortOrder" },
    { label: "Item count", key: "itemCount" }, { label: "Actions", key: null }
  ];
  const rowHtml = category => `
    <tr>
      <td>${esc(category.name)}</td>
      <td>${esc(category.slug)}</td>
      <td>${category.sortOrder}</td>
      <td>${category.itemCount}</td>
      <td>${actionButtons("categories", category.id)}</td>
    </tr>`;
  return cardHtml("Organization", "Categories", addButton("categories", "Add category"), tableHtml("categories", columns, adminData.categories, rowHtml));
}

function blogTab() {
  const rows = adminData.posts.map(post => ({ ...post, published: post.publishedAt }));
  const columns = [{ label: "Title", key: "title" }, { label: "Status", key: null }, { label: "Date", key: "published" }, { label: "Actions", key: null }];
  const rowHtml = post => `
    <tr>
      <td>${esc(post.title)}</td>
      <td><span class="admin-pill pill-completed">Published</span></td>
      <td>${formatDate(post.publishedAt)}</td>
      <td>${actionButtons("posts", post.id)}</td>
    </tr>`;
  return cardHtml("Editorial", "Blog manager", addButton("posts", "Add post"), tableHtml("posts", columns, rows, rowHtml));
}

function galleryTab() {
  const images = adminData.gallery;

  const upload = `
    <div class="admin-upload mb-3">
      <p class="small text-muted-custom text-center mb-2">Add photos: JPEG, PNG or WebP, up to 5 MB each</p>
      <input type="file" class="form-control form-control-sm" id="gallery-upload" accept=".jpg,.jpeg,.png,.webp" multiple>
    </div>`;

  const cards = images.map(photo => `
    <div class="admin-photo">
      <div class="admin-photo-img">
        <img src="${esc(photo.image)}" alt="${esc(photo.caption || "Gallery photo")}">
        <button class="admin-photo-remove" data-delete="gallery" data-id="${photo.id}" aria-label="Remove photo">×</button>
      </div>
      <label class="small text-muted-custom mt-1">Caption (optional)</label>
      <input class="form-control form-control-sm" maxlength="250" placeholder="Add a caption" value="${esc(photo.caption || "")}" data-caption="${photo.id}">
    </div>
  `).join("");

  const grid = images.length
    ? `<div class="admin-photo-grid">${cards}</div>`
    : `<p class="text-muted-custom small mb-0">No photos yet.</p>`;

  return cardHtml("Visual library", "Gallery manager", `<span class="admin-badge">${images.length} images</span>`, upload + grid);
}

function contentTab() {
  const sections = Object.entries(CONTENT_LABELS).map(([key, label]) => {
    const isOpen = adminState.openContent === key;
    const editor = isOpen ? `
      <div class="px-3 pb-3">
        <textarea class="form-control mb-2" rows="4" id="content-${key}">${esc(adminData.content[key] || "")}</textarea>
        <button class="admin-btn-add" data-save-content="${key}">Save</button>
      </div>` : "";

    return `
      <div class="admin-accordion">
        <button class="admin-accordion-head" data-open-content="${key}">
          <span>${label}</span><span>${isOpen ? "−" : "+"}</span>
        </button>
        ${editor}
      </div>`;
  }).join("");

  return cardHtml("Website copy", "Site Content", "", sections);
}

function messagesTab() {
  const messages = adminData.messages;
  const unread = messages.filter(message => !message.isRead).length;

  const list = messages.map(message => {
    const isOpen = adminState.openMessage === message.id;
    const details = isOpen ? `
      <div class="mt-2 small">
        <p class="mb-2" style="white-space: pre-line;">${esc(message.body)}</p>
        <p class="mb-2 text-muted-custom">${esc(message.email)}${message.phone ? " · " + esc(message.phone) : ""}</p>
        ${message.isRead ? "" : `<button class="admin-btn-sm" data-read="${message.id}">Mark as read</button>`}
        <button class="admin-btn-sm admin-btn-danger" data-delete="messages" data-id="${message.id}">Delete</button>
      </div>` : "";

    return `
      <div class="admin-message ${message.isRead ? "" : "is-unread"}">
        <div class="admin-row-click" data-open-message="${message.id}">
          <div class="d-flex justify-content-between">
            <strong>${message.isRead ? "" : `<span class="admin-dot"></span>`}${esc(message.name)}</strong>
            <small class="text-muted-custom">${esc(message.email)}</small>
          </div>
          <div class="small">${esc(message.subject)}</div>
          ${isOpen ? "" : `<div class="small text-muted-custom text-truncate">${esc(message.body)}</div>`}
        </div>
        ${details}
      </div>`;
  }).join("") || `<p class="text-muted-custom small mb-0">No messages yet.</p>`;

  // Messages on top, customer reviews below
  return cardHtml("Inbox", "Messages", `<span class="admin-badge">${unread} unread</span>`, list) +
    `<div class="mt-3">${reviewsCard()}</div>`;
}

function reviewsCard() {
  const reviews = adminData.reviews;
  const columns = [
    { label: "Customer", key: "name" }, { label: "Rating", key: "rating" }, { label: "Review", key: "comment" },
    { label: "Date", key: "createdAt" }, { label: "Actions", key: null }
  ];
  const rowHtml = review => `
    <tr>
      <td><div class="fw-semibold">${esc(review.name)}</div><small class="text-muted-custom">${esc(review.email)}</small></td>
      <td class="text-tan text-nowrap">${starsText(review.rating)}</td>
      <td>${esc(review.comment)}</td>
      <td class="text-nowrap">${shortDate(review.createdAt)}</td>
      <td><button class="admin-btn-sm admin-btn-danger" data-delete="reviews" data-id="${review.id}">Delete</button></td>
    </tr>`;

  return cardHtml("Feedback", "Customer reviews", `<span class="admin-badge">${reviews.length} reviews</span>`,
    tableHtml("reviews", columns, reviews, rowHtml));
}

const TAB_VIEWS = {
  overview: overviewTab, orders: ordersTab, menu: menuTab, addons: addonsTab, categories: categoriesTab,
  blog: blogTab, gallery: galleryTab, content: contentTab, messages: messagesTab
};

// ---------- Add / Edit forms (pop-up window) ----------

function inputField(label, name, value = "", type = "text", extra = "") {
  return `<div class="mb-2"><label class="form-label small mb-1">${label}</label>
    <input class="form-control form-control-sm" type="${type}" name="${name}" value="${esc(value ?? "")}" ${extra}></div>`;
}

function textareaField(label, name, value = "", extra = "") {
  return `<div class="mb-2"><label class="form-label small mb-1">${label}</label>
    <textarea class="form-control form-control-sm" name="${name}" rows="3" ${extra}>${esc(value ?? "")}</textarea></div>`;
}

function checkField(label, name, checked) {
  return `<div class="form-check form-check-inline"><input class="form-check-input" type="checkbox" name="${name}" id="f-${name}" ${checked ? "checked" : ""}>
    <label class="form-check-label small" for="f-${name}">${label}</label></div>`;
}

// The fields of each form, filled with the record being edited (or empty)
const FORMS = {
  menu: item => {
    const options = adminData.categories.map(category =>
      `<option value="${category.id}" ${item.categoryId === category.id ? "selected" : ""}>${esc(category.name)}</option>`
    ).join("");
    const prices = item.prices || {};
    return inputField("Name", "name", item.name, "text", "maxlength=100 required") +
      textareaField("Description", "description", item.description, "maxlength=500 required") +
      `<div class="mb-2"><label class="form-label small mb-1">Category</label>
        <select class="form-select form-select-sm" name="categoryId">${options}</select></div>` +
      `<div class="row g-2"><div class="col">${inputField("Tall / Regular price", "price1", prices.tall ?? prices.regular, "number", "min=0 step=0.01 required")}</div>
        <div class="col">${inputField("Grande price (empty if one size)", "price2", prices.grande, "number", "min=0 step=0.01")}</div></div>` +
      inputField("Image path (optional)", "image", item.image, "text", 'placeholder="/images/menu/latte.jpg"') +
      checkField("Available", "available", item.available ?? true) +
      checkField("Featured", "featured", item.featured) +
      checkField("Can be hot", "hot", item.hot);
  },
  addons: addon => inputField("Name", "name", addon.name, "text", "maxlength=50 required") +
    inputField("Price", "price", addon.price, "number", "min=0 step=0.01 required") +
    checkField("Available", "available", addon.available ?? true),
  categories: category => inputField("Name", "name", category.name, "text", "maxlength=50 required") +
    inputField("Slug (optional)", "slug", category.slug, "text", 'placeholder="generated-from-name"') +
    inputField("Sort order", "sortOrder", category.sortOrder ?? 0, "number"),
  posts: post => inputField("Title", "title", post.title, "text", "maxlength=200 required") +
    inputField("Slug (optional)", "slug", post.slug, "text", 'placeholder="generated-from-title"') +
    textareaField("Excerpt", "excerpt", post.excerpt, "maxlength=500 required") +
    textareaField("Content", "body", post.body, "required") +
    inputField("Image path (optional, JPG/PNG/WebP)", "image", post.image) +
    inputField("Social link (optional)", "socialLink", post.socialLink, "url")
};

const FORM_NAMES = { menu: "menu item", addons: "add-on", categories: "category", posts: "post" };

// Turns the submitted form into the object the server expects
function formValues(type, form) {
  const values = Object.fromEntries(new FormData(form));
  if (type === "menu") {
    values.categoryId = Number(values.categoryId);
    values.prices = values.price2 ? { tall: values.price1, grande: values.price2 } : { regular: values.price1 };
  }
  for (const name of ["available", "featured", "hot"]) values[name] = form.elements[name]?.checked;
  return values;
}

// Which list holds each record type
function recordsOf(type) {
  return { menu: adminData.menu, addons: adminData.addons, categories: adminData.categories, posts: adminData.posts }[type];
}

function openForm(type, id) {
  const record = id ? recordsOf(type).find(row => row.id === Number(id)) : {};
  const modal = byId("adminModal");
  modal.querySelector(".modal-title").textContent = `${id ? "Edit" : "Add"} ${FORM_NAMES[type]}`;
  modal.querySelector(".modal-body").innerHTML = FORMS[type](record) + `<p class="form-msg small mb-0 mt-2"></p>`;
  modal.querySelector("form").dataset.type = type;
  modal.querySelector("form").dataset.id = id || "";
  bootstrap.Modal.getOrCreateInstance(modal).show();
}

async function saveForm(form) {
  const { type, id } = form.dataset;
  const path = type === "posts" ? "/admin/posts" : `/admin/${type}`;
  try {
    await api(id ? `${path}/${id}` : path, id ? "PUT" : "POST", formValues(type, form));
    bootstrap.Modal.getInstance(byId("adminModal")).hide();
    toast(`${FORM_NAMES[type]} saved`);
    refreshAdmin();
  } catch (error) {
    setMessage(form.querySelector(".form-msg"), error.message, false);
  }
}

// ---------- Loading and drawing the page ----------

async function loadAdminData() {
  const [orders, messages, reviews, menu, addons, categories, posts, gallery, content] = await Promise.all([
    api("/admin/orders"), api("/admin/messages"), api("/admin/reviews"), api("/admin/menu"), api("/admin/addons"),
    api("/admin/categories"), api("/posts"), api("/gallery"), api("/content")
  ]);
  adminData = {
    orders: orders.orders, messages: messages.messages, reviews: reviews.reviews, menu: menu.items,
    addons: addons.addons, categories: categories.categories, posts: posts.posts, gallery: gallery.images,
    content: content.content
  };
}

function sidebarHtml() {
  const unread = adminData.messages.filter(message => !message.isRead).length;
  const links = ADMIN_TABS.map(tab => `
    <a href="#" class="admin-nav-link ${adminState.tab === tab.key ? "active" : ""}" data-tab="${tab.key}">
      <i class="bi ${tab.icon}"></i><span class="flex-grow-1">${tab.label}</span>
      ${tab.key === "messages" && unread ? `<span class="admin-nav-badge">${unread}</span>` : ""}
    </a>`).join("");

  return `
    <aside class="admin-sidebar">
      <div class="mb-4">
        <a href="index.html" class="logo fs-4 text-white text-decoration-none">the <span class="text-gold">98</span> BREW</a>
        <p class="admin-workspace">Admin workspace</p>
      </div>
      <nav class="d-flex flex-column gap-1">${links}</nav>
      <div class="admin-sidebar-foot">
        <p class="mb-0">Open from 4:00 PM</p>
        <small>35 San Bernardo, Pasig</small>
      </div>
    </aside>`;
}

function renderAdmin() {
  const root = byId("admin-root");
  const user = getSession();
  const title = ADMIN_TABS.find(tab => tab.key === adminState.tab).label;

  root.querySelector("#admin-layout").innerHTML = `
    ${sidebarHtml()}
    <div class="admin-main">
      <header class="admin-topbar">
        <div><p class="admin-eyebrow">Dashboard</p><h1 class="admin-title">${title}</h1></div>
        <div class="d-flex align-items-center gap-2">
          <a class="admin-top-link" href="index.html">View site</a>
          <span class="admin-top-name">${esc(user.name)}</span>
          <button class="admin-top-btn" id="adm-logout">Logout</button>
        </div>
      </header>
      <main class="admin-content">${TAB_VIEWS[adminState.tab]()}</main>
    </div>`;
}

// Reloads the data from the server, then redraws
async function refreshAdmin() {
  try {
    await loadAdminData();
    renderAdmin();
  } catch (error) {
    toast(error.message);
  }
}

// Runs a server request, shows its message, then reloads
async function adminRequest(path, method, body, doneText) {
  try {
    const result = await api(path, method, body);
    toast(result.message || doneText);
  } catch (error) {
    toast(error.message);
  }
  await refreshAdmin();
}

// Reads a picked file as base64 text (without the "data:...;base64," part)
function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result.split(",")[1]);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

async function uploadPhotos(files) {
  for (const file of files) {
    if (file.size > 5 * 1024 * 1024) {
      toast(`${file.name} is larger than 5 MB`);
      continue;
    }
    try {
      await api("/admin/gallery", "POST", { fileName: file.name, data: await fileToBase64(file) });
    } catch (error) {
      toast(error.message);
    }
  }
  await refreshAdmin();
}

function setupAdminPage() {
  const root = byId("admin-root");
  if (!root) return;

  const user = getSession();
  if (!user || user.role !== "admin") {
    root.innerHTML = `
      <div class="container py-5 text-center" style="max-width: 460px;">
        <div class="brew-card p-5">
          <h1 class="display-4 text-tan fw-bold">403</h1>
          <h2 class="h4 mb-2">Admin access only</h2>
          <p class="text-muted-custom mb-4">Sign in with an admin account to manage The 98 Brew.</p>
          <a class="btn btn-brew" href="login.html">Sign in</a>
        </div>
      </div>`;
    return;
  }

  // The layout, plus one pop-up window reused by every Add / Edit form
  root.innerHTML = `
    <div class="admin-shell" id="admin-layout"></div>
    <div class="modal fade" id="adminModal" tabindex="-1" aria-hidden="true">
      <div class="modal-dialog modal-dialog-centered modal-dialog-scrollable">
        <form class="modal-content admin-modal" novalidate>
          <div class="modal-header border-0 pb-0"><h2 class="modal-title h5 fw-bold"></h2>
            <button type="button" class="btn-close" data-bs-dismiss="modal"></button></div>
          <div class="modal-body"></div>
          <div class="modal-footer border-0 pt-0">
            <button type="button" class="admin-top-btn" data-bs-dismiss="modal">Cancel</button>
            <button type="submit" class="admin-btn-add">Save</button>
          </div>
        </form>
      </div>
    </div>`;

  // Clicks anywhere in the dashboard
  root.addEventListener("click", event => {
    const target = event.target.closest("[data-tab], [data-sort], [data-page], [data-order-row], [data-add], [data-edit], [data-delete], [data-read], [data-open-message], [data-open-content], [data-save-content], #adm-logout");
    if (!target) return;
    const data = target.dataset;

    if (target.id === "adm-logout") return signOut("login.html");
    if (target.tagName === "A") event.preventDefault();

    if (data.tab) {
      adminState.tab = data.tab;
      renderAdmin();
    } else if (data.sort) {
      // Click once for A–Z, again for Z–A
      const state = adminState.tables[data.sort];
      state.ascending = state.sortKey === data.key ? !state.ascending : true;
      state.sortKey = data.key;
      renderAdmin();
    } else if (data.page) {
      adminState.tables[data.page].page = Number(data.to);
      renderAdmin();
    } else if (data.orderRow) {
      adminState.openOrder = adminState.openOrder === data.orderRow ? null : data.orderRow;
      renderAdmin();
    } else if (data.add) {
      openForm(data.add);
    } else if (data.edit) {
      openForm(data.edit, data.id);
    } else if (data.delete) {
      if (!confirm("Delete this? This action cannot be undone.")) return;
      const path = data.delete === "posts" ? `/admin/posts/${data.id}` : `/admin/${data.delete}/${data.id}`;
      adminRequest(path, "DELETE", null, "Deleted");
    } else if (data.read) {
      adminRequest(`/admin/messages/${data.read}/read`, "PATCH", null, "Marked as read");
    } else if (data.openMessage) {
      const id = Number(data.openMessage);
      adminState.openMessage = adminState.openMessage === id ? null : id;
      renderAdmin();
    } else if (data.openContent) {
      adminState.openContent = adminState.openContent === data.openContent ? null : data.openContent;
      renderAdmin();
    } else if (data.saveContent) {
      const value = byId(`content-${data.saveContent}`).value;
      adminRequest(`/admin/content/${data.saveContent}`, "PUT", { value }, "Saved");
    }
  });

  // Switches, filters, status dropdowns, captions and photo uploads
  root.addEventListener("change", event => {
    const target = event.target;
    const data = target.dataset;

    if (data.toggle === "menu") {
      adminRequest(`/admin/menu/${data.id}`, "PATCH", { field: data.field, value: target.checked }, "Updated");
    } else if (data.toggle === "addons") {
      adminRequest(`/admin/addons/${data.id}`, "PATCH", { value: target.checked }, "Updated");
    } else if (data.filter) {
      adminState.orderFilter[data.filter] = target.value;
      renderAdmin();
    } else if (data.orderStatus) {
      adminRequest(`/admin/orders/${encodeURIComponent(data.orderStatus)}`, "PATCH", { status: target.value }, "Status updated");
    } else if (data.caption) {
      adminRequest(`/admin/gallery/${data.caption}`, "PUT", { caption: target.value }, "Caption saved");
    } else if (target.id === "gallery-upload") {
      uploadPhotos([...target.files]);
    }
  });

  // Save button of the pop-up form
  root.addEventListener("submit", event => {
    event.preventDefault();
    saveForm(event.target);
  });

  refreshAdmin();
}

// =========================================================
// Start: run the setup for whatever is on this page
// =========================================================

setupHeader();
setupFooter();
setupPageContent();
setupFeatured();
setupReviews();
setupBlog();
setupGallery();
setupFaq();
setupMenuPage();
setupCartPage();
setupCheckoutPage();
setupConfirmationPage();
setupOrdersPage();
setupContactForms();
setupLoginForm();
setupSignupForm();
setupAdminPage();
