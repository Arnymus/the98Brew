// ===== Admin dashboard (vanilla JS port of the React/Next.js admin) =====
// Reads and writes the same Store the public pages use, so changes show up on the live site immediately.
(function () {
  'use strict';
  const esc = Store.esc, peso = Store.peso, $ = id => document.getElementById(id);
  const root = $('admin-root'), drawerRoot = $('drawer-root'), confirmRoot = $('confirm-root');
  const me = Auth.session();

  // ---------- access control: Admin only (VR-AC4) ----------
  if (!me || me.role !== 'admin') {
    root.innerHTML = `<main class="admin-denied"><div><span>403</span><h1>Admin access only</h1>
      <p>This dashboard is reserved for The 98 Brew administrators.</p>
      <div class="btns"><a class="button button-primary" href="index.html">Back to Home</a>${me ? '' : '<a class="button button-secondary" href="login.html">Sign in</a>'}</div></div></main>`;
    return;
  }

  // ---------- constants & small helpers ----------
  const NAV = [['overview', 'Overview'], ['orders', 'Orders'], ['menu', 'Menu'], ['addons', 'Add-ons'], ['categories', 'Categories'], ['blog', 'Blog'], ['gallery', 'Gallery'], ['content', 'Site Content'], ['messages', 'Messages']];
  const STATUSES = ['pending', 'preparing', 'ready', 'completed', 'cancelled'];
  const FLOW = ['pending', 'preparing', 'ready', 'completed'];
  const CONTENT_KEYS = [['about', 'About story'], ['mission', 'Mission'], ['vision', 'Vision'], ['audience', 'Audience'], ['hours', 'Opening hours']];
  const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
  const P = {
    overview: '<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>',
    orders: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2V3Z"/><path d="M9 8h6M9 12h6"/>',
    menu: '<path d="M4 5h16M4 12h16M4 19h16"/><circle cx="7" cy="5" r="1"/>',
    addons: '<path d="M12 3v18M3 12h18"/><circle cx="12" cy="12" r="9"/>',
    categories: '<path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z"/>',
    blog: '<path d="M5 4h14v16H5z"/><path d="M8 8h8M8 12h8M8 16h5"/>',
    gallery: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m4 18 5-5 4 3 3-4 5 6"/>',
    content: '<path d="M6 3h9l3 3v15H6z"/><path d="M9 11h6M9 15h6"/>',
    messages: '<path d="M3 5h18v13H7l-4 3V5Z"/><path d="m7 9 5 4 5-4"/>',
    empty: '<path d="M4 7h16v13H4z"/><path d="M8 4h8M9 12h6"/>',
    close: '<path d="m6 6 12 12M18 6 6 18"/>',
    sort: '<path d="m8 9 4-4 4 4M16 15l-4 4-4-4"/>',
  };
  const ico = n => `<svg viewBox="0 0 24 24" aria-hidden="true" class="admin-icon">${P[n] || P.empty}</svg>`;
  const pickupDate = o => Store.fmtDate(o.date + 'T00:00');
  const pickupText = o => `${pickupDate(o)} · ${Store.fmtTime(o.time)}`;
  const payText = p => p === 'cash' ? 'Cash (pay at pickup)' : 'Online Payment via store QR (pay at pickup)';
  const parsePrice = s => { s = String(s).trim(); if (!/^\d+(\.\d{1,2})?$/.test(s)) return null; const n = +s; return n <= 99999.99 ? n : null; };
  const isToday = iso => iso && new Date(iso).toDateString() === new Date().toDateString();

  let view = NAV.some(n => n[0] === location.hash.slice(1)) ? location.hash.slice(1) : 'overview';
  let drawer = null;            // { type, id } while a side panel is open
  let confirmState = null;      // { kind, id } while the confirm dialog is open
  let pendingImage;             // image chosen in the open form (data URL)
  const tstate = {};            // sort / page state per table
  const filters = { status: 'all', date: '' };
  let toastTimer;

  function notify(msg) {
    $('admin-toast-text').textContent = msg; $('admin-toast').classList.add('show');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => $('admin-toast').classList.remove('show'), 2800);
  }
  function persist(key, val) {
    if (Store.save(key, val)) return true;
    notify('Could not save: browser storage is full. Try a smaller image.'); return false;
  }

  // ---------- reusable pieces ----------
  const badge = s => `<span class="admin-status status-${esc(String(s).toLowerCase())}">${esc(cap(String(s)))}</span>`;
  const toggle = (on, act, id, label) => `<button type="button" class="admin-toggle ${on ? 'on' : ''}" role="switch" aria-checked="${on}" aria-label="${esc(label)}" data-act="${act}" data-id="${esc(id)}"><span></span></button>`;
  const stat = (label, value, detail) => `<article class="admin-stat-card"><p>${label}</p><strong>${value}</strong><small>${detail}</small></article>`;
  const head = (kicker, title, right = '') => `<div class="admin-section-head"><div><span class="admin-kicker">${kicker}</span><h2>${title}</h2></div>${right}</div>`;

  function table(id, rows, cols, o = {}) {
    const st = tstate[id] || (tstate[id] = { key: o.sortKey || null, dir: o.dir || 'asc', page: 1 });
    if (!rows.length) return `<div class="admin-empty">${ico('empty')}<h3>${o.empty || 'Nothing here yet.'}</h3>${o.emptyAction || ''}</div>`;
    let list = [...rows];
    if (st.key) {
      const c = cols.find(x => x.key === st.key), val = r => c && c.sort ? c.sort(r) : r[st.key];
      list.sort((a, b) => { const x = val(a), y = val(b); const cmp = typeof x === 'number' && typeof y === 'number' ? x - y : String(x ?? '').localeCompare(String(y ?? ''), undefined, { numeric: true }); return st.dir === 'asc' ? cmp : -cmp; });
    }
    const size = o.size || 8, pages = Math.max(1, Math.ceil(list.length / size)); if (st.page > pages) st.page = pages;
    const vis = list.slice((st.page - 1) * size, st.page * size);
    return `<div class="admin-table-scroll"><table class="admin-table"><thead><tr>${cols.map(c => c.nosort ? `<th><span class="plain">${c.label}</span></th>` : `<th><button type="button" data-act="sort" data-t="${id}" data-k="${c.key}">${c.label}${ico('sort')}</button></th>`).join('')}</tr></thead>
      <tbody>${vis.map(r => `<tr ${o.rowAct ? `class="clickable" data-act="${o.rowAct}" data-id="${esc(r.id)}"` : ''}>${cols.map(c => `<td>${c.render ? c.render(r) : esc(r[c.key] ?? '')}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
      <div class="admin-pagination"><span>Showing ${(st.page - 1) * size + 1}–${Math.min(st.page * size, list.length)} of ${list.length}</span>
      <div><button type="button" data-act="page" data-t="${id}" data-d="-1" ${st.page === 1 ? 'disabled' : ''}>Previous</button><span>${st.page} / ${pages}</span><button type="button" data-act="page" data-t="${id}" data-d="1" ${st.page === pages ? 'disabled' : ''}>Next</button></div></div>`;
  }
  const rowActions = (editAct, delAct, id) => `<div class="admin-row-actions"><button type="button" class="admin-row-action" data-act="${editAct}" data-id="${esc(id)}">Edit</button><button type="button" class="admin-row-action danger" data-act="${delAct}" data-id="${esc(id)}">Delete</button></div>`;

  // form helpers
  function field(id, label, o = {}) {
    const v = esc(o.value ?? '');
    const input = o.type === 'textarea' ? `<textarea id="f-${id}" ${o.max ? `maxlength="${o.max}"` : ''} placeholder="${esc(o.placeholder || '')}">${v}</textarea>`
      : o.type === 'select' ? `<select id="f-${id}">${(o.options || []).map(([val, text]) => `<option value="${esc(val)}" ${String(val) === String(o.value) ? 'selected' : ''}>${esc(text)}</option>`).join('')}</select>`
      : `<input id="f-${id}" type="${o.type || 'text'}" ${o.type === 'number' ? 'min="0" step="0.01" inputmode="decimal"' : ''} ${o.max ? `maxlength="${o.max}"` : ''} value="${v}" placeholder="${esc(o.placeholder || '')}">`;
    return `<label class="admin-field ${o.full ? 'full' : ''}" for="f-${id}"><span>${label}</span>${input}${o.hint ? `<small class="hint">${o.hint}</small>` : ''}<small class="field-err" id="e-${id}"></small></label>`;
  }
  const switchField = (id, label, on, full) => `<div class="admin-toggle-field ${full ? 'full' : ''}">${label}<button type="button" id="t-${id}" class="admin-toggle ${on ? 'on' : ''}" role="switch" aria-checked="${on}" aria-label="${esc(label)}" data-act="flip"><span></span></button></div>`;
  const isOn = id => $('t-' + id).classList.contains('on');
  const imageField = current => `<label class="admin-upload-field"><span>Image (JPEG, PNG or WebP, up to 5 MB)</span><input type="file" id="f-image" accept="image/jpeg,image/png,image/webp"><span class="admin-upload-preview" id="img-prev" ${current ? `style="background-image:url('${esc(current)}')"` : ''}>${current ? '' : 'Choose an image'}</span><small class="field-err" id="e-image"></small></label>`;
  function setErr(id, msg) { const e = $('e-' + id); if (!e) return; e.textContent = msg; e.parentElement.classList.toggle('has-error', !!msg); }
  const clearErrs = () => drawerRoot.querySelectorAll('.field-err').forEach(e => { e.textContent = ''; e.parentElement.classList.remove('has-error'); });

  // read a chosen image, shrink it (keeps browser storage small) and return a data URL
  function readImage(file) {
    return new Promise((resolve, reject) => {
      if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) return reject('Only JPEG, PNG, or WebP images are accepted.');
      if (file.size > 5 * 1024 * 1024) return reject('Images must be 5 MB or smaller.');
      const fr = new FileReader();
      fr.onerror = () => reject('Could not read that file.');
      fr.onload = () => { const img = new Image(); img.onerror = () => reject('That file is not a valid image.');
        img.onload = () => { const s = Math.min(1, 900 / Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
          const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height); resolve(c.toDataURL('image/jpeg', .82)); };
        img.src = fr.result; };
      fr.readAsDataURL(file);
    });
  }

  // ---------- data shortcuts ----------
  const orders = () => Store.orders().map(o => ({ ...o, id: o.number }));
  const usedItem = name => Store.orders().some(o => (o.items || []).some(i => i.name === name));
  const usedAddon = name => Store.orders().some(o => (o.items || []).some(i => (i.addons || []).includes(name)));
  const catName = id => (Store.load('categories').find(c => c.id === id) || {}).name || '—';
  const priceCell = (m, i) => m.prices[i] === undefined ? '—' : (m.prices[0] === 0 ? 'Not set' : peso(m.prices[i]));

  // ---------- screens ----------
  const orderCols = [
    { key: 'number', label: 'Order #', render: o => `<span class="order-number">${esc(o.number)}</span>` },
    { key: 'customer', label: 'Customer', render: o => esc(o.customer || 'Guest'), sort: o => o.customer || 'Guest' },
    { key: 'pickup', label: 'Pickup time', render: pickupText, sort: o => o.date + ' ' + o.time },
    { key: 'total', label: 'Total', render: o => peso(o.total), sort: o => o.total },
    { key: 'status', label: 'Status', render: o => badge(o.status) },
  ];
  const ordersEmpty = { empty: 'No orders yet.', emptyAction: '<p>Orders placed on the website will appear here.</p>' };

  function vOverview() {
    const all = orders(), today = all.filter(o => isToday(o.createdAt));
    const revenue = today.filter(o => o.status === 'completed').reduce((s, o) => s + o.total, 0);
    return `<div class="admin-stack"><div class="admin-stats">
      ${stat('Orders today', today.length, 'Placed today')}${stat('Pending orders', all.filter(o => o.status === 'pending').length, 'Needs attention')}
      ${stat('Revenue today', peso(revenue), 'Completed pickups')}${stat('Unread messages', Store.load('messages').filter(m => m.unread).length, 'New enquiries')}</div>
      <section class="admin-panel">${head('Live queue', 'Recent Orders', '<button type="button" class="button button-ghost" data-act="nav" data-id="orders">View all</button>')}
      ${table('recent', all.slice(0, 5), orderCols, { rowAct: 'open-order', size: 5, ...ordersEmpty })}</section></div>`;
  }
  function vOrders() {
    let list = orders();
    if (filters.status !== 'all') list = list.filter(o => o.status === filters.status);
    if (filters.date) list = list.filter(o => o.date === filters.date);
    return `<section class="admin-panel">${head('Pickup queue', 'Orders')}
      <div class="admin-filter-bar"><label>Status<select id="flt-status"><option value="all">All statuses</option>${STATUSES.map(s => `<option value="${s}" ${filters.status === s ? 'selected' : ''}>${cap(s)}</option>`).join('')}</select></label>
      <label>Pickup date<input type="date" id="flt-date" value="${esc(filters.date)}"></label></div>
      ${table('orders', list, orderCols, { rowAct: 'open-order', empty: filters.status !== 'all' || filters.date ? 'No orders match these filters.' : ordersEmpty.empty, emptyAction: filters.status !== 'all' || filters.date ? '<button type="button" class="button button-secondary" data-act="clear-filters">Clear filters</button>' : ordersEmpty.emptyAction })}</section>`;
  }
  function vMenu() {
    const cols = [
      { key: 'name', label: 'Item', render: m => `<span class="menu-item-cell"><i>${esc(m.name.slice(0, 1))}</i><span>${esc(m.name)}<small>${esc(catName(m.cat))}</small></span></span>` },
      { key: 'tall', label: 'Tall / Regular', render: m => priceCell(m, 0), sort: m => m.prices[0] },
      { key: 'grande', label: 'Grande', render: m => priceCell(m, 1), sort: m => m.prices[1] ?? -1 },
      { key: 'available', label: 'Available', render: m => toggle(m.available, 'toggle-menu-available', m.id, `Toggle ${m.name} availability`), sort: m => +m.available },
      { key: 'featured', label: 'Featured', render: m => toggle(m.featured, 'toggle-menu-featured', m.id, `Toggle ${m.name} featured`), sort: m => +m.featured },
      { key: 'actions', label: 'Actions', nosort: true, render: m => rowActions('edit-menu', 'del-menu', m.id) },
    ];
    return `<section class="admin-panel">${head('Catalog', 'Menu', '<button type="button" class="button button-primary" data-act="edit-menu" data-id="">+ Add item</button>')}${table('menu', Store.load('menu'), cols, { sortKey: 'name', size: 10, empty: 'No menu items yet.' })}</section>`;
  }
  function vAddons() {
    const cols = [
      { key: 'name', label: 'Add-on' }, { key: 'price', label: 'Price', render: a => peso(a.price), sort: a => a.price },
      { key: 'available', label: 'Available', render: a => toggle(a.available, 'toggle-addon', a.id, `Toggle ${a.name} availability`), sort: a => +a.available },
      { key: 'actions', label: 'Actions', nosort: true, render: a => rowActions('edit-addon', 'del-addon', a.id) },
    ];
    return `<section class="admin-panel">${head('Customizations', 'Add-ons', '<button type="button" class="button button-primary" data-act="edit-addon" data-id="">+ Add add-on</button>')}${table('addons', Store.load('addons'), cols, { empty: 'No add-ons yet.' })}</section>`;
  }
  function vCategories() {
    const menu = Store.load('menu'), rows = Store.load('categories').map(c => ({ ...c, count: menu.filter(m => m.cat === c.id).length }));
    const cols = [
      { key: 'name', label: 'Category' }, { key: 'slug', label: 'Slug' }, { key: 'sort', label: 'Sort order' }, { key: 'count', label: 'Item count' },
      { key: 'actions', label: 'Actions', nosort: true, render: c => rowActions('edit-category', 'del-category', c.id) },
    ];
    return `<section class="admin-panel">${head('Organization', 'Categories', '<button type="button" class="button button-primary" data-act="edit-category" data-id="">+ Add category</button>')}${table('categories', rows, cols, { sortKey: 'sort', empty: 'No categories yet.' })}</section>`;
  }
  function vBlog() {
    const cols = [
      { key: 'title', label: 'Title' }, { key: 'status', label: 'Status', render: p => badge(p.status) },
      { key: 'date', label: 'Date', render: p => Store.fmtDate(p.date), sort: p => p.date },
      { key: 'actions', label: 'Actions', nosort: true, render: p => rowActions('edit-post', 'del-post', p.id) },
    ];
    return `<section class="admin-panel">${head('Editorial', 'Blog manager', '<button type="button" class="button button-primary" data-act="edit-post" data-id="">+ Add post</button>')}${table('blog', Store.load('posts'), cols, { sortKey: 'date', dir: 'desc', rowAct: 'edit-post', empty: 'No posts yet.' })}</section>`;
  }
  function vGallery() {
    const g = Store.load('gallery');
    return `<section class="admin-panel">${head('Visual library', 'Gallery manager', `<span class="admin-sample-label">${g.length} image${g.length === 1 ? '' : 's'}</span>`)}
      <label class="admin-dropzone"><span>Add photos: JPEG, PNG or WebP, up to 5 MB each</span><br><input type="file" id="gallery-files" accept="image/jpeg,image/png,image/webp" multiple></label>
      ${g.length ? `<div class="admin-gallery-grid">${g.map(x => `<article class="gallery-item"><img src="${esc(x.src)}" alt="${esc(x.caption || 'Gallery image')}">
        <button type="button" aria-label="Delete gallery image" data-act="del-gallery" data-id="${x.id}">${ico('close')}</button>
        <label>Caption (optional)<input data-cap="${x.id}" maxlength="250" value="${esc(x.caption)}" placeholder="Add a caption"></label></article>`).join('')}</div>`
        : `<div class="admin-empty">${ico('empty')}<h3>No gallery images yet.</h3></div>`}</section>`;
  }
  function vContent() {
    const c = Store.load('content');
    return `<section class="admin-panel">${head('Website copy', 'Site Content')}<div class="admin-accordions">${CONTENT_KEYS.map(([k, label], i) => `<details ${i === 0 ? 'open' : ''}><summary><span>${label}</span><b>+</b></summary><div>
      <textarea id="c-${k}" aria-label="${label}">${esc(c[k] || '')}</textarea><button type="button" class="button button-primary" data-act="save-content" data-id="${k}">Save</button></div></details>`).join('')}</div></section>`;
  }
  function vMessages() {
    const m = Store.load('messages');
    return `<section class="admin-panel">${head('Inbox', 'Messages', `<span class="admin-sample-label">${m.filter(x => x.unread).length} unread</span>`)}
      ${m.length ? `<div class="admin-message-list">${m.map(x => `<button type="button" data-act="open-message" data-id="${x.id}"><i class="${x.unread ? 'unread' : ''}"></i><span><strong>${esc(x.name)}</strong><b>${esc(x.subject)}</b><small>${esc(x.body)}</small></span><time>${Store.fmtDateTime(x.createdAt)}</time></button>`).join('')}</div>`
        : `<div class="admin-empty">${ico('empty')}<h3>No messages yet.</h3><p>Messages sent from the Contact page will show up here.</p></div>`}</section>`;
  }
  const screens = { overview: vOverview, orders: vOrders, menu: vMenu, addons: vAddons, categories: vCategories, blog: vBlog, gallery: vGallery, content: vContent, messages: vMessages };

  function render() {
    const unread = Store.load('messages').filter(m => m.unread).length;
    const label = NAV.find(n => n[0] === view)[1];
    const b = id => id === 'messages' && unread ? `<b>${unread}</b>` : '';
    root.innerHTML = `<div class="admin-app">
      <aside class="admin-sidebar"><a href="index.html" class="admin-brand">the <span>98</span> BREW<small>Admin workspace</small></a>
        <nav aria-label="Admin dashboard">${NAV.map(([id, l]) => `<button type="button" class="${view === id ? 'active' : ''}" data-act="nav" data-id="${id}">${ico(id)}<span>${l}</span>${b(id)}</button>`).join('')}</nav>
        <div class="sidebar-foot"><span>Open from 4:00 PM</span><small>35 San Bernardo, Pasig</small></div></aside>
      <div class="admin-main"><header class="admin-topbar"><div><span class="admin-kicker">Dashboard</span><h1>${label}</h1></div>
        <div><a class="button button-ghost" href="index.html">View site</a><span class="admin-user-name">${esc(me.name)}</span><button type="button" class="button button-secondary" data-act="logout">Logout</button></div></header>
        <nav class="admin-mobile-tabs" aria-label="Admin sections">${NAV.map(([id, l]) => `<button type="button" class="${view === id ? 'active' : ''}" data-act="nav" data-id="${id}">${l}${b(id)}</button>`).join('')}</nav>
        <main class="admin-content">${screens[view]()}</main></div></div>`;
  }

  // ---------- drawers (order detail + edit forms) ----------
  const drawerShell = (title, body, footer) => `<div class="admin-drawer-backdrop" data-act="close-backdrop"><section class="admin-drawer" role="dialog" aria-modal="true" aria-label="${esc(title)}">
    <header><div><span class="admin-kicker">The 98 Brew</span><h2>${esc(title)}</h2></div><button type="button" class="admin-icon-button" data-act="close-drawer" aria-label="Close panel">${ico('close')}</button></header>
    <div class="admin-drawer-body">${body}</div><footer>${footer}</footer></section></div>`;
  const saveFooter = (act, label) => `<button type="button" class="button button-secondary" data-act="close-drawer">Cancel</button><button type="button" class="button button-primary" data-act="${act}">${label}</button>`;

  function renderDrawer() {
    if (!drawer) { drawerRoot.innerHTML = ''; return; }
    const { type, id } = drawer, editing = id !== '' && id !== null;
    if (type === 'order') {
      const o = Store.orders().find(x => x.number === id); if (!o) { drawer = null; return renderDrawer(); }
      const at = FLOW.indexOf(o.status);
      drawerRoot.innerHTML = drawerShell(`Order #${o.number}`, `
        <div class="detail-meta"><span><small>Pickup</small><strong>${esc(pickupText(o))}</strong></span>${badge(o.status)}</div>
        <div class="order-stepper" aria-label="Order progress">${FLOW.map((s, i) => `<span class="${i <= at ? 'reached' : ''} ${o.status === s ? 'current' : ''}"><i>${i + 1}</i>${s}</span>`).join('')}</div>
        <div class="order-info"><span>Customer</span><strong>${esc(o.customer || 'Guest')}${o.email ? ` · ${esc(o.email)}` : ''}</strong></div>
        ${(o.items || []).map(i => `<div class="order-item"><i>${esc(i.name.slice(0, 1))}</i><div><h3>${i.qty}× ${esc(i.name)}</h3><p>${esc(cap(i.size))} · ${esc(cap(i.temp))}${i.addons && i.addons.length ? ' · ' + esc(i.addons.join(', ')) : ''}</p><small>${peso(i.unit)} each</small></div><strong>${peso(i.unit * i.qty)}</strong></div>`).join('')}
        ${o.notes ? `<div class="order-info"><span>Notes</span><strong>${esc(o.notes)}</strong></div>` : ''}
        <div class="payment-note"><span>Payment</span><strong>${esc(payText(o.payment))}</strong></div>
        <div class="order-total"><span>Total</span><strong>${peso(o.total)}</strong></div>
        <div class="status-actions"><span>Set status (any status is allowed)</span>${FLOW.map(s => `<button type="button" class="${o.status === s ? 'active' : ''}" data-act="set-status" data-id="${o.number}" data-s="${s}">${cap(s)}</button>`).join('')}<button type="button" class="cancel ${o.status === 'cancelled' ? 'active' : ''}" data-act="ask-cancel" data-id="${o.number}">Cancelled</button></div>`,
        '<button type="button" class="button button-secondary" data-act="close-drawer">Close</button>');
    }
    if (type === 'menu') {
      const m = editing ? Store.load('menu').find(x => x.id === +id) : null, cats = Store.load('categories');
      drawerRoot.innerHTML = drawerShell(`${m ? 'Edit' : 'Add'} menu item`, `<div class="admin-form-grid">
        ${field('name', 'Name', { value: m ? m.name : '', max: 100, placeholder: 'Drink name' })}
        ${field('cat', 'Category', { type: 'select', value: m ? m.cat : (cats[0] || {}).id, options: cats.map(c => [c.id, c.name]) })}
        ${field('desc', 'Description', { type: 'textarea', value: m ? m.desc : '', max: 500, full: true, placeholder: 'Short, accurate description' })}
        ${field('tall', 'Tall / regular price (₱)', { type: 'number', value: m ? m.prices[0] : '' })}
        ${field('grande', 'Grande price (₱)', { type: 'number', value: m && m.prices[1] !== undefined ? m.prices[1] : '', hint: 'Leave empty for single-size items.' })}
        <div class="full">${imageField(m ? m.image : '')}</div>
        ${switchField('hot', `Hot option (+${peso(Store.HOT_SURCHARGE)})`, m ? m.supportsHot : false, true)}
        ${switchField('avail', 'Available', m ? m.available : true)}${switchField('feat', 'Featured on Home', m ? m.featured : false)}</div>`, saveFooter('save-menu', 'Save item'));
    }
    if (type === 'addon') {
      const a = editing ? Store.load('addons').find(x => x.id === +id) : null;
      drawerRoot.innerHTML = drawerShell(`${a ? 'Edit' : 'Add'} add-on`, `<div class="admin-form-grid">
        ${field('name', 'Name', { value: a ? a.name : '', max: 50, placeholder: 'Add-on name' })}${field('price', 'Price (₱)', { type: 'number', value: a ? a.price : '' })}
        ${switchField('avail', 'Available', a ? a.available : true, true)}</div>`, saveFooter('save-addon', 'Save add-on'));
    }
    if (type === 'category') {
      const c = editing ? Store.load('categories').find(x => x.id === +id) : null;
      drawerRoot.innerHTML = drawerShell(`${c ? 'Edit' : 'Add'} category`, `<div class="admin-form-grid">
        ${field('name', 'Name', { value: c ? c.name : '', max: 50, placeholder: 'Category name', full: true })}
        ${field('sort', 'Sort order', { type: 'number', value: c ? c.sort : Store.load('categories').length, hint: 'Lower numbers appear first on the menu.' })}</div>`, saveFooter('save-category', 'Save category'));
    }
    if (type === 'post') {
      const p = editing ? Store.load('posts').find(x => x.id === +id) : null;
      drawerRoot.innerHTML = drawerShell(`${p ? 'Edit' : 'Add'} blog post`, `<div class="admin-form-grid">
        ${field('title', 'Title', { value: p ? p.title : '', max: 200, full: true })}
        ${field('slug', 'Slug', { value: p ? p.slug : '', max: 200, hint: 'Lowercase letters, numbers and hyphens. Leave empty to generate it from the title.' })}
        ${field('status', 'Status', { type: 'select', value: p ? p.status : 'Draft', options: [['Draft', 'Draft'], ['Published', 'Published']] })}
        ${field('excerpt', 'Excerpt', { type: 'textarea', value: p ? p.excerpt : '', max: 500, full: true })}
        ${field('body', 'Body', { type: 'textarea', value: p ? p.body : '', full: true, placeholder: 'Post body' })}
        ${field('social', 'Social media link (optional)', { value: p ? p.social : '', max: 255, full: true, placeholder: 'https://…' })}
        <div class="full">${imageField(p ? p.image : '')}</div></div>`, saveFooter('save-post', 'Save post'));
    }
    if (type === 'message') {
      const m = Store.load('messages').find(x => x.id === +id); if (!m) { drawer = null; return renderDrawer(); }
      drawerRoot.innerHTML = drawerShell(m.subject, `<article class="message-detail"><h3>${esc(m.name)}</h3><time>${Store.fmtDateTime(m.createdAt)}</time>
        <p><a href="mailto:${esc(m.email)}">${esc(m.email)}</a>${m.phone ? ` · ${esc(m.phone)}` : ''}</p><p>${esc(m.body)}</p></article>`,
        `<button type="button" class="button button-secondary" data-act="mark-read" data-id="${m.id}">${m.unread ? 'Mark as read' : 'Mark as unread'}</button><button type="button" class="button admin-danger" data-act="del-message" data-id="${m.id}">Delete</button>`);
    }
  }
  function openDrawer(type, id = '') { drawer = { type, id }; pendingImage = undefined; renderDrawer(); const f = drawerRoot.querySelector('input,textarea,select'); if (f && type !== 'order' && type !== 'message') f.focus(); }
  function closeDrawer() { drawer = null; renderDrawer(); }
  function refresh() { render(); renderDrawer(); }

  // ---------- confirm dialog ----------
  function ask(kind, id, title, text, label) {
    confirmState = { kind, id };
    confirmRoot.innerHTML = `<div class="admin-confirm-backdrop"><div class="admin-confirm" role="alertdialog" aria-modal="true" aria-label="${esc(title)}"><span class="confirm-mark">!</span><h3>${esc(title)}</h3><p>${esc(text)}</p>
      <div><button type="button" class="button button-secondary" data-act="confirm-no">Go back</button><button type="button" class="button admin-danger" data-act="confirm-yes">${esc(label)}</button></div></div></div>`;
  }
  function closeConfirm() { confirmState = null; confirmRoot.innerHTML = ''; }
  const DEL = 'This action cannot be undone.';

  function setStatus(number, status) {
    const list = Store.orders(), o = list.find(x => x.number === number); if (!o) return;
    o.status = status; o.updatedAt = new Date().toISOString();
    if (Store.saveOrders(list)) { notify(`Order #${number} set to ${cap(status)}`); refresh(); } else notify('Could not update the order.');
  }

  // ---------- save handlers (server-style validation with field-specific messages) ----------
  function saveMenu() {
    clearErrs(); let ok = true; const bad = (f, m) => { setErr(f, m); ok = false; };
    const menu = Store.load('menu'), id = drawer.id === '' ? null : +drawer.id, old = menu.find(m => m.id === id);
    const name = $('f-name').value.trim(), desc = $('f-desc').value.trim(), cat = +$('f-cat').value;
    if (!name || name.length > 100) bad('name', 'Name must be 1 to 100 characters.');
    else if (menu.some(m => m.name.toLowerCase() === name.toLowerCase() && m.id !== id)) bad('name', 'An item with this name already exists.');
    if (!desc || desc.length > 500) bad('desc', 'Description must be 1 to 500 characters.');
    if (!cat) bad('cat', 'Choose a category.');
    const t = parsePrice($('f-tall').value); if (t === null) bad('tall', 'Enter a price of ₱0 or more.');
    let g = null; if ($('f-grande').value.trim() !== '') { g = parsePrice($('f-grande').value); if (g === null) bad('grande', 'Enter a price of ₱0 or more.'); }
    if (!ok) return;
    const row = { id: id || Store.nextId(menu), cat, name, desc, prices: g === null ? [t] : [t, g], available: isOn('avail'), featured: isOn('feat'), supportsHot: isOn('hot'), image: pendingImage !== undefined ? pendingImage : (old ? old.image : '') };
    if (persist('menu', old ? menu.map(m => m.id === id ? row : m) : [...menu, row])) { closeDrawer(); refresh(); notify(`Menu item ${old ? 'updated' : 'added'}`); }
  }
  function saveAddon() {
    clearErrs(); let ok = true; const bad = (f, m) => { setErr(f, m); ok = false; };
    const list = Store.load('addons'), id = drawer.id === '' ? null : +drawer.id, old = list.find(a => a.id === id), name = $('f-name').value.trim();
    if (!name || name.length > 50) bad('name', 'Name must be 1 to 50 characters.');
    else if (list.some(a => a.name.toLowerCase() === name.toLowerCase() && a.id !== id)) bad('name', 'An add-on with this name already exists.');
    const price = parsePrice($('f-price').value); if (price === null || price > 9999.99) bad('price', 'Enter a price of ₱0 or more.');
    if (!ok) return;
    const row = { id: id || Store.nextId(list), name, price, available: isOn('avail') };
    if (persist('addons', old ? list.map(a => a.id === id ? row : a) : [...list, row])) { closeDrawer(); refresh(); notify(`Add-on ${old ? 'updated' : 'added'}`); }
  }
  function saveCategory() {
    clearErrs(); let ok = true; const bad = (f, m) => { setErr(f, m); ok = false; };
    const list = Store.load('categories'), id = drawer.id === '' ? null : +drawer.id, old = list.find(c => c.id === id), name = $('f-name').value.trim(), slug = Store.slugify(name);
    if (!name || name.length > 50) bad('name', 'Name must be 1 to 50 characters.');
    else if (list.some(c => c.name.toLowerCase() === name.toLowerCase() && c.id !== id)) bad('name', 'A category with this name already exists.');
    else if (!slug || slug.length > 60 || list.some(c => c.slug === slug && c.id !== id)) bad('name', 'This name creates a duplicate or invalid slug.');
    const sort = parseInt($('f-sort').value, 10); if (isNaN(sort)) bad('sort', 'Enter a whole number.');
    if (!ok) return;
    const row = { id: id || Store.nextId(list), name, slug, sort, img: old ? old.img : 'food' };  // menu items follow the category by id, so renaming is safe
    if (persist('categories', old ? list.map(c => c.id === id ? row : c) : [...list, row])) { closeDrawer(); refresh(); notify(`Category ${old ? 'updated' : 'added'}`); }
  }
  function savePost() {
    clearErrs(); let ok = true; const bad = (f, m) => { setErr(f, m); ok = false; };
    const list = Store.load('posts'), id = drawer.id === '' ? null : +drawer.id, old = list.find(p => p.id === id);
    const title = $('f-title').value.trim(), excerpt = $('f-excerpt').value.trim(), body = $('f-body').value.trim(), social = $('f-social').value.trim();
    const slug = $('f-slug').value.trim() || Store.slugify(title);
    if (!title || title.length > 200) bad('title', 'Title must be 1 to 200 characters.');
    if (!/^[a-z0-9-]+$/.test(slug) || slug.length > 200) bad('slug', 'Slug may only use lowercase letters, numbers, and hyphens.');
    else if (list.some(p => p.slug === slug && p.id !== id)) bad('slug', 'This slug is already used by another post.');
    if (!excerpt || excerpt.length > 500) bad('excerpt', 'Excerpt must be 1 to 500 characters.');
    if (!body) bad('body', 'Post body is required.');
    if (social && !/^https?:\/\/\S+$/i.test(social)) bad('social', 'Enter a link starting with http:// or https://.');
    if (!ok) return;
    const row = { id: id || Store.nextId(list), title, slug, excerpt, body, social, status: $('f-status').value, date: old ? old.date : new Date().toISOString(), image: pendingImage !== undefined ? pendingImage : (old ? old.image : '') };
    if (persist('posts', old ? list.map(p => p.id === id ? row : p) : [...list, row])) { closeDrawer(); refresh(); notify(`Post ${old ? 'updated' : 'added'}`); }
  }

  // ---------- events ----------
  const actions = {
    nav: d => { view = d.id; location.hash = view; refresh(); window.scrollTo(0, 0); },
    logout: () => { Auth.logout(); location.href = 'login.html'; },
    sort: d => { const s = tstate[d.t]; if (s.key === d.k) s.dir = s.dir === 'asc' ? 'desc' : 'asc'; else { s.key = d.k; s.dir = 'asc'; } render(); },
    page: d => { tstate[d.t].page += +d.d; render(); },
    'clear-filters': () => { filters.status = 'all'; filters.date = ''; render(); },
    'open-order': d => openDrawer('order', d.id),
    'set-status': d => setStatus(d.id, d.s),
    'ask-cancel': d => ask('cancel-order', d.id, `Cancel order #${d.id}?`, 'The order can still be moved to another status later.', 'Set to Cancelled'),
    'toggle-menu-available': d => { const l = Store.load('menu'); const m = l.find(x => x.id === +d.id); m.available = !m.available; if (persist('menu', l)) render(); },
    'toggle-menu-featured': d => { const l = Store.load('menu'); const m = l.find(x => x.id === +d.id); m.featured = !m.featured; if (persist('menu', l)) render(); },
    'toggle-addon': d => { const l = Store.load('addons'); const a = l.find(x => x.id === +d.id); a.available = !a.available; if (persist('addons', l)) render(); },
    'edit-menu': d => openDrawer('menu', d.id), 'edit-addon': d => openDrawer('addon', d.id), 'edit-category': d => openDrawer('category', d.id), 'edit-post': d => openDrawer('post', d.id),
    'save-menu': saveMenu, 'save-addon': saveAddon, 'save-category': saveCategory, 'save-post': savePost,
    flip: (d, el) => { const on = el.classList.toggle('on'); el.setAttribute('aria-checked', on); },
    'del-menu': d => {
      const m = Store.load('menu').find(x => x.id === +d.id);
      if (usedItem(m.name)) return notify(`${m.name} appears in past orders and can't be deleted. Set it to unavailable instead.`);
      ask('menu', +d.id, `Delete ${m.name}?`, DEL, 'Delete');
    },
    'del-addon': d => {
      const a = Store.load('addons').find(x => x.id === +d.id);
      if (usedAddon(a.name)) return notify(`${a.name} appears in past orders and can't be deleted. Set it to unavailable instead.`);
      ask('addon', +d.id, `Delete ${a.name}?`, DEL, 'Delete');
    },
    'del-category': d => {
      const c = Store.load('categories').find(x => x.id === +d.id), n = Store.load('menu').filter(m => m.cat === c.id).length;
      if (n) return notify(`Cannot delete ${c.name}: category contains ${n} item${n === 1 ? '' : 's'}`);
      ask('category', c.id, `Delete ${c.name}?`, DEL, 'Delete');
    },
    'del-post': d => ask('post', +d.id, 'Delete this post?', DEL, 'Delete'),
    'del-gallery': d => ask('gallery', +d.id, 'Delete this image?', DEL, 'Delete'),
    'save-content': d => {
      const v = $('c-' + d.id).value.trim(), label = CONTENT_KEYS.find(k => k[0] === d.id)[1];
      if (!v) return notify(`${label} cannot be empty`);
      const c = Store.load('content'); c[d.id] = v; if (persist('content', c)) notify(`${label} saved`);
    },
    'open-message': d => openDrawer('message', d.id),
    'mark-read': d => { const l = Store.load('messages'); const m = l.find(x => x.id === +d.id); m.unread = !m.unread; if (persist('messages', l)) { refresh(); notify(m.unread ? 'Message marked as unread' : 'Message marked as read'); } },
    'del-message': d => ask('message', +d.id, 'Delete this message?', DEL, 'Delete'),
    'close-drawer': closeDrawer,
    'close-backdrop': (d, el, e) => { if (e.target === el) closeDrawer(); },
    'confirm-no': closeConfirm,
    'confirm-yes': () => {
      const { kind, id } = confirmState; closeConfirm();
      if (kind === 'cancel-order') return setStatus(id, 'cancelled');
      const keys = { menu: 'menu', addon: 'addons', category: 'categories', post: 'posts', gallery: 'gallery', message: 'messages' };
      if (persist(keys[kind], Store.load(keys[kind]).filter(x => x.id !== id))) { if (kind === 'message') drawer = null; refresh(); notify('Deleted'); }
    },
  };
  document.addEventListener('click', e => {
    const el = e.target.closest('[data-act]'); if (!el || !actions[el.dataset.act]) return;
    actions[el.dataset.act](el.dataset, el, e);
  });
  document.addEventListener('change', async e => {
    const t = e.target;
    if (t.id === 'flt-status') { filters.status = t.value; tstate.orders && (tstate.orders.page = 1); render(); }
    else if (t.id === 'flt-date') { filters.date = t.value; tstate.orders && (tstate.orders.page = 1); render(); }
    else if (t.id === 'f-image' && t.files[0]) {
      try { pendingImage = await readImage(t.files[0]); setErr('image', ''); const pv = $('img-prev'); pv.style.backgroundImage = `url('${pendingImage}')`; pv.textContent = ''; }
      catch (m) { pendingImage = undefined; t.value = ''; setErr('image', m); }
    } else if (t.id === 'gallery-files') {
      const list = Store.load('gallery'); let added = 0, errors = [];
      for (const f of t.files) { try { list.push({ id: Store.nextId(list), src: await readImage(f), caption: '' }); added++; } catch (m) { errors.push(`${f.name}: ${m}`); } }
      if (added && persist('gallery', list)) { refresh(); notify(`${added} image${added === 1 ? '' : 's'} added`); }
      if (errors.length) notify(errors[0]);
    } else if (t.dataset && t.dataset.cap) {
      const list = Store.load('gallery'), g = list.find(x => x.id === +t.dataset.cap); if (!g) return;
      g.caption = t.value.trim().slice(0, 250); if (persist('gallery', list)) notify('Caption saved');
    }
  });
  document.addEventListener('keydown', e => { if (e.key !== 'Escape') return; if (confirmState) closeConfirm(); else if (drawer) closeDrawer(); });
  // keep the dashboard in sync when the public site (another tab) receives orders/messages
  window.addEventListener('storage', e => { if (/orders98|db98_messages/.test(e.key || '') && !drawer && !confirmState) render(); });

  refresh();
})();
