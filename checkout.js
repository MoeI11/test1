/* ==========================================================
 * js/pages/checkout.js
 * Address, time, payment, tip, promo and order summary
 * ========================================================== */

function renderCheckout(){
  const el = $("#page-checkout");
  const t = totals();
  if (!t.rows.length){
    el.innerHTML = emptyState("bag", "Your bag is empty", "Add something from a restaurant to check out.", `<a class="btn primary" href="restaurants.html">Browse restaurants</a>`);
    return;
  }
  const pickup = S.mode === "Pickup", a = selectedAddress();
  const slots = [];
  const start = new Date(Date.now() + 60 * 60000); start.setMinutes(Math.ceil(start.getMinutes() / 15) * 15, 0, 0);
  for (let i = 0; i < 12; i++){
    const d = new Date(start.getTime() + i * 30 * 60000);
    slots.push(`${d.toDateString() === new Date().toDateString() ? "Today" : "Tomorrow"} ${d.toLocaleTimeString([], {hour: "2-digit", minute: "2-digit"})}`);
  }
  el.innerHTML = `
    <div class="page-head"><h1>Checkout</h1><p>${esc(t.r?.name || "")}</p></div>
    <div class="co-layout">
      <form id="co-form" class="co-form" novalidate>
        <section class="co-sec">
          <h3>Order type</h3>
          ${segHTML("mode", [["Delivery", `${icon("bike")}Delivery`], ["Pickup", `${icon("store")}Pickup`]], S.mode, "mode")}
        </section>

        ${pickup ? `
        <section class="co-sec">
          <h3>Pickup from</h3>
          <div class="store-card" style="--tile:${restaurantColor(t.r)}"><div class="store-art">${thumb(restaurantModel(t.r), t.r.image)}</div>
          <div><b>${esc(t.r.name)}</b><p>${t.m.km.toFixed(1)} km away · ready in about ${t.m.eta} min</p><p class="muted-sm">Show your order number at the counter.</p></div></div>
        </section>` : `
        <section class="co-sec">
          <h3>Delivery address</h3>
          ${S.addresses.length ? `<div class="addr-chips">${S.addresses.map(x => `<button type="button" class="chip ${x.id === S.addrId ? "on" : ""}" data-action="use-address" data-id="${x.id}">${icon(x.label === "Work" ? "store" : "home")}${esc(x.label)} · ${esc(x.street)}</button>`).join("")}</div>` : ""}
          <div class="grid-2">
            <label class="fld"><span>Building *</span><input id="co-building" value="${esc(a?.building || "")}" autocomplete="address-line2"></label>
            <label class="fld"><span>Floor / apartment *</span><input id="co-apt" value="${esc(a?.apt || "")}"></label>
          </div>
          <label class="fld"><span>Street & area *</span><input id="co-street" value="${esc(a?.street || "")}" autocomplete="address-line1"></label>
          <label class="fld"><span>City *</span><input id="co-city" value="${esc(a?.city || "")}" autocomplete="address-level2"></label>
          <label class="check"><input type="checkbox" id="co-save" ${S.addresses.length ? "" : "checked"}><span></span>Save this address</label>
        </section>`}

        <section class="co-sec">
          <h3>When</h3>
          <div class="radio-cards two">
            <label class="rc"><input type="radio" name="when" value="asap" checked><span>${icon("bolt")}<b>As soon as possible</b><small>${pickup ? "Ready in " + t.m.eta + " min" : t.m.etaLabel}</small></span></label>
            <label class="rc"><input type="radio" name="when" value="later"><span>${icon("calendar")}<b>Schedule</b><small>Pick a time</small></span></label>
          </div>
          <label class="fld hidden" id="co-slot-wrap"><span>Time</span><select id="co-slot">${slots.map(s => `<option>${s}</option>`).join("")}</select></label>
        </section>

        <section class="co-sec">
          <h3>Contact</h3>
          <div class="grid-2">
            <label class="fld"><span>Full name *</span><input id="co-name" value="${esc(S.profile.name)}" autocomplete="name"></label>
            <label class="fld"><span>Phone *</span><input id="co-phone" type="tel" inputmode="tel" value="${esc(S.profile.phone)}" placeholder="01012345678" autocomplete="tel"></label>
          </div>
        </section>

        <section class="co-sec">
          <h3>Payment</h3>
          <div class="radio-cards three">
            <label class="rc"><input type="radio" name="pay" value="Cash" checked><span>${icon("cash")}<b>Cash</b><small>Pay on ${pickup ? "pickup" : "delivery"}</small></span></label>
            <label class="rc"><input type="radio" name="pay" value="Card on delivery"><span>${icon("card")}<b>Card</b><small>Card machine at the ${pickup ? "counter" : "door"}</small></span></label>
            <label class="rc"><input type="radio" name="pay" value="Wallet"><span>${icon("wallet")}<b>Wallet</b><small>Demo balance</small></span></label>
          </div>
        </section>

        ${pickup ? "" : `
        <section class="co-sec">
          <h3>Tip your rider</h3>
          <p class="muted-sm">Your rider keeps all of it.</p>
          <div class="tips">${[0, 1, 2, 3, 5].map(v => `<button type="button" class="chip ${S.tip === v ? "on" : ""}" data-action="tip" data-v="${v}">${v ? "$" + v : "Not now"}</button>`).join("")}</div>
        </section>
        <section class="co-sec">
          <h3>Drop-off</h3>
          <label class="switch row"><input type="checkbox" id="co-contactless"><span class="track"><i></i></span>${icon("door")}Leave it at my door</label>
          <label class="switch row"><input type="checkbox" id="co-cutlery"><span class="track"><i></i></span>${icon("fork")}Include cutlery</label>
          <label class="fld"><span>Note for the rider</span><textarea id="co-notes" rows="2" placeholder="Gate code, landmark…"></textarea></label>
        </section>`}
        <p class="form-error" id="co-error" role="alert"></p>
      </form>
      <aside class="co-side" id="co-side"></aside>
    </div>`;
  renderCoSide();
}

function renderCoSide(){
  const el = $("#co-side"); if (!el) return;
  const t = totals();
  const fee = S.mode === "Pickup" ? "Free" : (!t.fee && t.baseFee) ? `<s>${money(t.baseFee)}</s> Free` : money(t.fee);
  const usable = REWARDS.filter(rw => S.points >= rw.pts || S.reward === rw.id);
  el.innerHTML = `
    <div class="co-card">
      <h3>Your order</h3>
      <div class="bag-lines">${bagLinesHTML(t, false)}</div>
      <a class="link" href="restaurant.html?id=${t.r?.id}">${icon("plus")}Add more items</a>
    </div>
    <div class="co-card">
      ${S.promo ? `<div class="applied">${icon("percent")}<span><b>${S.promo}</b> ${esc(PROMO_CODES[S.promo].label)}${t.promoNote ? `<small>${esc(t.promoNote)}</small>` : ""}</span><button class="x" data-action="remove-code" aria-label="Remove code">${icon("close")}</button></div>`
        : `<div class="promo-row"><input id="promo-input" placeholder="Promo code" aria-label="Promo code" autocomplete="off"><button class="btn small dark" data-action="apply-code-input">Apply</button></div>`}
      ${usable.length ? `<label class="fld"><span>Reward</span><select id="co-reward"><option value="">No reward</option>${usable.map(rw => `<option value="${rw.id}" ${S.reward === rw.id ? "selected" : ""}>${rw.title} · ${rw.pts} pts</option>`).join("")}</select></label>` : ""}
      ${t.rewardNote ? `<p class="note">${icon("alert")}${esc(t.rewardNote)}</p>` : ""}
      <div class="sum">
        <div class="sum-row"><span>Subtotal</span><b>${money(t.sub)}</b></div>
        ${t.offer ? `<div class="sum-row good"><span>${esc(t.r.name)} · ${esc(t.offerLabel)}</span><b>−${money(t.offer)}</b></div>` : ""}
        ${t.promo ? `<div class="sum-row good"><span>Code ${S.promo}</span><b>−${money(t.promo)}</b></div>` : ""}
        ${t.reward ? `<div class="sum-row good"><span>Reward · ${esc(t.rewardObj.title)}</span><b>−${money(t.reward)}</b></div>` : ""}
        <div class="sum-row"><span>Delivery${t.feeNote ? ` <small>(${esc(t.feeNote)})</small>` : ""}</span><b>${fee}</b></div>
        <div class="sum-row"><span>Service fee</span><b>${money(t.service)}</b></div>
        ${t.tip ? `<div class="sum-row"><span>Rider tip</span><b>${money(t.tip)}</b></div>` : ""}
        <div class="sum-row"><span>Tax (8%)</span><b>${money(t.tax)}</b></div>
        <div class="sum-row total"><span>Total</span><b>${money(t.total)}</b></div>
      </div>
      ${minBar(t)}
      <p class="earn">${icon("gift")}You'll earn <b>${t.earn} points</b></p>
      <button class="btn primary full big" type="submit" form="co-form" ${t.short ? "disabled" : ""}>Place order · ${money(t.total)}</button>
      <p class="muted-sm center">Demo checkout. No real payment is taken.</p>
    </div>`;
}

function fillCoAddress(){
  const a = selectedAddress(); if (!a || !$("#co-street")) return;
  $("#co-building").value = a.building; $("#co-apt").value = a.apt; $("#co-street").value = a.street; $("#co-city").value = a.city;
  $$(".co-form .bad").forEach(x => x.classList.remove("bad"));
}

let placing = false;

async function placeOrder(){
  if (placing) return;
  const t = totals();
  if (!t.rows.length) return;
  if (t.short){ toast(`Add ${money(t.short)} more to reach the minimum order.`); return; }
  const pickup = S.mode === "Pickup";
  const need = ["co-name", "co-phone", ...(pickup ? [] : ["co-building", "co-apt", "co-street", "co-city"])];
  let bad = null;
  need.forEach(id => {
    const el = $("#" + id), v = el.value.trim();
    const wrong = !v || (id === "co-phone" && !/^[0-9+() -]{8,18}$/.test(v));
    el.classList.toggle("bad", wrong); el.closest(".fld")?.classList.toggle("bad", wrong);
    if (wrong && !bad) bad = el;
  });
  if (bad){
    $("#co-error").textContent = bad.id === "co-phone" && bad.value.trim() ? "Check your phone number (8–18 digits)." : "Fill in the highlighted fields.";
    bad.focus({preventScroll: true});
    bad.scrollIntoView({behavior: REDUCED ? "auto" : "smooth", block: "center"});
    return;
  }
  $("#co-error").textContent = "";
  const v = id => ($("#" + id)?.value || "").trim();
  const when = $("input[name='when']:checked")?.value;
  const now = Date.now();

  // send the order to the backend, if it is not running the site keeps its own copy
  let saved = null;
  placing = true;
  try {
    saved = await api("/api/orders", {
      method: "POST",
      headers: {"Content-Type": "application/json"},
      body: JSON.stringify({
        restaurant_id: t.r.id,
        mode: S.mode,
        promo_code: S.promo,
        tip: t.tip,
        customer_name: v("co-name"),
        phone: v("co-phone"),
        address: pickup ? "" : [v("co-building"), v("co-apt"), v("co-street"), v("co-city")].join(", "),
        notes: v("co-notes"),
        items: t.rows.map(x => ({dish_id: x.dish.id, qty: x.line.qty, options: x.line.sel, note: x.line.note}))
      })
    });
  } catch (err){
    placing = false;
    if (!err.offline){ $("#co-error").textContent = err.message; return; }
  }
  placing = false;

  const order = {
    id: now, createdAt: now, rid: t.r.id, rname: t.r.name,
    name: v("co-name"), phone: v("co-phone"),
    buildingNumber: pickup ? "" : v("co-building"), aptNumber: pickup ? "" : v("co-apt"),
    address: pickup ? "" : v("co-street"), city: pickup ? "" : v("co-city"),
    notes: v("co-notes"), method: S.mode, arrivalCard: S.mode !== "Pickup",
    schedule: when === "later" ? v("co-slot") : "ASAP",
    payment: $("input[name='pay']:checked")?.value || "Cash",
    contactless: !!$("#co-contactless")?.checked, cutlery: !!$("#co-cutlery")?.checked,
    items: t.rows.map(x => ({id: x.dish.id, name: x.dish.name, restaurant: t.r.name, price: x.unit, qty: x.line.qty, options: selLabel(x.dish, x.line.sel, x.line.note), sel: x.line.sel, note: x.line.note})),
    subtotal: t.sub, discount: t.offer + t.promo + t.reward, promoCode: t.promo || (S.promo === "FREEDEL" && t.feeNote === "FREEDEL") ? S.promo : null,
    reward: t.rewardObj && !t.rewardNote ? t.rewardObj.id : null,
    deliveryFee: t.fee, serviceFee: t.service, tip: t.tip, tax: t.tax, total: t.total,
    eta: t.m.eta, date: new Date(now).toLocaleString([], {dateStyle: "medium", timeStyle: "short"}),
    status: "Received", manual: false, rating: 0, issue: null, pointsEarned: t.earn
  };
  // use the numbers from the backend
  if (saved){
    order.serverId = saved.id;
    order.subtotal = saved.subtotal;
    order.discount = saved.offer_discount + saved.promo_discount;
    order.promoCode = saved.promo_code;
    order.deliveryFee = saved.delivery_fee;
    order.serviceFee = saved.service_fee;
    order.tip = saved.tip;
    order.tax = saved.tax;
    order.total = saved.total;
  }
  S.orders.unshift(order);
  const day = new Date(now).toLocaleDateString();
  if (order.reward){ const rw = REWARDS.find(x => x.id === order.reward); S.points -= rw.pts; S.pointsLog.unshift({text: `Used: ${rw.title}`, pts: -rw.pts, date: day}); }
  S.points += t.earn; S.lifetime += t.earn;
  S.pointsLog.unshift({text: `Order at ${t.r.name}`, pts: t.earn, date: day});
  S.profile.name = order.name; S.profile.phone = order.phone;
  if (!pickup && $("#co-save")?.checked && !S.addresses.some(a => a.street === order.address && a.building === order.buildingNumber)){
    const a = {id: uid("a"), label: S.addresses.length ? "Other" : "Home", building: order.buildingNumber, apt: order.aptNumber, street: order.address, city: order.city};
    S.addresses.push(a); S.addrId = a.id;
  }
  S.bag = {rid: null, lines: []}; S.promo = null; S.reward = null;
  save();
  updateAddressLabel();
  toast(`Order placed. +${t.earn} points`);
  go("track.html?id=" + order.id);
}
