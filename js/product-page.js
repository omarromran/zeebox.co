const $ = selector => document.querySelector(selector);
const $$ = selector => [...document.querySelectorAll(selector)];
const key = new URLSearchParams(location.search).get("slug") || new URLSearchParams(location.search).get("product") || document.body.dataset.productId;
const product = getProduct(key);
const money = amount => `${Number(amount).toLocaleString("en-US")} ${BUSINESS_CONFIG.currency}`;
const escapeHtml = value => String(value).replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;" }[char]));

if (!product) { document.title = "Product not found | Zee Box"; $(".product-page").innerHTML = '<div class="empty-cart"><h1>Product not found</h1><p>This product link is invalid or no longer available.</p><a class="button button-dark" href="index.html">Back to menu</a></div>'; }
else {
  document.title = `${product.name} | Zee Box`;
  const image = $("[data-product-image]");
  const dragImage = $("[data-gallery-drag-image]");
  const galleryStage = $("[data-gallery-stage]");
  const galleryElement = $("[data-product-gallery]");
  const gallery = product.gallery?.length ? product.gallery : [product.image];
  let galleryIndex = 0;
  let pointerId = null;
  let startX = 0;
  let startY = 0;
  let dragX = 0;
  let dragDirection = 0;
  let isDragging = false;
  let isHorizontal = false;
  let stageWidth = 0;
  let frameId = 0;
  gallery.slice(1).forEach(src => { const preload = new Image(); preload.decoding = "async"; preload.src = src; });
  const updateDots = () => { $("[data-gallery-dots]").innerHTML = gallery.map((_, i) => `<button type="button" data-gallery-dot="${i}" class="${i === galleryIndex ? "is-active" : ""}" aria-label="Show image ${i + 1}"></button>`).join(""); };
  const resetTrack = () => {
    image.style.transition = "none";
    dragImage.style.transition = "none";
    image.style.transform = "translate3d(0, 0, 0)";
    dragImage.style.transform = "translate3d(0, 0, 0)";
    dragImage.style.visibility = "hidden";
  };
  const show = index => {
    galleryIndex = (index + gallery.length) % gallery.length;
    image.src = gallery[galleryIndex];
    image.alt = `${product.name} image ${galleryIndex + 1}`;
    resetTrack();
    updateDots();
  };
  const prepareDragImage = direction => {
    if (!dragImage || gallery.length < 2) return;
    dragDirection = direction;
    dragImage.src = gallery[(galleryIndex + direction + gallery.length) % gallery.length];
    dragImage.alt = `${product.name} image ${(galleryIndex + direction + gallery.length) % gallery.length + 1}`;
    dragImage.style.visibility = "visible";
    dragImage.style.transform = `translate3d(${direction * 100}%, 0, 0)`;
  };
  const finishDrag = shouldChange => {
    if (!galleryStage || !dragDirection) return;
    const direction = dragDirection;
    image.style.transition = "transform 260ms cubic-bezier(.22,.8,.24,1)";
    dragImage.style.transition = "transform 260ms cubic-bezier(.22,.8,.24,1)";
    image.style.transform = shouldChange ? `translate3d(${-direction * 100}%, 0, 0)` : "translate3d(0, 0, 0)";
    dragImage.style.transform = shouldChange ? "translate3d(0, 0, 0)" : `translate3d(${direction * 100}%, 0, 0)`;
    window.setTimeout(() => {
      if (shouldChange) galleryIndex = (galleryIndex + direction + gallery.length) % gallery.length;
      image.src = gallery[galleryIndex];
      image.alt = `${product.name} image ${galleryIndex + 1}`;
      resetTrack();
      updateDots();
    }, 270);
  };
  $("[data-product-name]").textContent = product.name;
  $("[data-product-description]").textContent = product.description;
  $("[data-product-pieces]").textContent = `${product.pieces} brownies per box`;
  $("[data-product-price]").innerHTML = `${money(product.price)} <small>/ box</small>`;
  $("[data-gallery-prev]").onclick = () => show(galleryIndex - 1);
  $("[data-gallery-next]").onclick = () => show(galleryIndex + 1);
  $("[data-gallery-dots]").onclick = event => { if (event.target.dataset.galleryDot !== undefined) show(Number(event.target.dataset.galleryDot)); };
  galleryStage?.addEventListener("pointerdown", event => {
    if (event.target.closest("button")) return;
    stageWidth = galleryStage.clientWidth;
    pointerId = event.pointerId;
    startX = event.clientX;
    startY = event.clientY;
    dragX = 0;
    dragDirection = 0;
    isDragging = true;
    isHorizontal = false;
    galleryStage.setPointerCapture?.(event.pointerId);
  });
  galleryStage?.addEventListener("pointermove", event => {
    if (!isDragging || event.pointerId !== pointerId) return;
    const deltaX = event.clientX - startX;
    const deltaY = event.clientY - startY;
    if (!isHorizontal && Math.abs(deltaX) < 8 && Math.abs(deltaY) < 8) return;
    if (!isHorizontal) {
      if (Math.abs(deltaY) > Math.abs(deltaX)) { isDragging = false; galleryStage.releasePointerCapture?.(event.pointerId); return; }
      isHorizontal = true;
      galleryStage.classList.add("is-dragging");
    }
    event.preventDefault();
    dragX = deltaX;
    const direction = deltaX < 0 ? 1 : -1;
    if (direction !== dragDirection) prepareDragImage(direction);
    if (frameId) return;
    frameId = requestAnimationFrame(() => {
      frameId = 0;
      image.style.transform = `translate3d(${dragX}px, 0, 0)`;
      dragImage.style.transform = `translate3d(${dragDirection * stageWidth + dragX}px, 0, 0)`;
    });
  }, { passive: false });
  const endDrag = event => {
    if (event.pointerId !== pointerId) return;
    galleryStage.releasePointerCapture?.(event.pointerId);
    pointerId = null;
    if (frameId) { cancelAnimationFrame(frameId); frameId = 0; }
    if (!isHorizontal) { isDragging = false; return; }
    isDragging = false;
    galleryStage.classList.remove("is-dragging");
    const threshold = galleryStage.getBoundingClientRect().width * .22;
    finishDrag(Math.abs(dragX) > Math.max(45, threshold));
  };
  galleryStage?.addEventListener("pointerup", endDrag);
  galleryStage?.addEventListener("pointercancel", endDrag);

  const renderFields = () => {
    const quantity = Number($("[data-box-qty-value]").textContent);
    const previous = $$('[data-box-sentence]').map(input => input.value);
    const previousAddOns = $$(".box-customization").map(field => [...field.querySelectorAll("[data-box-addon]:checked")].map(input => input.value));
    const max = product.options?.maxMessageLength || 60;
    $("[data-box-fields]").innerHTML = Array.from({ length: quantity }, (_, index) => `<div class="box-customization"><label><span>Box ${index + 1} <small>Optional · this sentence is written on this box</small></span><input data-box-sentence maxlength="${max}" value="${escapeHtml(previous[index] || "")}" placeholder="e.g. Happy Birthday Sarah"></label><fieldset class="addon-field"><legend>Add-ons <small>Choose one · optional · only available with a brownie box</small></legend>${ADD_ONS.map(addOn => `<label class="addon-toggle"><input type="radio" name="addon-box-${index}" data-box-addon value="${addOn.id}" ${previousAddOns[index]?.includes(addOn.id) ? "checked" : ""}><span>${addOn.name} <b>+${money(addOn.price)}</b></span></label>`).join("")}</fieldset></div>`).join("");
    $$('[data-box-addon]').forEach(input => { input.dataset.wasChecked = String(input.checked); input.onclick = () => { if (input.dataset.wasChecked === "true") input.checked = false; $$(`[data-box-addon][name="${input.name}"]`).forEach(option => { option.dataset.wasChecked = String(option.checked); }); }; });
    $("[data-box-total]").textContent = `${quantity} ${quantity === 1 ? "box" : "boxes"} · ${quantity * product.pieces} brownies`;
  };
  $(".box-count").onclick = event => { const button = event.target.closest("[data-box-qty]"); if (!button) return; $("[data-box-qty-value]").textContent = Math.max(1, Math.min(20, Number($("[data-box-qty-value]").textContent) + Number(button.dataset.boxQty))); renderFields(); };
  $("[data-product-add]").onclick = () => { Cart.addBoxes(product.id, $$(".box-customization").map(field => ({ message: field.querySelector("[data-box-sentence]").value, addOns: [...field.querySelectorAll("[data-box-addon]:checked")].map(input => input.value) }))); renderProductCart(); $("[data-cart-count]").textContent = Cart.count(); $(".cart-drawer")?.classList.add("is-open"); $(".drawer-backdrop")?.classList.add("is-open"); };
  show(0); renderFields();
}

function renderProductCart() { const content = $("[data-cart-content]"); if (!content) return; const boxes = Cart.detailed(); content.innerHTML = boxes.length ? `<div class="cart-items">${boxes.map(box => `<div class="cart-item" data-uid="${box.uid}"><img src="${box.product.image}" alt="${escapeHtml(box.product.name)}"><div><h3>${escapeHtml(box.product.name)}</h3><p>${box.product.pieces} brownies · ${money(box.product.price)}</p>${box.addOnItems.length ? `<p class="cart-addons">Add-ons: ${box.addOnItems.map(addOn => `${escapeHtml(addOn.name)} (+${money(addOn.price)})`).join(", ")}</p>` : ""}<label class="cart-customization">${box.message ? "Custom sentence" : "Add a custom sentence"}<input data-product-cart-message maxlength="${box.product.options?.maxMessageLength || 60}" value="${escapeHtml(box.message)}" placeholder="Optional"></label><div class="qty"><button type="button" data-product-cart-qty="-1">−</button><span>1 box</span><button type="button" data-product-cart-qty="1">+</button></div></div><strong>${money(Cart.itemTotal(box))}</strong></div>`).join("")}</div><div class="cart-total"><span>${boxes.length} ${boxes.length === 1 ? "box" : "boxes"}</span><strong>${money(Cart.total())}</strong></div><button type="button" class="button button-dark full-button" data-product-checkout>Checkout</button>` : `<div class="empty-cart"><h3>Your cart is waiting.</h3><p>Add a box of brownies and make it yours.</p></div>`; content.querySelectorAll("[data-product-cart-qty]").forEach(button => button.onclick = () => { Cart.change(button.closest("[data-uid]").dataset.uid, Number(button.dataset.productCartQty)); renderProductCart(); }); content.querySelectorAll("[data-product-cart-message]").forEach(input => input.onchange = () => Cart.update(input.closest("[data-uid]").dataset.uid, input.value)); $("[data-product-checkout]")?.addEventListener("click", () => { location.href = "checkout.html"; }); }
Cart.changed = () => { renderProductCart(); $$('[data-cart-count]').forEach(node => node.textContent = Cart.count()); };
window.addEventListener("storage", event => { if (event.key === "zeebox-cart") { Cart.items = normalizeCart(); Cart.changed(); } });
renderProductCart();
$("[data-open-cart]")?.addEventListener("click", () => { renderProductCart(); $(".cart-drawer")?.classList.add("is-open"); $(".drawer-backdrop")?.classList.add("is-open"); });
$$('[data-close-cart]').forEach(button => button.onclick = () => { $(".cart-drawer")?.classList.remove("is-open"); $(".drawer-backdrop")?.classList.remove("is-open"); });
const decorateProductCart = () => { $$(".cart-item").forEach(item => { if (item.querySelector(".cart-remove")) return; const remove = document.createElement("button"); remove.type = "button"; remove.className = "cart-remove"; remove.textContent = "Remove"; remove.onclick = () => Cart.remove(item.dataset.uid); item.querySelector(".qty")?.after(remove); }); };
const decorateProductCartEditors = () => { const boxes = Cart.detailed(); $$(".cart-item").forEach(item => { if (item.querySelector("[data-update-cart-item]")) return; const box = boxes.find(entry => entry.uid === item.dataset.uid); if (!box) return; const editor = document.createElement("fieldset"); editor.className = "cart-addons-editor"; editor.innerHTML = `<legend>Edit add-ons</legend>${ADD_ONS.map(addOn => `<label><input type="radio" name="product-cart-addon-${box.uid}" data-cart-addon value="${addOn.id}" ${box.addOns?.includes(addOn.id) ? "checked" : ""}><span>${escapeHtml(addOn.name)} <b>+${money(addOn.price)}</b></span></label>`).join("")}`; const update = document.createElement("button"); update.type = "button"; update.className = "cart-update"; update.dataset.updateCartItem = ""; update.textContent = "Update"; update.onclick = () => { const addOns = [...item.querySelectorAll("[data-cart-addon]:checked")].map(input => input.value); Cart.update(item.dataset.uid, item.querySelector("[data-product-cart-message]")?.value || "", addOns); update.textContent = "Updated"; window.setTimeout(() => { if (update.isConnected) update.textContent = "Update"; }, 1200); }; item.querySelector(".qty")?.before(editor); item.querySelector(".qty")?.after(update); }); };
decorateProductCart();
decorateProductCartEditors();
new MutationObserver(() => { decorateProductCart(); decorateProductCartEditors(); }).observe($("[data-cart-content]") || document.body, { childList: true, subtree: true });
