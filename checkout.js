// ===== Checkout, order confirmation, My Orders =====
const STEPS = ["pending", "preparing", "ready", "completed"];

// Is the shop open at this date and time? Mon-Fri 4PM-12AM, Sat-Sun 4PM-1AM
function isOpenAt(dateStr, timeStr) {
  const [h, m] = timeStr.split(":").map(Number);
  const mins = h * 60 + m, day = new Date(dateStr + "T00:00").getDay();
  // after-midnight hours (00:00-01:00) belong to Saturday / Sunday night, so they fall on Sun or Mon
  return mins >= 960 || (mins <= 60 && (day === 0 || day === 1));
}

// ---------- Checkout page ----------
const form = document.getElementById("checkout-form");
if (form) {
  const cart = getCart();
  const me = Auth.session();
  if (!me) {
    // Visitors may build a cart, but must sign in to order (the cart stays in their browser)
    location.href = "login.html?next=checkout.html";
  } else if (cart.length === 0) {
    location.href = "cart.html";
  } else {
    const total = cart.reduce((s, i) => s + i.unit * i.qty, 0);
    document.getElementById("co-count").textContent = cart.reduce((s, i) => s + i.qty, 0) + " item(s)";
    document.getElementById("co-items").innerHTML = cart.map(i =>
      `<div class="sum-row"><span>${i.qty}× ${Store.esc(i.name)} <small class="muted">${i.size} ${i.temp}</small></span><span>${peso(i.unit * i.qty)}</span></div>`).join("");
    document.getElementById("co-total").textContent = peso(total);
    const today = new Date(); today.setMinutes(today.getMinutes() - today.getTimezoneOffset());
    document.getElementById("pickup-date").min = today.toISOString().slice(0, 10);

    form.addEventListener("submit", e => {
      e.preventDefault();
      const date = document.getElementById("pickup-date").value, time = document.getElementById("pickup-time").value;
      const err = document.getElementById("co-error");
      if (me.role !== "customer") { err.textContent = "Only customer accounts can place orders."; return; }
      if (!date || !time) { err.textContent = "Choose a pickup date and time."; return; }
      if (!isOpenAt(date, time)) { err.textContent = "Choose a time within our opening hours."; return; }
      if (new Date(date + "T" + time) - Date.now() < 15 * 60000) { err.textContent = "Pickup must be at least 15 minutes from now."; return; }
      const taken = new Set(getOrders().map(o => o.number));
      let number; do { number = "98-" + Math.floor(1000 + Math.random() * 9000); } while (taken.has(number));
      const order = {
        number,
        items: cart, total, date, time, status: "pending",
        customer: me.name, email: me.email, createdAt: new Date().toISOString(),
        payment: form.payment.value, notes: document.getElementById("notes").value.trim()
      };
      const orders = getOrders(); orders.unshift(order);
      localStorage.setItem(ORDERS_KEY, JSON.stringify(orders));
      localStorage.setItem("last98", order.number);
      saveCart([]);
      location.href = "order-confirmation.html";
    });
  }
}

// ---------- Order confirmation page ----------
const confirmBox = document.getElementById("confirm-box");
if (confirmBox) {
  const order = getOrders().find(o => o.number === localStorage.getItem("last98"));
  if (!order) {
    confirmBox.innerHTML = `<h1>No recent order</h1><p><a class="btn" href="menu.html">Start an order</a></p>`;
  } else {
    document.getElementById("order-number").textContent = order.number;
    document.getElementById("pay-note").textContent = order.payment === "cash"
      ? "Pay with cash at the store when you pick up your order."
      : "Pay with the store's QR code when you pick up your order.";
    document.getElementById("steps").innerHTML = STEPS.map(s => `<li class="${STEPS.indexOf(s) <= STEPS.indexOf(order.status) ? "done" : ""}">${s}</li>`).join("");
  }
}

// ---------- My Orders page ----------
const ordersBox = document.getElementById("orders-list");
if (ordersBox) {
  const me = Auth.session();
  if (!me) location.href = "login.html?next=orders.html";
  // customers only see their own orders (older orders without an email are kept visible)
  const mine = o => !o.email || (me && o.email === me.email);
  function renderOrders() {
    const orders = getOrders().filter(mine);
    ordersBox.innerHTML = orders.length === 0
      ? `<div class="card empty"><h2>No orders yet</h2><a class="btn" href="menu.html">Start an order</a></div>`
      : orders.map((o, n) => `
        <article class="card order-card">
          <div class="cart-row"><h3>Order ${o.number}</h3><span class="status">${o.status}</span></div>
          <p class="muted">Pickup: ${o.date} at ${o.time} · ${o.payment === "cash" ? "Cash" : "Online Payment (QR)"}</p>
          ${o.items.map(i => `<div class="sum-row"><span>${i.qty}× ${Store.esc(i.name)} <small class="muted">${i.size} ${i.temp}</small></span><span>${peso(i.unit * i.qty)}</span></div>`).join("")}
          ${o.notes ? `<p class="muted">Notes: ${Store.esc(o.notes)}</p>` : ""}
          <div class="sum-row"><strong>Total</strong><strong>${peso(o.total)}</strong></div>
          ${o.status === "pending" ? `<button class="link-btn" data-cancel="${o.number}">Cancel order</button>` : ""}
        </article>`).join("");
  }
  ordersBox.addEventListener("click", e => {
    const n = e.target.dataset.cancel;
    if (n === undefined) return;
    const orders = getOrders(), target = orders.find(o => o.number === n && mine(o));
    if (!target || target.status !== "pending") return;   // only the owner, and only while Pending
    target.status = "cancelled";
    localStorage.setItem(ORDERS_KEY, JSON.stringify(orders)); renderOrders();
  });
  renderOrders();
}
