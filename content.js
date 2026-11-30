// ===== Fills public pages with content managed in the Admin dashboard =====
(function () {
  const esc = Store.esc, $ = id => document.getElementById(id);

  // Site Content keys (about, mission, vision, audience, hours)
  const content = Store.load("content");
  document.querySelectorAll("[data-content]").forEach(el => {
    const v = content[el.dataset.content];
    if (v) el.innerHTML = esc(v).replace(/\n/g, "<br>");
  });

  // Home: featured / best-selling items
  const featured = $("featured");
  if (featured) {
    const { products } = Store.publicMenu();
    const list = products.filter(p => p.featured);
    featured.innerHTML = list.length ? list.map(p => `
      <article class="card product"><img src="${esc(p.img)}" alt="${esc(p.name)}"><div class="info"><span class="badge">Best seller</span><h3>${esc(p.name)}</h3>
      <p class="desc">${esc(p.desc)}</p><div class="buy"><span class="price">${p.prices[0] === 0 ? "Details coming soon" : p.prices.map(Store.peso).join(" / ")}</span><a class="btn small" href="menu.html">View Menu</a></div></div></article>`).join("")
      : `<p class="muted">Best sellers will appear here soon.</p>`;
  }

  // Blog / News (published posts, newest first)
  const blog = $("blog-grid");
  if (blog) {
    const posts = Store.load("posts").filter(p => p.status === "Published").sort((a, b) => new Date(b.date) - new Date(a.date));
    blog.innerHTML = posts.length ? posts.map(p => `
      <article class="card post">${p.image ? `<img src="${esc(p.image)}" alt="${esc(p.title)}">` : ""}<span class="badge">Announcement</span><h3>${esc(p.title)}</h3>
      <p class="muted">${esc(p.excerpt)}</p><button class="btn small" type="button" data-post="${p.id}">Read post →</button></article>`).join("")
      : `<div class="card empty"><h2>No posts yet</h2><p class="muted">Check back soon for news and promos.</p></div>`;
    blog.addEventListener("click", e => {
      const btn = e.target.closest("[data-post]"); if (!btn) return;
      const p = posts.find(x => x.id === +btn.dataset.post); if (!p) return;
      const modal = document.createElement("div"); modal.className = "modal";
      modal.innerHTML = `<div class="card" style="width:min(640px,100%);max-height:92vh;overflow-y:auto"><p class="muted">${Store.fmtDate(p.date)}</p><h2>${esc(p.title)}</h2>
        ${p.image ? `<img src="${esc(p.image)}" alt="" style="border-radius:8px;margin-bottom:12px;width:100%">` : ""}
        <p>${esc(p.body).replace(/\n/g, "<br>")}</p>
        ${/^https?:\/\//.test(p.social) ? `<p><a class="btn small outline" href="${esc(p.social)}" target="_blank" rel="noopener">See it on social media</a></p>` : ""}
        <button class="btn outline" type="button">Close</button></div>`;
      modal.addEventListener("click", ev => { if (ev.target === modal || ev.target.tagName === "BUTTON") modal.remove(); });
      document.body.appendChild(modal);
    });
  }

  // Gallery
  const gal = $("gallery-grid");
  if (gal) {
    const imgs = Store.load("gallery");
    gal.innerHTML = imgs.length ? imgs.map((g, i) => `<img src="${esc(g.src)}" alt="${esc(g.caption || "Gallery photo " + (i + 1))}" title="${esc(g.caption)}" loading="lazy">`).join("") : `<p class="muted">No photos yet.</p>`;
  }
})();
