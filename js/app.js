const $ = selector => document.querySelector(selector);
const $$ = selector => [...document.querySelectorAll(selector)];
const money = amount => `${Number(amount).toLocaleString("en-US")} ${BUSINESS_CONFIG.currency}`;
const escapeHtml = value => String(value).replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;" }[char]));

function renderProducts() {
  const grid = $("[data-products]");
  if (!grid) return;
  grid.innerHTML = PRODUCTS.filter(product => product.available).map(product => `
    <article class="product-card" data-product-id="${product.id}">
      <a class="product-photo-link" href="product.html?slug=${encodeURIComponent(product.slug)}" aria-label="View ${escapeHtml(product.name)}">
        <div class="product-image">
          <img src="${product.gallery[0]}" alt="${escapeHtml(product.name)}" loading="lazy" decoding="async">
        </div>
      </a>
      <button class="add-button" type="button" data-add-card>Add to cart</button>
      <div class="product-meta">
        <span class="product-pieces">${product.pieces} PIECES</span>
        <h3>${escapeHtml(product.name)}</h3>
        <p>${escapeHtml(product.description)}</p>
        <strong>${money(product.price)} <small>/ box</small></strong>
      </div>
    </article>`).join("");

  grid.querySelectorAll(".product-card").forEach(card => {
    const product = getProduct(card.dataset.productId);
    card.querySelector("[data-add-card]").onclick = event => { const button = event.currentTarget; Cart.addBoxes(product.id, [{ message: "", addOns: [] }]); button.textContent = "Added to cart"; window.setTimeout(() => { button.textContent = "Add to cart"; }, 1400); };
  });
}

function renderCart() {
  const content = $("[data-cart-content]");
  $$('[data-cart-count]').forEach(node => node.textContent = Cart.count());
  if (!content) return;
  const boxes = Cart.detailed();
  content.innerHTML = boxes.length ? `<div class="cart-items">${boxes.map(box => `<div class="cart-item" data-uid="${box.uid}"><img src="${box.product.image}" alt="${escapeHtml(box.product.name)}"><div><h3>${escapeHtml(box.product.name)}</h3><p>${box.product.pieces} brownies · ${money(box.product.price)}</p>${box.addOnItems.length ? `<p class="cart-addons">Add-ons: ${box.addOnItems.map(addOn => `${escapeHtml(addOn.name)} (+${money(addOn.price)})`).join(", ")}</p>` : ""}<label class="cart-customization">${box.message ? "Custom sentence" : "Add a custom sentence"}<input data-edit-sentence maxlength="${box.product.options?.maxMessageLength || 60}" value="${escapeHtml(box.message)}" placeholder="Optional"></label><div class="qty"><button type="button" data-qty="-1" aria-label="Remove one box">−</button><span>1 box</span><button type="button" data-qty="1" aria-label="Add one box">+</button></div></div><strong>${money(Cart.itemTotal(box))}</strong></div>`).join("")}</div><div class="cart-total"><span>${boxes.length} ${boxes.length === 1 ? "box" : "boxes"} · ${Cart.pieces()} brownies</span><strong>${money(Cart.total())}</strong></div><p class="delivery-note">Delivery fees not included</p><button type="button" class="button button-dark full-button" data-checkout>Checkout / Order on WhatsApp</button>` : `<div class="empty-cart"><h3>Your cart is waiting.</h3><p>Add a box of brownies and make it yours.</p></div>`;
  $$('[data-qty]').forEach(button => button.onclick = () => Cart.change(button.closest('[data-uid]').dataset.uid, Number(button.dataset.qty)));
  $$('.cart-item').forEach(item => { const remove = document.createElement('button'); remove.type = 'button'; remove.className = 'cart-remove'; remove.textContent = 'Remove'; remove.onclick = () => Cart.remove(item.dataset.uid); item.querySelector('.qty')?.after(remove); });
  $$('[data-edit-sentence]').forEach(input => input.onchange = () => Cart.update(input.closest('[data-uid]').dataset.uid, input.value));
  $("[data-checkout]")?.addEventListener("click", () => { location.href = "checkout.html"; });
}

function decorateCartEditors() {
  const boxes = Cart.detailed();
  $$('.cart-item').forEach(item => {
    if (item.querySelector('[data-update-cart-item]')) return;
    const box = boxes.find(entry => entry.uid === item.dataset.uid);
    if (!box) return;
    const editor = document.createElement('fieldset');
    editor.className = 'cart-addons-editor';
    editor.innerHTML = `<legend>Edit add-ons</legend>${ADD_ONS.map(addOn => `<label><input type="radio" name="cart-addon-${box.uid}" data-cart-addon value="${addOn.id}" ${box.addOns?.includes(addOn.id) ? 'checked' : ''}><span>${escapeHtml(addOn.name)} <b>+${money(addOn.price)}</b></span></label>`).join('')}`;
    const update = document.createElement('button');
    update.type = 'button';
    update.className = 'cart-update';
    update.dataset.updateCartItem = '';
    update.textContent = 'Update';
    update.onclick = () => {
      const addOns = [...item.querySelectorAll('[data-cart-addon]:checked')].map(input => input.value);
      Cart.update(item.dataset.uid, item.querySelector('[data-edit-sentence]')?.value || '', addOns);
      update.textContent = 'Updated';
      window.setTimeout(() => { if (update.isConnected) update.textContent = 'Update'; }, 1200);
    };
    item.querySelector('.qty')?.before(editor);
    item.querySelector('.qty')?.after(update);
  });
}

function openCart() { $(".cart-drawer")?.classList.add("is-open"); $(".drawer-backdrop")?.classList.add("is-open"); renderCart(); decorateCartEditors(); }
function closeCart() { $(".cart-drawer")?.classList.remove("is-open"); $(".drawer-backdrop")?.classList.remove("is-open"); }

Cart.changed = () => { renderCart(); decorateCartEditors(); };
renderProducts();
renderCart();
const cartEditorObserver = new MutationObserver(decorateCartEditors);
cartEditorObserver.observe($("[data-cart-content]") || document.body, { childList: true, subtree: true });
decorateCartEditors();
if (new URLSearchParams(location.search).get("cart") === "open" && Cart.count()) openCart();
$$('[data-open-cart]').forEach(button => button.addEventListener("click", openCart));
$$('[data-close-cart]').forEach(button => button.onclick = closeCart);
window.addEventListener("storage", event => { if (event.key === "zeebox-cart") { Cart.items = normalizeCart(); renderCart(); } });
const menuTrigger = $(".menu-trigger"), mobileMenu = $(".mobile-menu");
menuTrigger?.addEventListener("click", () => { const open = mobileMenu.hidden; mobileMenu.hidden = !open; menuTrigger.setAttribute("aria-expanded", String(open)); });
mobileMenu?.querySelectorAll("a").forEach(link => link.addEventListener("click", () => { mobileMenu.hidden = true; menuTrigger?.setAttribute("aria-expanded", "false"); }));
