// ===== Shared "database" layer (localStorage) used by the public site AND the admin dashboard =====
// Everything the admin edits (menu, add-ons, categories, blog, gallery, site content, messages, users)
// lives here, and the public pages read from the same place, so the two always stay in sync.
// NOTE: this is a front-end demo store. A real deployment would replace these calls with API/MySQL calls.
const Store = (function () {
  const PFX = "db98_";
  const HOT_SURCHARGE = 10;

  // ---------- helpers ----------
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const slugify = s => String(s).toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  const peso = n => "₱" + Number(n).toLocaleString("en-PH");
  function fmtTime(t) { if (!t) return ""; const [h, m] = t.split(":").map(Number); return ((h % 12) || 12) + ":" + String(m).padStart(2, "0") + (h >= 12 ? " PM" : " AM"); }
  function fmtDate(iso) { if (!iso) return ""; const d = new Date(iso); return isNaN(d) ? iso : d.toLocaleDateString("en-PH", { year: "numeric", month: "short", day: "numeric" }); }
  function fmtDateTime(iso) { const d = new Date(iso); return isNaN(d) ? "" : fmtDate(iso) + " · " + d.toLocaleTimeString("en-PH", { hour: "numeric", minute: "2-digit" }); }

  // Small synchronous SHA-256 (demo-grade password hashing; a real backend uses bcrypt, see VR-G7)
  function sha256(str) {
    str = unescape(encodeURIComponent(str));
    const rr = (v, a) => (v >>> a) | (v << (32 - a)), max = Math.pow(2, 32);
    let result = "", i, j; const words = [], bitLen = str.length * 8;
    const hash = [], k = []; let pc = 0; const comp = {};
    for (let c = 2; pc < 64; c++) if (!comp[c]) { for (i = 0; i < 313; i += c) comp[i] = c; hash[pc] = (Math.pow(c, .5) * max) | 0; k[pc++] = (Math.pow(c, 1 / 3) * max) | 0; }
    str += "\x80"; while (str.length % 64 - 56) str += "\x00";
    for (i = 0; i < str.length; i++) words[i >> 2] |= str.charCodeAt(i) << ((3 - i) % 4) * 8;
    words[words.length] = (bitLen / max) | 0; words[words.length] = bitLen;
    let h = hash.slice(0, 8);
    for (j = 0; j < words.length;) {
      const w = words.slice(j, j += 16), old = h; h = h.slice(0, 8);
      for (i = 0; i < 64; i++) {
        const w15 = w[i - 15], w2 = w[i - 2], a = h[0], e = h[4];
        const t1 = h[7] + (rr(e, 6) ^ rr(e, 11) ^ rr(e, 25)) + ((e & h[5]) ^ (~e & h[6])) + k[i] +
          (w[i] = i < 16 ? w[i] : (w[i - 16] + (rr(w15, 7) ^ rr(w15, 18) ^ (w15 >>> 3)) + w[i - 7] + (rr(w2, 17) ^ rr(w2, 19) ^ (w2 >>> 10))) | 0);
        const t2 = (rr(a, 2) ^ rr(a, 13) ^ rr(a, 22)) + ((a & h[1]) ^ (a & h[2]) ^ (h[1] & h[2]));
        h = [(t1 + t2) | 0].concat(h); h[4] = (h[4] + t1) | 0;
      }
      for (i = 0; i < 8; i++) h[i] = (h[i] + old[i]) | 0;
    }
    for (i = 0; i < 8; i++) for (j = 3; j + 1; j--) { const b = (h[i] >> (j * 8)) & 255; result += (b < 16 ? "0" : "") + b.toString(16); }
    return result;
  }
  const hashPassword = (email, pw) => sha256("98brew|" + String(email).toLowerCase() + "|" + pw);

  // ---------- default (seed) data ----------
  const CAT_SEED = [
    ["Espresso Based", "espresso"], ["Matcha Series", "matcha"], ["Non-Coffee", "noncoffee"],
    ["Frappuccino / Blended", "frappe"], ["Lemonade", "lemonade"], ["Food", "food"],
  ];
  // Name | Tall (or only) price | Grande price
  const RAW = {
    "Espresso Based": "Americano|89|99,Caramel Macchiato|99|115,Spanish Oat Latte|110|125,Brown Sugar Iced Shaken Espresso|110|125,Dirty Matcha|115|135,Aèrocano|99|109,Café Mocha|99|115,Cinnamon Latte|110|125,Vanilla Iced Shaken Espresso|110|125,Chocnut Latte|115|135,Café Latte|99|109,White Mocha|99|115,Salted Caramel|110|125,Biscoff Latte|115|135,Coffee Jelly Latte|115|135",
    "Matcha Series": "Matcha Latte|125,Seasalt Matcha|125,Strawberry Matcha|140,Ube Matcha|140",
    "Non-Coffee": "Strawberry Milk|100,Blueberry Milk|100,Ube Milk|110,Hot Chocolate|110,Hot White Chocolate|110,Oreo Luxe|110,Milo Supreme|110,Chocnut Supreme|120",
    "Frappuccino / Blended": "Mocha Frappe|140,Vanilla Frappe|140,Caramel Frappe|140,Oreo Frappe|140,Chocolate Chip Cream|170,Java Chip Frappe|170,Strawberry Frappe|170,Matcha Frappe|170,Biscoff Frappe|170,Ube Frappe|170",
    "Lemonade": "Original Lemonade|89,Lychee Lemonade|89,Strawberry Lemonade|89,Blueberry Lemonade|89,Passionfruit Lemonade|89",
    "Food": "Food Item 1|0,Food Item 2|0,Food Item 3|0",
  };
  const FEATURED = ["Spanish Oat Latte", "Oreo Frappe", "Seasalt Matcha"];
  function describe(cat, name) {
    const n = name.toLowerCase();
    if (cat === "Espresso Based") { if (name === "Dirty Matcha") return "A refreshing drink centered on matcha flavor."; return n.includes("latte") ? `A smooth ${n} made for a relaxed break.` : `A satisfying ${n} to enjoy your way.`; }
    if (cat === "Matcha Series") return name === "Matcha Latte" ? "A smooth matcha latte made for a relaxed break." : "A refreshing drink centered on matcha flavor.";
    if (cat === "Non-Coffee") return `A satisfying ${n} to enjoy your way.`;
    if (cat === "Frappuccino / Blended") return `A cold, blended ${n} treat.`;
    if (cat === "Lemonade") return `A bright, refreshing ${n}.`;
    return "Details coming soon";
  }
  const defaults = {
    categories: () => CAT_SEED.map(([name, img], i) => ({ id: i + 1, name, slug: slugify(name), sort: i, img })),
    menu: () => {
      const out = []; let id = 1;
      CAT_SEED.forEach(([cat], ci) => RAW[cat].split(",").forEach(row => {
        const [name, p1, p2] = row.split("|");
        out.push({ id: id++, cat: ci + 1, name, desc: describe(cat, name), prices: p2 ? [+p1, +p2] : [+p1],
          available: true, featured: FEATURED.includes(name), supportsHot: !["Frappuccino / Blended", "Lemonade", "Food"].includes(cat), image: "" });
      }));
      return out;
    },
    addons: () => [["Espresso Shot", 25], ["Syrup", 15], ["Sub-oat", 50], ["Whipped Cream", 25], ["Heavy Cream", 20]].map(([name, price], i) => ({ id: i + 1, name, price, available: true })),
    posts: () => [
      ["Welcome to The 98 Brew online", "welcome", "Watch this space for new drinks, food items, and café promos.", "blog-01"],
      ["New drinks and café updates", "new-drinks", "Follow upcoming drink releases and seasonal updates.", "blog-02"],
      ["Food and promo announcements", "food-and-promos", "See the latest food additions and special promotions.", "blog-03"],
    ].map(([title, slug, excerpt, img], i) => ({ id: i + 1, title, slug, excerpt, body: excerpt + " Pickup ordering is now open every day from 4:00 PM. Follow our Facebook and Instagram pages for the latest news.", status: "Published", date: new Date(2026, 0, 10 + i).toISOString(), image: `images/blog/${img}.svg`, social: "" })),
    gallery: () => Array.from({ length: 8 }, (_, i) => ({ id: i + 1, src: `images/gallery/gallery-0${i + 1}.svg`, caption: "" })),
    content: () => ({
      about: "The owner of The 98 Brew was born in 1998. After graduating, her first job was as a barista at Starbucks, where she discovered her passion for coffee. That experience inspired her to open The 98 Brew and create a place of her own for the community.",
      mission: "To foster closeness and connection among people, as a gathering place during both happy moments and times of misunderstanding or conflict, to build meaningful relationships.",
      vision: "The café is a cozy lounge with yellow-toned lighting where people can study, socialize, or unwind. It sits in the middle of a basketball court near schools, with a view of children playing outside.",
      audience: "Students, office workers, and parents from the surrounding community.",
      hours: "Monday–Friday: 4:00 PM–12:00 midnight\nSaturday–Sunday: 4:00 PM–1:00 AM",
    }),
    messages: () => [],
    subscribers: () => [],
    users: () => [{ id: 1, name: "Café Admin", email: "admin@the98brew.com", pass: hashPassword("admin@the98brew.com", "Admin@98brew"), role: "admin", phone: "" }],
  };

  // ---------- generic load / save ----------
  function load(key) {
    let raw = null;
    try { raw = localStorage.getItem(PFX + key); } catch (e) {}
    if (raw) { try { return JSON.parse(raw); } catch (e) {} }
    const v = defaults[key](); save(key, v); return v;
  }
  function save(key, value) {
    try { localStorage.setItem(PFX + key, JSON.stringify(value)); return true; }
    catch (e) { return false; } // e.g. storage full after big image uploads
  }
  const nextId = arr => arr.reduce((m, x) => Math.max(m, x.id || 0), 0) + 1;

  // Orders are created by checkout.js under the original key
  const orders = () => { try { return JSON.parse(localStorage.getItem("orders98") || "[]"); } catch (e) { return []; } };
  const saveOrders = list => { try { localStorage.setItem("orders98", JSON.stringify(list)); return true; } catch (e) { return false; } };

  // ---------- public-site conveniences ----------
  function catOf(item) { return load("categories").find(c => c.id === item.cat); }
  // Menu as the public menu page needs it (sorted categories + products)
  function publicMenu() {
    const cats = [...load("categories")].sort((a, b) => a.sort - b.sort);
    const products = load("menu").map(m => { const c = cats.find(x => x.id === m.cat); return { ...m, catName: c ? c.name : "", img: m.image || `images/drinks/${c ? c.img : "food"}.svg` }; });
    return { cats, products };
  }
  function addMessage(m) {
    const list = load("messages");
    list.unshift({ id: nextId(list), ...m, unread: true, createdAt: new Date().toISOString() });
    return save("messages", list);
  }
  // Returns "added" | "exists" | "failed"
  function subscribe(email) {
    const list = load("subscribers"); email = email.trim().toLowerCase();
    if (list.some(s => s.email === email)) return "exists";
    list.push({ id: nextId(list), email });
    return save("subscribers", list) ? "added" : "failed";
  }

  return { esc, slugify, peso, fmtTime, fmtDate, fmtDateTime, hashPassword, load, save, nextId, orders, saveOrders, publicMenu, catOf, addMessage, subscribe, HOT_SURCHARGE };
})();
