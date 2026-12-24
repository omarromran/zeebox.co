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
        <div class="product-image" data-swipe-gallery>
          <img src="${product.gallery[0]}" alt="${escapeHtml(product.name)}" loading="lazy" decoding="async">
          <span class="swipe-hint" aria-hidden="true">Swipe</span>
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
    const gallery = card.querySelector("[data-swipe-gallery]");
    const image = gallery.querySelector("img");
    let index = 0, startX = 0, startY = 0, deltaX = 0, swiping = false, suppressClick = false;
    const reset = () => { image.style.transition = "transform 220ms cubic-bezier(.22,.8,.24,1)"; image.style.transform = "translate3d(0,0,0) scale(1)"; };
    const show = step => { index = (index + step + product.gallery.length) % product.gallery.length; image.style.transition = "none"; image.src = product.gallery[index]; reset(); };
    const setOffset = value => { image.style.transform = `translate3d(${value}px,0,0) scale(1.03)`; };
    product.gallery.slice(1).forEach(src => { const preload = new Image(); preload.src = src; });
    gallery.addEventListener("pointerdown", event => { startX = event.clientX; startY = event.clientY; deltaX = 0; swiping = false; suppressClick = false; image.style.transition = "none"; gallery.setPointerCapture?.(event.pointerId); });
    gallery.addEventListener("pointermove", event => { deltaX = event.clientX - startX; const deltaY = event.clientY - startY; if (Math.abs(deltaX) > 8 && Math.abs(deltaX) > Math.abs(deltaY)) { swiping = true; event.preventDefault(); setOffset(Math.max(-90, Math.min(90, deltaX))); } });
    gallery.addEventListener("pointerup", event => { if (!swiping) { reset(); return; } event.preventDefault(); event.stopPropagation(); suppressClick = true; const direction = deltaX < 0 ? 1 : -1; image.style.transition = "transform 160ms ease-out"; setOffset(direction < 0 ? 90 : -90); window.setTimeout(() => show(direction), 120); window.setTimeout(() => { suppressClick = false; }, 300); });
    gallery.addEventListener("pointercancel", () => { swiping = false; reset(); });
    gallery.addEventListener("click", event => { if (suppressClick) { event.preventDefault(); event.stopPropagation(); } });
    card.querySelector("[data-add-card]").onclick = () => Cart.addBoxes(product.id, [{ message: "", addOns: [] }]);
  });
}

function renderCart() {
  const content = $("[data-cart-content]");
  $$('[data-cart-count]').forEach(node => node.textContent = Cart.count());
  if (!content) return;
  const boxes = Cart.detailed();
  content.innerHTML = boxes.length ? `<div class="cart-items">${boxes.map(box => `<div class="cart-item" data-uid="${box.uid}"><img src="${box.product.image}" alt="${escapeHtml(box.product.name)}"><div><h3>${escapeHtml(box.product.name)}</h3><p>${box.product.pieces} brownies · ${money(box.product.price)}</p>${box.addOnItems.length ? `<p class="cart-addons">Add-ons: ${box.addOnItems.map(addOn => `${escapeHtml(addOn.name)} (+${money(addOn.price)})`).join(", ")}</p>` : ""}<label class="cart-customization">${box.message ? "Custom sentence" : "Add a custom sentence"}<input data-edit-sentence maxlength="${box.product.options?.maxMessageLength || 60}" value="${escapeHtml(box.message)}" placeholder="Optional"></label><div class="qty"><button type="button" data-qty="-1" aria-label="Remove one box">−</button><span>1 box</span><button type="button" data-qty="1" aria-label="Add one box">+</button></div></div><strong>${money(Cart.itemTotal(box))}</strong></div>`).join("")}</div><div class="cart-total"><span>${boxes.length} ${boxes.length === 1 ? "box" : "boxes"} · ${Cart.pieces()} brownies</span><strong>${money(Cart.total())}</strong></div><p class="delivery-note">Delivery fees not included</p><button type="button" class="button button-dark full-button" data-checkout>Checkout / Order on WhatsApp</button>` : `<div class="empty-cart"><h3>Your cart is waiting.</h3><p>Add a box of brownies and make it yours.</p></div>`;
  $$('[data-qty]').forEach(button => button.onclick = () => Cart.change(button.closest('[data-uid]').dataset.uid, Number(button.dataset.qty)));
  $$('[data-edit-sentence]').forEach(input => input.onchange = () => Cart.update(input.closest('[data-uid]').dataset.uid, input.value));
  $("[data-checkout]")?.addEventListener("click", () => { location.href = "checkout.html"; });
}

function openCart() { $(".cart-drawer")?.classList.add("is-open"); $(".drawer-backdrop")?.classList.add("is-open"); renderCart(); }
function closeCart() { $(".cart-drawer")?.classList.remove("is-open"); $(".drawer-backdrop")?.classList.remove("is-open"); }

Cart.changed = renderCart;
renderProducts();
renderCart();
if (new URLSearchParams(location.search).get("cart") === "open" && Cart.count()) openCart();
$$('[data-open-cart]').forEach(button => button.addEventListener("click", openCart));
$$('[data-close-cart]').forEach(button => button.onclick = closeCart);
window.addEventListener("storage", event => { if (event.key === "zeebox-cart") { Cart.items = normalizeCart(); renderCart(); } });
const menuTrigger = $(".menu-trigger"), mobileMenu = $(".mobile-menu");
menuTrigger?.addEventListener("click", () => { const open = mobileMenu.hidden; mobileMenu.hidden = !open; menuTrigger.setAttribute("aria-expanded", String(open)); });
mobileMenu?.querySelectorAll("a").forEach(link => link.addEventListener("click", () => { mobileMenu.hidden = true; menuTrigger?.setAttribute("aria-expanded", "false"); }));
