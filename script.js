
(() => {
  const cart = new Map();
  const countEl = document.getElementById("cartCount");
  const overlay = document.getElementById("cartOverlay");
  const itemsEl = document.getElementById("cartItems");

  if (!countEl || !overlay || !itemsEl) {
    console.error("GRNZ cart: required cart elements are missing.");
    return;
  }

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, ch => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;",
      '"': "&quot;", "'": "&#39;"
    }[ch]));
  }

  function renderCart() {
    countEl.textContent = [...cart.values()].reduce((sum, item) => sum + item.qty, 0);

    if (!cart.size) {
      itemsEl.innerHTML = '<p class="empty-cart">Your cart is empty.</p>';
      return;
    }

    itemsEl.innerHTML = [...cart.values()].map(item => `
      <div class="cart-line">
        <div class="cart-item-name">
          <strong>${escapeHtml(item.name)}</strong>
          <small>₹${item.price} · ${escapeHtml(item.unit)} · Subtotal: ₹${item.price * item.qty}</small>
        </div>
        <div class="cart-qty">
          <button type="button" data-action="minus" data-name="${escapeHtml(item.name)}">−</button>
          <span>${item.qty}</span>
          <button type="button" data-action="plus" data-name="${escapeHtml(item.name)}">+</button>
          <button type="button" class="cart-remove" data-action="remove" data-name="${escapeHtml(item.name)}">Remove</button>
        </div>
      </div>`).join("");
  }

  function openCart() {
    overlay.classList.add("is-open");
    overlay.setAttribute("aria-hidden", "false");
  }

  function closeCart() {
    overlay.classList.remove("is-open");
    overlay.setAttribute("aria-hidden", "true");
  }

  // Add any product to cart
  function addToCart(button) {
    const name = button.dataset.product;
    const price = Number(button.dataset.price);

    if (!name || !Number.isFinite(price)) {
      alert("Product details are missing. Please refresh the page.");
      return;
    }

    const existing = cart.get(name);

    if (existing) {
      existing.qty++;
    } else {
      cart.set(name, {
        name,
        qty: 1,
        price,
        unit: button.dataset.quantity || "",
        ingredients: button.dataset.ingredients || ""
      });
    }

    renderCart();
    openCart();
  }

  // Delegated handler: works for all product buttons
  document.addEventListener("click", event => {
    const button = event.target.closest(".add-cart, .subscription-add-cart");

    if (!button) return;

    event.preventDefault();
    addToCart(button);
  });

  document.getElementById("cartTrigger")?.addEventListener("click", openCart);
  document.getElementById("cartClose")?.addEventListener("click", closeCart);

  overlay.addEventListener("click", event => {
    if (event.target === overlay) closeCart();
  });

  document.addEventListener("keydown", event => {
    if (event.key === "Escape") closeCart();
  });

  // Cart quantity and remove buttons
  itemsEl.addEventListener("click", event => {
    const button = event.target.closest("button[data-action]");
    if (!button) return;

    const item = cart.get(button.dataset.name);
    if (!item) return;

    if (button.dataset.action === "plus") item.qty++;
    else if (button.dataset.action === "minus") item.qty--;
    else if (button.dataset.action === "remove") {
      cart.delete(button.dataset.name);
      renderCart();
      return;
    }

    if (item.qty <= 0) cart.delete(button.dataset.name);
    renderCart();
  });

  // Billing details form
  const billingHTML = `
  <div id="billingOverlay" class="billing-overlay" hidden>
    <form id="billingForm" class="billing-form">
      <button type="button" id="billingClose" class="billing-close">×</button>
      <h2>Billing details</h2>
      <label>First name *<input name="firstName" required></label>
      <label>Last name *<input name="lastName" required></label>
      <label>Country / Region *<input value="India" readonly></label>
      <label>Street address *<input name="street" required></label>
      <label>Apartment, suite, unit (optional)<input name="apartment"></label>
      <label>Town / City *<input name="city" required></label>
      <label>State *<input name="state" required></label>
      <label>PIN code *<input name="pin" required pattern="[0-9]{6}" maxlength="6"></label>
      <section class="delivery-location-box" aria-live="polite">
        <strong>Delivery distance & charge</strong>
        <p>Allow location access while at the delivery address to estimate the distance from GRNZ, Almasguda, Hyderabad.</p>
        <button type="button" id="detectDeliveryLocation" class="button delivery-location-button">Use delivery location</button>
        <p id="deliveryEstimate" class="delivery-estimate">Location is needed to calculate your delivery charge.</p>
        <small>Distance is estimated in a straight line from Almasguda centre (PIN 500058). Road distance may differ.</small>
      </section>
      <section class="payment-order-summary" aria-live="polite" aria-label="Payment summary">
        <h3>Payment summary</h3>
        <div id="paymentOrderSummary"><p>Capture your delivery location to calculate the delivery charge and final total.</p></div>
      </section>
      <label>Phone number *<input name="phone" required pattern="[6-9][0-9]{9}" maxlength="10"></label>
      <label>Email address *<input name="email" type="email" required></label>
      <button type="submit" class="button" id="continueToPaymentButton">Continue to payment</button>
    </form>
  </div>`;

  document.body.insertAdjacentHTML("beforeend", billingHTML);

  const style = document.createElement("style");
  style.textContent = `
    .billing-overlay{position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:9999;display:flex;align-items:center;justify-content:center;padding:16px;overflow:auto}
    .billing-overlay[hidden]{display:none!important}
    .billing-form{position:relative;background:white;color:#222;width:min(100%,520px);max-height:90vh;overflow:auto;padding:24px;border-radius:16px;display:grid;gap:12px}
    .billing-form h2{margin:0 0 8px}
    .billing-form label{display:grid;gap:6px;font-size:13px;color:#777;font-weight:600}
    .billing-form input{box-sizing:border-box;width:100%;padding:12px;border:1px solid #ddd;border-radius:9px;font:inherit;font-size:15px;color:#222}
    .billing-close{position:absolute;right:14px;top:10px;border:0;background:none;font-size:28px;cursor:pointer}
    .delivery-location-box{display:grid;gap:8px;padding:13px;border:1px solid #d9e7d2;border-radius:12px;background:#f5f9f1}
    .delivery-location-box>strong{color:#173f27;font-size:15px}
    .delivery-location-box p{margin:0;color:#52664d;font-size:13px;line-height:1.45}
    .delivery-location-box small{color:#687765;font-size:11px;line-height:1.45}
    .delivery-location-button{border:0;justify-self:start;cursor:pointer;font:inherit}
    .delivery-estimate{font-weight:700!important;color:#225a2e!important}
    .payment-order-summary{display:grid;gap:9px;padding:15px;border:1px solid #cbdcc1;border-radius:12px;background:#fbfdf8;color:#173f27}
    .payment-order-summary h3{margin:0;font-size:16px}
    .payment-summary-row{display:flex;justify-content:space-between;gap:16px;font-size:14px;color:#425345}
    .payment-summary-row strong{color:#173f27}
    .payment-summary-total{display:flex;justify-content:space-between;gap:16px;padding-top:10px;border-top:1px solid #dce7d6;font-size:16px;font-weight:800;color:#173f27}
    .payment-order-summary p{margin:0;font-size:13px;line-height:1.45;color:#657565}
  `;
  document.head.appendChild(style);

  const billingOverlay = document.getElementById("billingOverlay");
  const billingForm = document.getElementById("billingForm");

  function openBilling() {
    billingOverlay.hidden = false;
  }

  function closeBilling() {
    billingOverlay.hidden = true;
  }

  document.getElementById("billingClose").addEventListener("click", closeBilling);

  billingOverlay.addEventListener("click", event => {
    if (event.target === billingOverlay) closeBilling();
  });

  const DELIVERY_ORIGIN = {lat: 17.311442, lng: 78.534851}; // Approximate Almasguda centre, Hyderabad (PIN 500058)
  let deliveryLocation = null;

  function haversineKm(a, b) {
    const rad = value => value * Math.PI / 180;
    const dLat = rad(b.lat - a.lat);
    const dLng = rad(b.lng - a.lng);
    const lat1 = rad(a.lat);
    const lat2 = rad(b.lat);
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
    return 6371 * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
  }

  function calculateDeliveryFee(distanceKm) {
    if (distanceKm <= 2) return 20;
    if (distanceKm <= 5) return 30;
    if (distanceKm <= 8) return 50;
    if (distanceKm <= 10) return 70;
    return 70 + Math.ceil(distanceKm - 10) * 10;
  }

  const locationButton = document.getElementById("detectDeliveryLocation");
  const estimateEl = document.getElementById("deliveryEstimate");
  const paymentSummaryEl = document.getElementById("paymentOrderSummary");
  const continueToPaymentButton = document.getElementById("continueToPaymentButton");

  function renderPaymentSummary() {
    const itemsSubtotal = [...cart.values()].reduce((sum, item) => sum + item.price * item.qty, 0);
    if (!deliveryLocation) {
      paymentSummaryEl.innerHTML = `
        <div class="payment-summary-row"><span>Items subtotal</span><strong>₹${itemsSubtotal}</strong></div>
        <div class="payment-summary-row"><span>Delivery charge</span><span>Calculate after location</span></div>
        <p>Use the delivery-location button above to see your delivery fee and final amount before paying.</p>`;
      continueToPaymentButton.textContent = "Continue to payment";
      return;
    }

    const distanceKm = haversineKm(DELIVERY_ORIGIN, deliveryLocation);
    const roundedDistance = Math.round(distanceKm * 10) / 10;
    const deliveryFee = calculateDeliveryFee(distanceKm);
    const total = itemsSubtotal + deliveryFee;
    paymentSummaryEl.innerHTML = `
      <div class="payment-summary-row"><span>Items subtotal</span><strong>₹${itemsSubtotal}</strong></div>
      <div class="payment-summary-row"><span>Delivery charge (${roundedDistance.toFixed(1)} km est.)</span><strong>₹${deliveryFee}</strong></div>
      <div class="payment-summary-total"><span>Total payable</span><strong>₹${total}</strong></div>
      <p>Razorpay will collect this total, including delivery charges.</p>`;
    continueToPaymentButton.textContent = `Continue to payment · ₹${total}`;
  }

  locationButton.addEventListener("click", () => {
    if (!navigator.geolocation) {
      estimateEl.textContent = "Location is not supported by this browser. Please try a different browser or device.";
      return;
    }
    locationButton.disabled = true;
    locationButton.textContent = "Getting location…";
    estimateEl.textContent = "Please allow location access to calculate your delivery charge.";
    navigator.geolocation.getCurrentPosition(position => {
      const coords = {lat: position.coords.latitude, lng: position.coords.longitude};
      const distanceKm = haversineKm(DELIVERY_ORIGIN, coords);
      const roundedDistance = Math.round(distanceKm * 10) / 10;
      deliveryLocation = {lat: coords.lat, lng: coords.lng};
      estimateEl.textContent = `Estimated delivery distance: ${roundedDistance.toFixed(1)} km.`;
      renderPaymentSummary();
      locationButton.textContent = "Location captured";
      locationButton.disabled = false;
    }, error => {
      const messages = {
        1: "Location permission was denied. Please allow location access in your browser settings.",
        2: "Your location could not be determined. Please try again.",
        3: "Location request timed out. Please try again."
      };
      estimateEl.textContent = messages[error.code] || "Unable to get your location. Please try again.";
      renderPaymentSummary();
      locationButton.textContent = "Try location again";
      locationButton.disabled = false;
    }, {enableHighAccuracy: true, timeout: 15000, maximumAge: 60000});
  });

  function openBilling() {
    billingOverlay.hidden = false;
  }

  function closeBilling() {
    billingOverlay.hidden = true;
  }

  async function startPayment(billing) {
    const items = [...cart.values()];
    const button = document.getElementById("checkoutButton");
    const originalText = button.textContent;

    if (!deliveryLocation) {
      alert("Please capture your delivery location so GRNZ can calculate the delivery charge.");
      openBilling();
      return;
    }

    if (typeof window.Razorpay !== "function") {
      alert("Razorpay Checkout did not load. Refresh the page.");
      return;
    }

    button.disabled = true;
    button.textContent = "Creating secure order…";

    try {
      // Build the customer object explicitly from the validated billing form.
      // The Pages Function requires this exact `customer` property to create
      // the signed receipt data used after Razorpay payment verification.
      const customerDetails = {
        name: `${billing.firstName || ""} ${billing.lastName || ""}`.trim(),
        email: String(billing.email || "").trim(),
        phone: String(billing.phone || "").replace(/\D/g, ""),
        street: String(billing.street || "").trim(),
        apartment: String(billing.apartment || "").trim(),
        city: String(billing.city || "").trim(),
        state: String(billing.state || "").trim(),
        pin: String(billing.pin || "").trim()
      };
      const missingCustomerFields = [
        ["name", customerDetails.name],
        ["email", customerDetails.email],
        ["phone", customerDetails.phone],
        ["street", customerDetails.street],
        ["city", customerDetails.city],
        ["state", customerDetails.state],
        ["PIN code", customerDetails.pin]
      ].filter(([, value]) => !value).map(([label]) => label);
      if (missingCustomerFields.length) {
        throw new Error(`Please complete these customer details: ${missingCustomerFields.join(", ")}.`);
      }

      const createOrderPayload = {
        items: items.map(item => ({name: item.name, qty: item.qty, unit: item.unit})),
        customer: customerDetails,
        deliveryLocation
      };
      const response = await fetch("/api/create-order", {
        method: "POST",
        cache: "no-store",
        headers: {
          "content-type": "application/json",
          "x-grnz-checkout-version": "2026-11-13-customer-details-fix"
        },
        body: JSON.stringify(createOrderPayload)
      });

      const responseText = await response.text();
      const contentType = response.headers.get("content-type") || "(missing content-type)";
      let order;
      try {
        order = JSON.parse(responseText);
      } catch (parseError) {
        const preview = responseText
          .replace(/<script[\s\S]*?<\/script>/gi, " ")
          .replace(/<style[\s\S]*?<\/style>/gi, " ")
          .replace(/<[^>]*>/g, " ")
          .replace(/\s+/g, " ")
          .trim()
          .slice(0, 180);
        console.error("GRNZ /api/create-order returned non-JSON", {
          status: response.status,
          contentType,
          responsePreview: preview
        });
        throw new Error(
          `GRNZ payment API did not return JSON (HTTP ${response.status}; ${contentType}). ` +
          (preview ? `Server response: ${preview}. ` : "") +
          "Check that functions/api/create-order.js was deployed from the website project root using Wrangler."
        );
      }

      if (!response.ok) {
        throw new Error(order.details || order.error || `Order creation failed (HTTP ${response.status}).`);
      }
      if (!order.keyId || !order.orderId || !Number.isFinite(Number(order.amount)) || !order.orderToken) {
        console.error("GRNZ create-order JSON is missing Razorpay fields", order);
        throw new Error("Cloudflare returned JSON, but the Razorpay order ID, key ID or amount is missing. Redeploy the current create-order Function.");
      }

      const address = [billing.street, billing.apartment, billing.city, billing.state, billing.pin, "India"]
        .filter(Boolean).join(", ");

      const checkout = new window.Razorpay({
        key: order.keyId,
        amount: order.amount,
        currency: order.currency || "INR",
        name: "GRNZ Go Greens",
        description: `Items ₹${order.subtotal} + Delivery ₹${order.deliveryFee} (${order.distanceKm} km est.)`,
        order_id: order.orderId,
        image: "images/grnz-gold-logo.png",
        prefill: {
          name: billing.firstName + " " + billing.lastName,
          email: billing.email,
          contact: billing.phone
        },
        notes: {
          source: "GRNZ website",
          billing_address: address,
          delivery_distance_km: String(order.distanceKm),
          items_subtotal_inr: String(order.subtotal),
          delivery_fee_inr: String(order.deliveryFee),
          total_payable_inr: String(order.totalAmount)
        },
        theme: {color: "#70ad47"},

        handler: async function(payment) {
          button.textContent = "Verifying payment…";
          try {
            const verifyResponse = await fetch("/api/verify-payment", {
              method: "POST",
              headers: {"content-type": "application/json"},
              body: JSON.stringify({...payment, orderToken: order.orderToken})
            });
            const verification = await verifyResponse.json();
            if (!verifyResponse.ok || !verification.verified) {
              throw new Error(verification.error || "Payment verification failed.");
            }

            if (verification.emailSent) {
              alert(`Payment verified! Your GRNZ order ${payment.razorpay_order_id} is confirmed. Order details have been emailed to you and GRNZ.`);
            } else {
              console.warn("GRNZ payment verified but email notification was not sent:", verification.emailMessage || "Email configuration required.");
              alert(`Payment verified and your order is confirmed (${payment.razorpay_order_id}), but the email notification could not be sent. Please contact GRNZ at medhgrnz@gmail.com and share Payment ID: ${payment.razorpay_payment_id}. Do not pay again.`);
            }
            cart.clear();
            renderCart();
            closeCart();
          } catch (error) {
            alert(error.message + " If money was deducted, do not pay again.");
          } finally {
            button.disabled = false;
            button.textContent = originalText;
          }
        },
        modal: {ondismiss: () => {button.disabled = false; button.textContent = originalText;}}
      });

      checkout.on("payment.failed", event => {
        alert(event.error?.description || "Payment failed.");
        button.disabled = false;
        button.textContent = originalText;
      });
      checkout.open();
    } catch (error) {
      alert(error.message || "Unable to start payment.");
      button.disabled = false;
      button.textContent = originalText;
    }
  }

  document.getElementById("checkoutButton").addEventListener("click", () => {
    if (!cart.size) {
      alert("Your cart is empty.");
      return;
    }
    billingForm.reset();
    deliveryLocation = null;
    locationButton.disabled = false;
    locationButton.textContent = "Use delivery location";
    estimateEl.textContent = "Location is needed to calculate your delivery charge.";
    renderPaymentSummary();
    openBilling();
  });

  billingForm.addEventListener("submit", async event => {
    event.preventDefault();
    if (!billingForm.reportValidity()) return;
    if (!deliveryLocation) {
      estimateEl.textContent = "Please use the button above to capture your delivery location before payment.";
      return;
    }
    const billing = Object.fromEntries(new FormData(billingForm).entries());
    closeBilling();
    await startPayment(billing);
  });

  const year = document.getElementById("year");
  if (year) year.textContent = new Date().getFullYear();

  const menuButton = document.querySelector(".menu-toggle");

  if (menuButton) {
    menuButton.addEventListener("click", () => {
      const nav = document.querySelector(".nav");
      const isOpen = nav.classList.toggle("open");
      menuButton.setAttribute("aria-expanded", String(isOpen));
    });
  }

  // Product search
  const searchTrigger = document.getElementById("searchTrigger");
  const productSearch = document.getElementById("productSearch");
  const productSearchInput = document.getElementById("productSearchInput");

  if (searchTrigger && productSearch && productSearchInput) {
    searchTrigger.addEventListener("click", () => {
      productSearch.hidden = !productSearch.hidden;

      if (!productSearch.hidden) {
        productSearchInput.focus();
      } else {
        productSearchInput.value = "";
        filterProducts("");
      }
    });

    productSearchInput.addEventListener("input", () => {
      filterProducts(productSearchInput.value);
    });
  }

  function filterProducts(query) {
    const q = (query || "").trim().toLowerCase();

    document.querySelectorAll(".product,.salad-card,.vegetable-card").forEach(card => {
      card.style.display =
        !q || card.textContent.toLowerCase().includes(q) ? "" : "none";
    });
  }

  renderCart();
})();
