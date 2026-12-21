const $ = selector => document.querySelector(selector);
const money = amount => Number(amount).toLocaleString("en-US") + " " + BUSINESS_CONFIG.currency;
const orderBoxes = Cart.detailed();
const summary = $("[data-summary]");
summary.innerHTML = orderBoxes.length
  ? '<p class="form-label">Order summary</p>' + orderBoxes.map((box, index) =>
    '<div class="summary-row"><span><strong>' + box.product.name + '</strong><br><small>Box ' + (index + 1) + ' · ' + box.product.pieces + ' brownies · ' +
    (box.message ? '“' + box.message + '”' : 'No custom sentence') +
    (box.addOnItems.length ? '<br>Add-ons: ' + box.addOnItems.map(addOn => addOn.name + ' (+' + money(addOn.price) + ')').join(", ") : '') +
    '</small></span><strong>' + money(Cart.itemTotal(box)) + '</strong></div>'
  ).join("") +
  '<div class="summary-row total-row"><span>' + orderBoxes.length + ' ' + (orderBoxes.length === 1 ? 'box' : 'boxes') + '<br>Subtotal<br><small>Delivery fees not included</small></span><strong>' + money(Cart.total()) + '</strong></div>'
  : '<div class="empty-cart"><h3>Your cart is empty.</h3><a class="button button-dark" href="index.html">Back to menu</a></div>';
$("#checkout-form").onsubmit = event => {
  event.preventDefault();
  const form = event.target, data = Object.fromEntries(new FormData(form)), error = $("[data-form-error]");
  if (!orderBoxes.length) { error.textContent = "Your cart is empty. Please add a box first."; return; }
  if (!form.checkValidity()) { error.textContent = "Please complete all required fields."; form.reportValidity(); return; }
  const address = [data.governorate, data.area, data.street, "Building " + data.building, "Floor " + data.floor, "Apartment " + data.apartment].join(", ");
  const details = orderBoxes.map((box, index) =>
    box.product.name + "\nBox " + (index + 1) + ": " + (box.message || "No custom message") +
    (box.addOnItems.length ? "\nAdd-ons: " + box.addOnItems.map(addOn => addOn.name + " (+" + money(addOn.price) + ")").join(", ") : "") +
    "\nUnit price: " + money(box.product.price) + "\nLine total: " + money(Cart.itemTotal(box))
  ).join("\n\n");
  const subtotal = money(Cart.total());
  const message = "NEW ZEEBOX ORDER\n\nCustomer Details\nName: " + data.name + "\nEmail: " + data.email + "\nPhone: " + data.phone +
    "\nAddress: " + address + (data.notes ? "\nNotes: " + data.notes : "") + "\n\nORDER DETAILS\n" + details +
    "\n\nSubtotal: " + subtotal + "\nDelivery: To be confirmed and paid by customer\nTotal before delivery: " + subtotal +
    "\n\nPlease confirm availability and delivery details. This is a request and is not confirmed until Zee Box replies.";
  window.open("https://wa.me/" + BUSINESS_CONFIG.whatsapp + "?text=" + encodeURIComponent(message), "_blank");
};
