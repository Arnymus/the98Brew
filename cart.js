// ===== Cart: add, remove, quantity, totals =====
// Add an item (same drink + options just increases the quantity)
function addToCart(item) {
  const cart = getCart();
  const key = [item.name, item.size, item.temp, item.addons.join("+")].join("|");
  const found = cart.find(i => i.key === key);
  if (found) found.qty += item.qty; else cart.push({...item, key});
  saveCart(cart);
}

// Draw the cart page
function renderCart() {
  const layout = document.getElementById("cart-layout");
  if (!layout) return;
  const cart = getCart();
  if (cart.length === 0) {
    layout.innerHTML = `<div class="card empty"><h2>Your cart is empty</h2><a class="btn" href="menu.html">Browse menu</a></div>`;
    return;
  }
  document.getElementById("cart-items").innerHTML = cart.map((item, n) => `
    <div class="card cart-row">
      <div><h3>${item.name}</h3>
        <small>${item.size} ${item.temp}${item.addons.length ? " · " + item.addons.join(", ") : ""}</small>
        <small>${peso(item.unit)} each</small></div>
      <div class="cart-actions">
        <span class="qty"><button data-act="dec" data-n="${n}" aria-label="Decrease">−</button> ${item.qty}
          <button data-act="inc" data-n="${n}" aria-label="Increase">+</button></span>
        <strong>${peso(item.unit * item.qty)}</strong>
        <button class="link-btn" data-act="rm" data-n="${n}">Remove</button></div>
    </div>`).join("");
  const total = cart.reduce((s, i) => s + i.unit * i.qty, 0);
  document.getElementById("cart-sub").textContent = peso(total);
  document.getElementById("cart-total").textContent = peso(total);
}

document.addEventListener("click", e => {
  const btn = e.target.closest("button[data-act]");
  if (!btn) return;
  const cart = getCart(), n = +btn.dataset.n;
  if (btn.dataset.act === "inc") cart[n].qty++;
  if (btn.dataset.act === "dec") cart[n].qty = Math.max(1, cart[n].qty - 1);
  if (btn.dataset.act === "rm") cart.splice(n, 1);
  saveCart(cart); renderCart();
});
renderCart();
