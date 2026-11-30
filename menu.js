// ===== Menu page: data, search, category filter, customize form =====
// Menu, categories and add-ons come from the shared Store, so whatever the Admin edits shows up here.
const { cats: CAT_LIST, products: ALL_ITEMS } = Store.publicMenu();
const CATS = CAT_LIST.map(c => c.name);
const ADDONS = Store.load("addons").filter(a => a.available);   // unavailable add-ons cannot be ordered
// Turn the stored menu into the product objects this page uses
const PRODUCTS = ALL_ITEMS.map(m => ({ cat: m.catName, name: m.name, prices: m.prices.filter(x => x !== null && x !== undefined), desc: m.desc, img: m.img, available: m.available, supportsHot: m.supportsHot }));

const grid = document.getElementById("products");
const searchBox = document.getElementById("search");
const tabsBox = document.getElementById("tabs");
let currentCat = CATS[0];
const esc = Store.esc;

function priceText(p) { return p.prices[0] === 0 ? "Details coming soon" : p.prices.map(peso).join(" / "); }

// Draw the product cards that match the search text or the chosen category
function render() {
  const q = searchBox.value.trim().toLowerCase();
  const list = PRODUCTS.map((p, i) => ({p, i})).filter(({p}) => q ? p.name.toLowerCase().includes(q) : p.cat === currentCat);
  tabsBox.querySelectorAll("button").forEach(b => b.classList.toggle("active", !q && b.textContent === currentCat));
  grid.innerHTML = list.length ? list.map(({p, i}) => `
    <article class="card product">
      <img src="${esc(p.img)}" alt="${esc(p.name)}" loading="lazy">
      <div class="info"><span class="cat">${esc(p.cat)}</span><h3>${esc(p.name)}</h3><p class="desc">${esc(p.desc)}</p>
        <div class="buy"><span class="price">${priceText(p)}</span>
        ${p.prices[0] === 0 ? "" : p.available ? `<button class="btn small" data-i="${i}">Customize</button>` : `<span class="chip">Unavailable</span>`}</div></div>
    </article>`).join("") : `<p class="muted">No drinks found. Try another search.</p>`;
}

tabsBox.innerHTML = CATS.map(c => `<button type="button">${esc(c)}</button>`).join("");
tabsBox.addEventListener("click", e => {
  if (e.target.tagName !== "BUTTON") return;
  currentCat = e.target.textContent; searchBox.value = ""; render();
});
searchBox.addEventListener("input", render);

// --- customize form ---
const modal = document.getElementById("modal"), mSize = document.getElementById("m-size"), mTemp = document.getElementById("m-temp"),
      mQty = document.getElementById("m-qty"), mAddons = document.getElementById("m-addons");
let chosen = null;

grid.addEventListener("click", e => {
  const btn = e.target.closest("button[data-i]");
  if (!btn) return;
  chosen = PRODUCTS[btn.dataset.i];
  document.getElementById("m-name").textContent = chosen.name;
  if (!chosen.available) return;
  mSize.innerHTML = chosen.prices.length > 1
    ? `<option value="0">Tall (${peso(chosen.prices[0])})</option><option value="1">Grande (${peso(chosen.prices[1])})</option>`
    : `<option value="0">Regular (${peso(chosen.prices[0])})</option>`;
  const canBeHot = chosen.supportsHot;
  mTemp.innerHTML = canBeHot ? (chosen.name.startsWith("Hot") ? "<option>Hot</option><option>Iced</option>" : "<option>Iced</option><option>Hot</option>") : "<option>Iced</option>";
  mAddons.innerHTML = (ADDONS.length ? "<legend>Add-ons</legend>" : "") + ADDONS.map((a, n) => `<label class="addon"><input type="checkbox" value="${n}"> ${esc(a.name)} (+${peso(a.price)})</label>`).join("");
  mQty.value = 1; updateTotal(); modal.hidden = false;
});

// Price of ONE item (size + add-ons)
function unitPrice() {
  let price = chosen.prices[+mSize.value];
  mAddons.querySelectorAll("input:checked").forEach(c => price += ADDONS[c.value].price);
  if (mTemp.value === "Hot") price += Store.HOT_SURCHARGE;   // Hot adds a fixed surcharge
  return price;
}
function updateTotal() {
  document.getElementById("m-total").textContent = peso(unitPrice() * (+mQty.value || 1));
}
document.getElementById("m-form").addEventListener("input", updateTotal);
document.getElementById("m-close").addEventListener("click", () => modal.hidden = true);
modal.addEventListener("click", e => { if (e.target === modal) modal.hidden = true; });

document.getElementById("m-form").addEventListener("submit", e => {
  e.preventDefault();
  const addons = [...mAddons.querySelectorAll("input:checked")].map(c => ADDONS[c.value].name);
  addToCart({
    name: chosen.name,
    size: chosen.prices.length > 1 ? (mSize.value === "0" ? "tall" : "grande") : "regular",
    temp: mTemp.value.toLowerCase(), addons, qty: Math.max(1, +mQty.value || 1), unit: unitPrice()
  });
  modal.hidden = true; toast("Added to cart");
});
render();
