// ===== Shared code: runs on every page =====
const CART_KEY = "cart98", ORDERS_KEY = "orders98";

// --- storage helpers ---
function getCart() { return JSON.parse(localStorage.getItem(CART_KEY) || "[]"); }
function saveCart(cart) { localStorage.setItem(CART_KEY, JSON.stringify(cart)); updateBagCount(); }
function getOrders() { return JSON.parse(localStorage.getItem(ORDERS_KEY) || "[]"); }
function peso(n) { return "₱" + n; }

// Show total number of items on the Bag button
function updateBagCount() {
  const total = getCart().reduce((sum, item) => sum + item.qty, 0);
  const el = document.getElementById("bag-count");
  if (el) el.textContent = total;
}

// Small message at the bottom of the screen
function toast(text) {
  const t = document.createElement("div");
  t.className = "toast"; t.textContent = text;
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 1800);
}

// --- header and footer (written once here so every page stays the same) ---
const user = Auth.session();
const links = [["index.html","Home"],["about.html","About"],["menu.html","Menu"],["gallery.html","Gallery"],["blog.html","Blog / News"],["contact.html","Contact"]];
if (!user) links.push(["login.html","Sign in"]);
else if (user.role === "admin") links.push(["admin.html","Admin dashboard"]);
else links.push(["orders.html","My orders"]);
const here = location.pathname.split("/").pop() || "index.html";
const navLinks = links.map(([href, text]) => `<a href="${href}"${href === here ? ' class="active"' : ""}>${text}</a>`).join("")
  + (user ? `<a href="#" id="sign-out">Sign out (${Store.esc(user.name.split(" ")[0])})</a>` : "");

document.getElementById("site-header").innerHTML = `
  <div class="topbar">Open from 4:00 PM · Late-night coffee every day</div>
  <header class="site-header"><div class="container">
    <button id="menu-toggle" aria-label="Open menu" aria-expanded="false">☰</button>
    <a class="logo" href="index.html">the 98 BREW</a>
    <nav id="nav" aria-label="Main">${navLinks}</nav>
    <a class="bag" href="cart.html" aria-label="Shopping bag">🛍 Bag <span id="bag-count">0</span></a>
  </div></header>`;

document.getElementById("site-footer").innerHTML = `
  <footer class="site-footer"><div class="container">
    <div class="footer-grid">
      <div><p class="logo" style="font-size:1.4rem">the 98 BREW</p>
        <p>Your afternoon-to-night coffee spot in San Bernardo.</p>
        <p>School project for ICS2608, UST CICS.</p></div>
      <div><h3>Explore</h3><a href="about.html">About</a><a href="menu.html">Menu</a><a href="gallery.html">Gallery</a><a href="blog.html">Blog / News</a><a href="contact.html">Contact</a></div>
      <div><h3>Visit</h3><p>35 San Bernardo, Pasig, 1601 Metro Manila</p>
        ${Store.load("content").hours.split("\n").map(l => `<p>${Store.esc(l)}</p>`).join("")}
        <a href="https://www.facebook.com" target="_blank" rel="noopener">Facebook</a><a href="https://www.instagram.com" target="_blank" rel="noopener">Instagram</a></div>
    </div></div></footer>`;

updateBagCount();
const signOut = document.getElementById("sign-out");
if (signOut) signOut.addEventListener("click", e => { e.preventDefault(); Auth.logout(); location.href = "index.html"; });

// --- mobile hamburger menu ---
document.getElementById("menu-toggle").addEventListener("click", function () {
  const open = document.getElementById("nav").classList.toggle("open");
  this.setAttribute("aria-expanded", open);
  this.textContent = open ? "✕" : "☰";
});

// --- FAQ accordion (any page with <div id="faq">) ---
const FAQS = [
  ["What are your hours?", "Monday–Friday: 4:00 PM–12:00 midnight. Saturday–Sunday: 4:00 PM–1:00 AM."],
  ["How does pickup work?", "Place a pickup order, choose a date and time, then pay at the store when you collect it."],
  ["What sizes are available?", "Most drinks come in Tall and Grande. The menu shows both prices."],
  ["Can drinks be hot?", "Espresso, matcha and non-coffee drinks can be hot or iced. Blended drinks and lemonades are iced."],
  ["What add-ons are offered?", "Pick add-ons such as an extra espresso shot when you customize a drink."],
  ["Do you have Wi-Fi?", "Please ask our baristas at the counter."],
  ["How can I reach the shop?", "Visit 35 San Bernardo, Pasig, 1601 Metro Manila, or message us on Facebook or Instagram."]
];
const faqBox = document.getElementById("faq");
if (faqBox) {
  faqBox.innerHTML = FAQS.map(([q, a]) => `<button type="button" aria-expanded="false">${q}<span>+</span></button><p>${a}</p>`).join("");
  faqBox.addEventListener("click", e => {
    const btn = e.target.closest("button");
    if (!btn) return;
    btn.classList.toggle("open");
    btn.setAttribute("aria-expanded", btn.classList.contains("open"));
  });
}

// --- form validation (any form with data-validate) ---
function showError(field, message) {
  let span = field.nextElementSibling;
  if (!span || !span.classList.contains("error")) {
    span = document.createElement("span"); span.className = "error"; field.after(span);
  }
  span.textContent = message;
}
document.querySelectorAll("form[data-validate]").forEach(form => {
  form.addEventListener("submit", e => {
    e.preventDefault();
    let ok = true;
    form.querySelectorAll("input, textarea").forEach(field => {
      const v = field.value.trim();
      let msg = "";
      if (field.required && !v) msg = "This field is required.";
      else if (field.type === "email" && v && !/^\S+@\S+\.\S+$/.test(v)) msg = "Enter a valid email address.";
      else if (field.type === "password" && v && v.length < 6) msg = "Password must be at least 6 characters.";
      showError(field, msg);
      if (msg) ok = false;
    });
    if (!ok) return;
    const note = form.querySelector(".form-msg");
    let message = form.dataset.success;
    if (form.dataset.store === "contact") {
      const subj = document.getElementById("c-subject"), body = document.getElementById("c-msg"), name = document.getElementById("c-name");
      if (name.value.trim().length < 2) return showError(name, "Name must be 2 to 100 characters.");
      if (subj.value.trim().length < 2) return showError(subj, "Subject must be 2 to 150 characters.");
      if (body.value.trim().length < 10) return showError(body, "Message must be 10 to 5,000 characters.");
      if (!Store.addMessage({ name: name.value.trim(), email: document.getElementById("c-email").value.trim().toLowerCase(), phone: document.getElementById("c-phone").value.trim(), subject: subj.value.trim(), body: body.value.trim() })) message = "Sorry, your message could not be saved.";
    }
    if (form.dataset.store === "newsletter") {
      const r = Store.subscribe(document.getElementById("news-email").value);
      message = r === "exists" ? "Already subscribed." : r === "failed" ? "Sorry, we could not subscribe you." : message;
    }
    if (note) note.textContent = message;
    if (form.dataset.redirect) setTimeout(() => location.href = form.dataset.redirect, 800);
    else form.reset();
  });
});
