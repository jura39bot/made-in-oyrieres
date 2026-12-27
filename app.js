(() => {
  const API = location.hostname.endsWith('github.io') ? 'https://che-mini-pc.tailca7b67.ts.net' : '';
  const DEFAULT_PRODUCTS = [
    { id: 'cabas', name: 'Le Cabas', tag: 'Cuir caramel', price: 189, img: 'cabas.svg',
      desc: "Grande forme souple, deux anses, pochette intérieure zippée. Le sac du quotidien, du marché au bureau." },
    { id: 'seau', name: 'Le Seau', tag: 'Cognac', price: 215, img: 'seau.svg',
      desc: "Seau en cuir cognac, fermeture par lien, base ronde renforcée. Un classique qui se porte à la main ou à l'épaule." },
    { id: 'besace', name: 'La Besace', tag: 'Noir mat', price: 165, img: 'besace.svg',
      desc: "Bandoulière ajustable, rabat aimanté, format medium. Pour marcher, voyager, tout garder à portée." },
    { id: 'pochette', name: 'La Pochette', tag: 'Naturel', price: 95, img: 'pochette.svg',
      desc: "Petite pochette plate pour l'essentiel : téléphone, carte, clés. Se glisse dans un plus grand sac ou se porte en main." },
    { id: 'bandouliere', name: 'Le Bandoulière', tag: 'Olive', price: 149, img: 'bandouliere.svg',
      desc: "Sangle longue, poche plate, ouverture rabattue. Léger, discret, pensé pour les mains libres." },
    { id: 'tote', name: 'Le Tote Atelier', tag: 'Tabac', price: 179, img: 'tote.svg',
      desc: "Le format atelier : fond large, deux anses longues, coutures renforcées. Il prend la journée entière." },
  ];

  let PRODUCTS = DEFAULT_PRODUCTS;

  const $ = (id) => document.getElementById(id);
  const euro = (n) => new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' }).format(n);
  const STORE_KEY = 'mio_cart';

  let cart = {};
  try { cart = JSON.parse(localStorage.getItem(STORE_KEY) || '{}'); } catch (e) { cart = {}; }

  function saveCart() { localStorage.setItem(STORE_KEY, JSON.stringify(cart)); }
  function count() { return Object.values(cart).reduce((a, b) => a + b, 0); }
  function total() {
    return Object.entries(cart).reduce((s, [id, qty]) => {
      const p = PRODUCTS.find((x) => x.id === id);
      return s + (p ? p.price * qty : 0);
    }, 0);
  }

  /* ---------- Catalogue ---------- */
  const grid = $('products');
  function renderProducts() {
  grid.innerHTML = '';
  for (const p of PRODUCTS) {
    const card = document.createElement('article');
    card.className = 'product';
    card.innerHTML = `
      <div class="product-media">
        <img src="${p.img}" alt="${p.name} — ${p.tag}" loading="lazy">
        <span class="product-tag">${p.tag}</span>
      </div>
      <div class="product-body">
        <h3>${p.name}</h3>
        <p>${p.desc}</p>
        <div class="product-foot">
          <span class="price">${euro(p.price)}</span>
          <button class="add-btn" data-id="${p.id}">Ajouter</button>
        </div>
      </div>`;
    grid.appendChild(card);
  }
  }
  renderProducts();
  fetch(`${API}/api/shop/products`).then(r => r.json()).then(d => {
    if (d.products && d.products.length) {
      PRODUCTS = d.products.map(p => ({id: 'p' + p.id, name: p.name, tag: p.tag || '', desc: p.description || '', price: Number(p.price), img: p.img || 'cabas.svg'}));
      renderProducts();
      renderCart();
    }
  }).catch(() => {});
  grid.addEventListener('click', (ev) => {
    const b = ev.target.closest('.add-btn');
    if (!b) return;
    const id = b.dataset.id;
    cart[id] = (cart[id] || 0) + 1;
    saveCart(); renderCart();
    b.textContent = 'Ajouté ✓';
    setTimeout(() => (b.textContent = 'Ajouter'), 1100);
    openDrawer();
  });

  /* ---------- Panier ---------- */
  const drawer = $('cart-drawer');
  const backdrop = $('backdrop');
  function openDrawer() { drawer.hidden = false; backdrop.hidden = false; document.body.style.overflow = 'hidden'; }
  function closeDrawer() { drawer.hidden = true; backdrop.hidden = true; document.body.style.overflow = ''; }
  $('cart-open').addEventListener('click', openDrawer);
  $('cart-close').addEventListener('click', closeDrawer);
  backdrop.addEventListener('click', closeDrawer);

  function renderCart() {
    $('cart-count').textContent = count();
    const box = $('cart-items');
    box.innerHTML = '';
    const entries = Object.entries(cart).filter(([, q]) => q > 0);
    if (!entries.length) {
      box.innerHTML = '<p class="cart-empty">Votre panier est vide.</p>';
    }
    for (const [id, qty] of entries) {
      const p = PRODUCTS.find((x) => x.id === id);
      if (!p) continue;
      const row = document.createElement('div');
      row.className = 'cart-item';
      row.innerHTML = `
        <img src="${p.img}" alt="">
        <div>
          <h4>${p.name}</h4>
          <div class="meta">${p.tag} · ${euro(p.price)}</div>
          <div class="qty">
            <button data-act="minus" data-id="${id}" aria-label="Moins">−</button>
            <span>${qty}</span>
            <button data-act="plus" data-id="${id}" aria-label="Plus">+</button>
          </div>
        </div>
        <div style="text-align:right">
          <div class="line-total">${euro(p.price * qty)}</div>
          <button class="cart-mini-del" data-act="del" data-id="${id}">retirer</button>
        </div>`;
      box.appendChild(row);
    }
    $('cart-total').textContent = euro(total());
    $('checkout-open').disabled = entries.length === 0;
  }
  boxListener();
  function boxListener() {
    $('cart-items').addEventListener('click', (ev) => {
      const b = ev.target.closest('button[data-act]');
      if (!b) return;
      const { act, id } = b.dataset;
      if (act === 'plus') cart[id] = (cart[id] || 0) + 1;
      if (act === 'minus') cart[id] = Math.max(0, (cart[id] || 0) - 1);
      if (act === 'del') cart[id] = 0;
      if (cart[id] === 0) delete cart[id];
      saveCart(); renderCart();
    });
  }

  /* ---------- Commande ---------- */
  const modalBackdrop = $('modal-backdrop');
  function openModal() {
    closeDrawer();
    modalBackdrop.hidden = false;
    document.body.style.overflow = 'hidden';
    renderRecap();
    $('o-name').focus();
  }
  function closeModal() { modalBackdrop.hidden = true; document.body.style.overflow = ''; }
  $('checkout-open').addEventListener('click', openModal);
  $('modal-close').addEventListener('click', closeModal);
  modalBackdrop.addEventListener('click', (ev) => { if (ev.target === modalBackdrop) closeModal(); });

  function itemsPayload() {
    return Object.entries(cart).map(([id, qty]) => {
      const p = PRODUCTS.find((x) => x.id === id);
      return { name: p ? `${p.name} — ${p.tag}` : id, qty, price: p ? p.price : 0 };
    });
  }
  function renderRecap() {
    const box = $('order-recap');
    box.innerHTML = '';
    for (const it of itemsPayload()) {
      const line = document.createElement('div');
      line.className = 'r-line';
      line.innerHTML = `<span>${it.qty} × ${it.name}</span><span>${euro(it.price * it.qty)}</span>`;
      box.appendChild(line);
    }
    const totals = document.createElement('div');
    totals.className = 'r-line';
    totals.style.marginTop = '6px';
    totals.innerHTML = `<strong>Total</strong><strong>${euro(total())}</strong>`;
    box.appendChild(totals);
  }

  $('order-form').addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const status = $('order-status');
    const btn = $('order-submit');
    const items = itemsPayload();
    if (!items.length) { status.textContent = 'Panier vide.'; return; }
    const city = $('o-city').value.trim();
    const addr = $('o-address').value.trim() + (city ? ` — ${city}` : '');
    btn.disabled = true; btn.textContent = 'Envoi…'; status.textContent = '';
    try {
      const res = await fetch(`${API}/api/shop/order`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: $('o-name').value.trim(),
          email: $('o-email').value.trim(),
          phone: $('o-phone').value.trim(),
          address: addr,
          items, total: total(),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        status.textContent = data.error || 'La commande n’a pas abouti.';
        btn.disabled = false; btn.textContent = 'Envoyer la commande';
        return;
      }
      $('order-form').innerHTML = `
        <p class="eyebrow">Merci</p>
        <h2 style="font-size:2.2rem;line-height:1.05">Commande ${data.ref}</h2>
        <p style="color:var(--muted)">Votre commande est bien reçue. Nous vous écrivons à ${$('o-email')?.value || 'votre adresse'} avec les instructions de paiement (virement ou lien sécurisé) et la date d’expédition.</p>
        <button class="btn btn-dark" type="button" id="order-done">Fermer</button>`;
      cart = {}; saveCart(); renderCart();
      document.getElementById('order-done').addEventListener('click', () => location.reload());
    } catch (err) {
      status.textContent = 'Erreur réseau. Réessayez.';
      btn.disabled = false; btn.textContent = 'Envoyer la commande';
    }
  });

  /* ---------- Thème clair / sombre ---------- */
  const themeBtn = document.getElementById('theme-toggle');
  function syncThemeIcon() {
    const dark = document.documentElement.dataset.theme === 'dark';
    themeBtn.textContent = dark ? '☀' : '☾';
    themeBtn.title = dark ? 'Passer en thème clair' : 'Passer en thème sombre';
  }
  syncThemeIcon();
  themeBtn.addEventListener('click', () => {
    const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    localStorage.setItem('mio_theme', next);
    syncThemeIcon();
  });

  $('year').textContent = new Date().getFullYear();
  renderCart();
})();
