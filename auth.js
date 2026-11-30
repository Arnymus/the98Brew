// ===== Sign in / sign up / sessions (front-end demo, data kept in Store "users") =====
// Rules from the Business Rules: Customer/Admin roles, sign-up always creates a Customer,
// generic login error, 7-day session, 5 failed logins per 15 minutes.
const Auth = (function () {
  const KEY = "session98", WEEK = 7 * 24 * 3600 * 1000;

  function session() {
    try {
      const s = JSON.parse(localStorage.getItem(KEY) || "null");
      if (!s) return null;
      if (s.exp < Date.now()) { localStorage.removeItem(KEY); return null; }
      return s;
    } catch (e) { return null; }
  }
  function start(u) { localStorage.setItem(KEY, JSON.stringify({ id: u.id, name: u.name, email: u.email, role: u.role, exp: Date.now() + WEEK })); }
  function logout() { localStorage.removeItem(KEY); }

  function failures(email) {
    const all = JSON.parse(localStorage.getItem("loginfail98") || "{}");
    all[email] = (all[email] || []).filter(t => Date.now() - t < 15 * 60000);
    return { all, list: all[email] };
  }
  function login(email, password) {
    email = email.trim().toLowerCase();
    const f = failures(email);
    if (f.list.length >= 5) return { ok: false, error: "Too many login attempts. Please try again later." };
    const u = Store.load("users").find(x => x.email === email);
    if (!u || u.pass !== Store.hashPassword(email, password)) {
      f.list.push(Date.now()); f.all[email] = f.list; localStorage.setItem("loginfail98", JSON.stringify(f.all));
      return { ok: false, error: "Invalid email or password." }; // never reveal which one was wrong
    }
    f.all[email] = []; localStorage.setItem("loginfail98", JSON.stringify(f.all));
    start(u); return { ok: true, user: u };
  }
  function signup(name, email, password) {
    name = name.trim(); email = email.trim().toLowerCase();
    if (name.length < 2 || name.length > 100) return { ok: false, field: "name", error: "Name must be 2 to 100 characters." };
    if (!/^\S+@\S+\.\S+$/.test(email) || email.length > 190) return { ok: false, field: "email", error: "Please enter a valid email." };
    if (password.length < 8 || password.length > 72) return { ok: false, field: "pass", error: "Password must be 8 to 72 characters." };
    const users = Store.load("users");
    if (users.some(u => u.email === email)) return { ok: false, field: "email", error: "This email is already registered." };
    users.push({ id: Store.nextId(users), name, email, pass: Store.hashPassword(email, password), role: "customer", phone: "" }); // role is always customer
    return Store.save("users", users) ? { ok: true } : { ok: false, error: "Could not save your account (storage is full)." };
  }

  // ---- wire up login.html / signup.html ----
  function fieldError(field, msg) {
    let s = field.nextElementSibling;
    if (!s || !s.classList.contains("error")) { s = document.createElement("span"); s.className = "error"; field.after(s); }
    s.textContent = msg;
  }
  document.addEventListener("DOMContentLoaded", () => {
    const lf = document.getElementById("login-form"), sf = document.getElementById("signup-form");
    if (lf) lf.addEventListener("submit", e => {
      e.preventDefault();
      const em = document.getElementById("l-email"), pw = document.getElementById("l-pass"), msg = lf.querySelector(".form-msg");
      fieldError(em, ""); fieldError(pw, ""); msg.textContent = ""; msg.style.color = "";
      if (!em.value.trim() || !pw.value) { msg.style.color = "#b3261e"; msg.textContent = "Email and password are required."; return; }
      const r = login(em.value, pw.value);
      if (!r.ok) { msg.style.color = "#b3261e"; msg.textContent = r.error; return; }
      msg.textContent = "Signed in! Redirecting…";
      const next = new URLSearchParams(location.search).get("next");
      setTimeout(() => location.href = r.user.role === "admin" ? "admin.html" : (next && /^[a-z-]+\.html$/.test(next) ? next : "index.html"), 600);
    });
    if (sf) sf.addEventListener("submit", e => {
      e.preventDefault();
      const f = { name: document.getElementById("s-name"), email: document.getElementById("s-email"), pass: document.getElementById("s-pass") }, msg = sf.querySelector(".form-msg");
      Object.values(f).forEach(x => fieldError(x, "")); msg.textContent = ""; msg.style.color = "";
      const r = signup(f.name.value, f.email.value, f.pass.value);
      if (!r.ok) { if (r.field) fieldError(f[r.field], r.error); else { msg.style.color = "#b3261e"; msg.textContent = r.error; } return; }
      msg.textContent = "Account created! Redirecting to sign in…";
      setTimeout(() => location.href = "login.html", 800);
    });
  });
  return { session, login, signup, logout };
})();
