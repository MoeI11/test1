/* ==========================================================
 * js/ui.js
 * Shared UI used by every page: cards, bag, item sheet, address sheet, dialogs, search, toasts
 * ========================================================== */

const BLANK = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";

// A 3D-rendered food image. Falls back to the photo URL, then to a coloured tile.

function thumb(model, fallback = "", cls = ""){
  const src = F3D.thumbIfReady(model);
  return `<img class="thumb ${cls}" alt="" draggable="false" data-model="${esc(model)}" data-fallback="${esc(fallback || "")}" src="${src || BLANK}">`;
}

function offerBadge(m){ return m.offer ? `<span class="badge-offer">${icon("percent")}${esc(m.offer.label)}</span>` : ""; }

function feeText(r){
  if (S.mode === "Pickup") return `${icon("store")}Pickup`;
  const f = feeFor(r);
  return f ? `${icon("bike")}${money(f)}` : `<em class="free">${icon("bike")}Free</em>`;
}

function restaurantCard(r){
  const m = meta(r), fav = S.favs.includes(r.id);
  return `
  <a class="r-card rv" href="restaurant.html?id=${esc(r.id)}" style="--tile:${restaurantColor(r)}">
    <div class="r-tile">
      <span class="tile-letter">${esc(initials(r.name))}</span>
      ${thumb(restaurantModel(r), r.image, "r-thumb")}
      ${offerBadge(m)}
      <button class="fav ${fav ? "on" : ""}" data-action="fav" data-id="${esc(r.id)}" aria-pressed="${fav}" aria-label="Save ${esc(r.name)}">${icon("heart")}</button>
    </div>
    <div class="r-body">
      <div class="r-title"><h3>${esc(r.name)}</h3><span class="rating">${icon("star")}${m.rating.toFixed(1)}</span></div>
      <p class="r-cuisine">${esc(r.cuisine)}</p>
      <p class="r-meta"><span>${icon("clock")}${S.mode === "Pickup" ? "Ready in " + m.eta + " min" : m.etaLabel}</span><span>${feeText(r)}</span><span>Min ${money(m.min)}</span></p>
    </div>
  </a>`;
}

function stepperHTML(d){
  const q = dishQty(d.id);
  if (!q) return `<button class="add-btn" data-action="quick-add" data-id="${esc(d.id)}" aria-label="Add ${esc(d.name)}">${icon("plus")}</button>`;
  return `<div class="stepper" role="group" aria-label="${esc(d.name)} quantity">
    <button data-action="dish-dec" data-id="${esc(d.id)}" aria-label="Remove one">${icon(q === 1 ? "trash" : "minus")}</button>
    <span>${q}</span>
    <button data-action="quick-add" data-id="${esc(d.id)}" aria-label="Add one">${icon("plus")}</button></div>`;
}

function dishCard(d, opts = {}){
  const info = dishInfo(d), r = restaurant(d.restaurantId);
  return `
  <article class="d-card rv" data-action="open-item" data-id="${esc(d.id)}" tabindex="0">
    <div class="d-text">
      <h4>${esc(d.name)}</h4>
      <div class="d-tags">
        ${opts.popular ? `<span class="tag hot">${icon("flame")}Popular</span>` : ""}
        ${d.builder ? `<span class="tag new">Customise</span>` : ""}
        ${info.veg ? `<span class="tag veg">${icon("leaf")}Veg</span>` : ""}
        ${info.spicy ? `<span class="tag spicy">${icon("flame")}Spicy</span>` : ""}
      </div>
      <p>${esc(d.description)}</p>
      <div class="d-price"><strong>${d.builder ? "from " : ""}${money(d.price)}</strong>${d.was ? `<s>${money(d.was)}</s>` : ""}<span class="kcal">${info.kcal} kcal</span></div>
    </div>
    <div class="d-media" style="--tile:${r ? restaurantColor(r) : "#F6C344"}">
      ${thumb(info.model, d.image)}
      <div class="stepper-slot" data-stepper="${esc(d.id)}">${stepperHTML(d)}</div>
    </div>
  </article>`;
}

function dealCard(d){
  const r = restaurant(d.restaurantId); if (!r) return "";
  const save = d.was ? Math.round((1 - d.price / d.was) * 100) : 0;
  return `
  <article class="deal-card rv" data-action="open-item" data-id="${esc(d.id)}" tabindex="0" style="--tile:${restaurantColor(r)}">
    <div class="deal-media">${thumb(dishInfo(d).model, d.image)}${save ? `<span class="save">Save ${save}%</span>` : ""}</div>
    <div class="deal-body">
      <p class="deal-from">${esc(r.name)}</p>
      <h3>${esc(d.name)}</h3>
      <p class="deal-desc">${esc(d.description)}</p>
      <div class="deal-foot">
        <div class="d-price"><strong>${money(d.price)}</strong>${d.was ? `<s>${money(d.was)}</s>` : ""}</div>
        <div class="stepper-slot" data-stepper="${esc(d.id)}">${stepperHTML(d)}</div>
      </div>
    </div>
  </article>`;
}

function rail(id, title, sub, items, link){
  if (!items.length) return "";
  return `
  <section class="rail-block">
    <div class="sec-head">
      <div><h2>${title}</h2>${sub ? `<p>${sub}</p>` : ""}</div>
      <div class="sec-actions">
        ${link ? `<a class="link" href="${link}">See all</a>` : ""}
        <button class="round" data-action="rail" data-target="${id}" data-dir="-1" aria-label="Scroll left">${icon("left")}</button>
        <button class="round" data-action="rail" data-target="${id}" data-dir="1" aria-label="Scroll right">${icon("right")}</button>
      </div>
    </div>
    <div class="rail" id="${id}">${items.join("")}</div>
  </section>`;
}

function emptyState(iconName, title, text, cta){
  return `<div class="empty rv"><div class="empty-ico">${icon(iconName)}</div><h3>${title}</h3>${text ? `<p>${text}</p>` : ""}${cta || ""}</div>`;
}

function segHTML(name, options, value, action){
  return `<div class="seg" role="radiogroup"><span class="seg-thumb"></span>${options.map(([v, label]) =>
    `<button type="button" role="radio" aria-checked="${v === value}" class="${v === value ? "on" : ""}" data-action="${action}" data-${name}="${esc(v)}">${label}</button>`).join("")}</div>`;
}

function bagLinesHTML(t, compact){
  return t.rows.map(({line, dish: d, total}) => `
    <div class="bag-line">
      ${compact ? "" : `<div class="bag-thumb" style="--tile:${restaurantColor(t.r)}">${thumb(dishInfo(d).model, d.image)}</div>`}
      <div class="bag-text"><strong>${esc(d.name)}</strong>${selLabel(d, line.sel, line.note) ? `<small>${esc(selLabel(d, line.sel, line.note))}</small>` : ""}
        <div class="stepper sm"><button data-action="line-dec" data-key="${esc(line.key)}" aria-label="Less">${icon(line.qty === 1 ? "trash" : "minus")}</button><span>${line.qty}</span><button data-action="line-inc" data-key="${esc(line.key)}" aria-label="More">${icon("plus")}</button></div>
      </div>
      <strong class="bag-price">${money(total)}</strong>
    </div>`).join("");
}

function minBar(t){
  if (!t.short) return "";
  return `<div class="min-bar"><p>Add <b>${money(t.short)}</b> to reach the ${money(t.min)} minimum</p><div class="bar"><i style="width:${clamp(t.sub / t.min * 100, 0, 100)}%"></i></div></div>`;
}

function renderMiniBag(){
  const el = $("#mini-bag"); if (!el) return;
  const t = totals();
  if (!t.rows.length){ el.innerHTML = `<h3>Your bag</h3><div class="mini-empty">${icon("bag")}<p>Your bag is empty.</p></div>`; return; }
  const other = current.name === "restaurant" && t.r && t.r.id !== current.id;
  el.innerHTML = `<h3>Your bag</h3>${other ? `<p class="note">${icon("alert")}Items from <a href="restaurant.html?id=${t.r.id}">${esc(t.r.name)}</a></p>` : ""}
    ${bagLinesHTML(t, true)}${minBar(t)}
    <div class="sum-row"><span>Subtotal</span><b>${money(t.sub)}</b></div>
    <a class="btn primary full ${t.short ? "disabled" : ""}" href="checkout.html" ${t.short ? 'aria-disabled="true" data-action="need-min"' : ""}>Checkout ${icon("arrow")}</a>`;
}

function toast(msg){
  const el = $("#toast");
  el.textContent = msg;
  el.classList.remove("show"); void el.offsetWidth; el.classList.add("show");
  clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove("show"), 2600);
}

let confirmResolve = null;

function confirmBox({title, text, ok = "Continue", cancel = "Cancel", danger = false}){
  $("#confirm-body").innerHTML = `<h3>${esc(title)}</h3>${text ? `<p>${esc(text)}</p>` : ""}
    <div class="row end"><button class="btn ghost" data-action="confirm-no">${esc(cancel)}</button><button class="btn ${danger ? "danger-fill" : "primary"}" data-action="confirm-yes">${esc(ok)}</button></div>`;
  openOverlay("confirm-sheet");
  return new Promise(res => { confirmResolve = res; });
}

function settleConfirm(v){
  closeOverlay("confirm-sheet");
  if (confirmResolve){ const r = confirmResolve; confirmResolve = null; r(v); }
}

function openOverlay(id){
  const el = $("#" + id); if (!el) return;
  el.classList.remove("hidden", "closing");
  document.body.classList.add("locked");
  requestAnimationFrame(() => el.classList.add("open"));
}

function closeOverlay(id){
  const el = $("#" + id); if (!el || el.classList.contains("hidden")) return;
  el.classList.remove("open"); el.classList.add("closing");
  setTimeout(() => { el.classList.add("hidden"); el.classList.remove("closing"); if (!$$(".overlay:not(.hidden)").length) document.body.classList.remove("locked"); }, REDUCED ? 0 : 260);
  if (id === "item-sheet"){ F3D.stopItem(); itemState = null; }
}

function closeAll(){ ["item-sheet", "address-sheet", "bag-drawer"].forEach(closeOverlay); if (confirmResolve) settleConfirm(false); }

async function addLine(d, sel, qty = 1, note = "", srcImg){
  if (!d || !d.available) return false;
  const r = restaurant(d.restaurantId);
  if (!r || !r.active){ toast("This restaurant isn't taking orders right now."); return false; }
  if (S.bag.lines.length && S.bag.rid && S.bag.rid !== d.restaurantId){
    const ok = await confirmBox({title: "Start a new bag?", text: `Your bag has items from ${restaurant(S.bag.rid)?.name || "another restaurant"}. Adding this will clear them.`, ok: "Start new bag"});
    if (!ok) return false;
    S.bag.lines = [];
  }
  S.bag.rid = d.restaurantId;
  const key = lineKey(d.id, sel, note);
  const ex = S.bag.lines.find(l => l.key === key);
  if (ex) ex.qty += qty;
  else S.bag.lines.push({key, dishId: d.id, qty, sel: JSON.parse(JSON.stringify(sel)), note: note.trim()});
  save();
  flyToBag(srcImg);
  updateBagUI();
  toast(`Added ${qty > 1 ? qty + " × " : ""}${d.name}`);
  return true;
}

function changeLine(key, delta){
  const l = S.bag.lines.find(x => x.key === key); if (!l) return;
  l.qty += delta;
  if (l.qty <= 0) S.bag.lines = S.bag.lines.filter(x => x !== l);
  if (!S.bag.lines.length){ S.bag.rid = null; }
  save(); updateBagUI();
}

function quickAdd(id, btn){
  const d = dish(id); if (!d) return;
  if (d.builder){ openItem(id); return; }
  const img = btn?.closest(".d-card, .deal-card")?.querySelector("img.thumb");
  addLine(d, defaultSel(d), 1, "", img);
}

function dishDec(id){
  const lines = S.bag.lines.filter(l => l.dishId === id);
  const l = lines[lines.length - 1]; if (l) changeLine(l.key, -1);
}

function updateBagUI(){
  const t = totals(), n = bagCount();
  $("#bag-count").textContent = n;
  $("#bag-total").textContent = money(t.sub);
  $(".bag-btn").classList.toggle("has", n > 0);
  $$("[data-stepper]").forEach(slot => { const d = dish(slot.dataset.stepper); if (d) slot.innerHTML = stepperHTML(d); });
  renderMiniBag();
  if (!$("#bag-drawer").classList.contains("hidden")) renderBagDrawer();
  if (current.name === "checkout"){ if (!n) renderCheckout(); else renderCoSide(); }
  const fb = $("#float-bag");
  const showFloat = n > 0 && ["home", "browse", "restaurant", "deals"].includes(current.name);
  fb.classList.toggle("hidden", !showFloat);
  if (showFloat) fb.innerHTML = `<span class="fb-count">${n}</span><span>View bag</span><b>${money(t.sub)}</b>`;
  $("#points-badge").textContent = S.points;
  hydrateThumbs();
}

function bumpBag(){ const b = $(".bag-btn"); b.classList.remove("bump"); void b.offsetWidth; b.classList.add("bump"); }

function renderBagDrawer(){
  const t = totals(), el = $("#bag-body");
  if (!t.rows.length){
    el.innerHTML = `<div class="drawer-head"><h3>Your bag</h3><button class="round" data-action="close" aria-label="Close">${icon("close")}</button></div>
      ${emptyState("bag", "Your bag is empty", "Find something tasty and it'll show up here.", `<a class="btn primary" href="restaurants.html">Browse restaurants</a>`)}`;
    return;
  }
  el.innerHTML = `
    <div class="drawer-head"><div><h3>Your bag</h3><p class="muted-sm">${esc(t.r?.name || "")} · ${S.mode}</p></div><button class="round" data-action="close" aria-label="Close">${icon("close")}</button></div>
    <div class="drawer-lines">${bagLinesHTML(t, false)}</div>
    <div class="drawer-foot">
      ${minBar(t)}
      <div class="sum-row"><span>Subtotal</span><b>${money(t.sub)}</b></div>
      ${t.offer ? `<div class="sum-row good"><span>${esc(t.offerLabel)}</span><b>−${money(t.offer)}</b></div>` : ""}
      <a class="btn primary full big ${t.short ? "disabled" : ""}" href="checkout.html" ${t.short ? 'aria-disabled="true" data-action="need-min"' : ""}>Go to checkout ${icon("arrow")}</a>
      <button class="link danger" data-action="clear-bag">Clear bag</button>
    </div>`;
  hydrateThumbs();
}

let itemState = null;

function openItem(id){
  const d = dish(id); if (!d) return;
  const r = restaurant(d.restaurantId);
  const info = dishInfo(d);
  itemState = {id, sel: d.builder && current.name === "home" ? JSON.parse(JSON.stringify(HB.sel)) : defaultSel(d), qty: 1};
  $("#item-sheet-body").innerHTML = `
    <button class="round sheet-x" data-action="close" aria-label="Close">${icon("close")}</button>
    <div class="item-grid">
      <div class="item-stage" style="--tile:${r ? restaurantColor(r) : "#F6C344"}">
        <div class="gl-slot" data-gl="item"></div>
        ${thumb(info.model, d.image, "stage-fallback")}
        <span class="stage-hint">${icon("spin")}Drag to spin</span>
      </div>
      <div class="item-info">
        <p class="muted-sm">${esc(r?.name || "")}</p>
        <h2>${esc(d.name)}</h2>
        <p>${esc(d.description)}</p>
        <div class="item-meta"><span>${info.kcal} kcal</span>${info.veg ? `<span class="tag veg">${icon("leaf")}Veg</span>` : ""}${info.spicy ? `<span class="tag spicy">${icon("flame")}Spicy</span>` : ""}${d.was ? `<span class="tag hot">Save ${money(d.was - d.price)}</span>` : ""}</div>
        <div id="item-groups"></div>
        <label class="fld"><span>Special instructions</span><textarea id="item-note" rows="2" maxlength="120" placeholder="Anything the kitchen should know?"></textarea></label>
      </div>
    </div>
    <div class="item-foot">
      <div class="stepper big"><button data-action="item-qty" data-d="-1" aria-label="Less">${icon("minus")}</button><span id="item-qty">1</span><button data-action="item-qty" data-d="1" aria-label="More">${icon("plus")}</button></div>
      <button class="btn primary grow big" data-action="item-add" id="item-add"></button>
    </div>`;
  renderItemGroups();
  openOverlay("item-sheet");
  hydrateThumbs();
  F3D.mountItem(d, itemState.sel);
}

function renderItemGroups(){
  const d = dish(itemState.id);
  $("#item-groups").innerHTML = groupsFor(d).filter(g => groupVisible(g, itemState.sel)).map(g => {
    const hint = g.type === "one" ? "Pick 1" : g.max ? `Up to ${g.max}` : "Optional";
    return `<fieldset class="og"><legend>${g.title}<small>${hint}</small></legend>
      ${g.options.map(o => {
        const on = (itemState.sel[g.id] || []).includes(o.id);
        return `<label class="og-opt"><input type="${g.type === "one" ? "radio" : "checkbox"}" name="og-${g.id}" value="${o.id}" data-g="${g.id}" ${on ? "checked" : ""}><span class="mark"></span><span class="og-label">${esc(o.label)}</span>${o.price ? `<small>+${money(o.price)}</small>` : ""}</label>`;
      }).join("")}</fieldset>`;
  }).join("");
  updateItemFoot();
}

function updateItemFoot(){
  const d = dish(itemState.id);
  $("#item-qty").textContent = itemState.qty;
  $("#item-add").innerHTML = `Add ${itemState.qty} · ${money(unitPrice(d, itemState.sel) * itemState.qty)}`;
}

let addrLabel = "Home";

function openAddress(){
  $("#address-sheet-body").innerHTML = `
    <button class="round sheet-x" data-action="close" aria-label="Close">${icon("close")}</button>
    <h2>Where to?</h2>
    <div class="addr-list">
      ${S.addresses.map(x => `<button class="addr-opt ${x.id === S.addrId && S.mode === "Delivery" ? "on" : ""}" data-action="select-address" data-id="${x.id}">${icon(x.label === "Work" ? "store" : "home")}<span><b>${esc(x.label)}</b>${esc(x.building)}, ${esc(x.apt)}, ${esc(x.street)}, ${esc(x.city)}</span>${x.id === S.addrId && S.mode === "Delivery" ? icon("check") : ""}</button>`).join("")}
      <button class="addr-opt ${S.mode === "Pickup" ? "on" : ""}" data-action="mode" data-mode="${S.mode === "Pickup" ? "Delivery" : "Pickup"}">${icon(S.mode === "Pickup" ? "bike" : "store")}<span><b>${S.mode === "Pickup" ? "Switch to delivery" : "I'll pick it up"}</b>${S.mode === "Pickup" ? "You're in pickup mode" : "Collect from the restaurant, no delivery fee"}</span></button>
    </div>
    <form id="address-form" class="addr-form">
      <h3>New address</h3>
      ${segHTML("label", [["Home", "Home"], ["Work", "Work"], ["Other", "Other"]], addrLabel, "addr-label")}
      <div class="grid-2"><label class="fld"><span>Building *</span><input id="na-building" required></label><label class="fld"><span>Floor / apt *</span><input id="na-apt" required></label></div>
      <label class="fld"><span>Street & area *</span><input id="na-street" required></label>
      <label class="fld"><span>City *</span><input id="na-city" required></label>
      <button class="btn primary full" type="submit">Save and deliver here</button>
    </form>`;
  openOverlay("address-sheet");
  syncSegs();
}

function updateAddressLabel(){
  const a = selectedAddress();
  $("#addr-caption").textContent = S.mode === "Pickup" ? "Pickup" : "Deliver to";
  $("#addr-label").textContent = S.mode === "Pickup" ? "From the restaurant" : a ? `${a.label} · ${a.street}` : "Choose an address";
}

function setMode(m){
  if (m === S.mode) return;
  S.mode = m; save();
  updateAddressLabel(); syncSegs();
  toast(m === "Pickup" ? "Pickup: no delivery fee or tip" : "Delivery is back on");
  refresh();
}

function afterRender(){
  syncSegs();
  hydrateThumbs();
  observeReveals();
}

/* Segmented controls: slide the thumb under the selected option */

function syncSegs(){
  $$(".seg").forEach(seg => {
    let on = $("button.on", seg);
    if (seg.classList.contains("mode-seg")){
      $$("button", seg).forEach(b => { const v = b.dataset.mode === S.mode; b.classList.toggle("on", v); b.setAttribute("aria-checked", v); });
      on = $("button.on", seg);
    }
    const th = $(".seg-thumb", seg);
    if (on && th){ th.style.width = on.offsetWidth + "px"; th.style.transform = `translateX(${on.offsetLeft}px)`; }
  });
}

/* Reveal-on-scroll */

let revealIO = null;

function observeReveals(){
  const els = $$(".rv:not(.in)");
  if (REDUCED || !("IntersectionObserver" in window)){ els.forEach(e => e.classList.add("in")); return; }
  if (!revealIO) revealIO = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting){ e.target.classList.add("in"); revealIO.unobserve(e.target); } }), {rootMargin: "0px 0px -6% 0px"});
  els.forEach((e, i) => { e.style.setProperty("--rv-delay", (i % 6) * 45 + "ms"); revealIO.observe(e); });
}

function countUp(el){
  if (!el) return;
  const to = Number(el.dataset.count) || 0;
  if (REDUCED){ el.textContent = to; return; }
  const t0 = performance.now();
  const step = now => { const p = Math.min(1, (now - t0) / 900); el.textContent = Math.round(to * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}

/* Images: 3D renders when available, otherwise photo, otherwise a coloured tile */

function hydrateThumbs(){ F3D.hydrate(); }

document.addEventListener("error", e => {
  const img = e.target;
  if (img.tagName !== "IMG" || !img.classList.contains("thumb")) return;
  img.classList.add("broken");
}, true);

/* Fly the item image into the bag button */

function flyToBag(img){
  const target = $(".bag-btn");
  if (!img || REDUCED || !img.animate || img.src === BLANK){ bumpBag(); return; }
  const a = img.getBoundingClientRect(), b = target.getBoundingClientRect();
  if (!a.width){ bumpBag(); return; }
  const c = img.cloneNode();
  c.className = "fly";
  Object.assign(c.style, {left: a.left + "px", top: a.top + "px", width: a.width + "px", height: a.height + "px"});
  document.body.appendChild(c);
  const dx = b.left + b.width / 2 - (a.left + a.width / 2), dy = b.top + b.height / 2 - (a.top + a.height / 2);
  c.animate([
    {transform: "translate(0,0) scale(1)", opacity: 1},
    {transform: `translate(${dx * 0.5}px, ${dy * 0.5 - 70}px) scale(.55) rotate(-10deg)`, opacity: 1, offset: 0.5},
    {transform: `translate(${dx}px, ${dy}px) scale(.12) rotate(14deg)`, opacity: 0.2}
  ], {duration: 700, easing: "cubic-bezier(.55,0,.25,1)"}).onfinish = () => { c.remove(); bumpBag(); };
}

/* Search popover (header + home) */

function renderSearch(box){
  const input = $("input", box), pop = $(".search-pop", box);
  const q = input.value.trim().toLowerCase();
  if (!q){ pop.classList.add("hidden"); return; }
  const live = liveRestaurants(), ids = new Set(live.map(r => r.id));
  const rs = live.filter(r => (r.name + " " + r.cuisine).toLowerCase().includes(q)).slice(0, 4);
  const ds = S.dishes.filter(d => d.available && ids.has(d.restaurantId) && (d.name + " " + d.description).toLowerCase().includes(q)).slice(0, 6);
  const cs = CUISINES.filter(c => c.name.toLowerCase().includes(q)).slice(0, 3);
  pop.innerHTML = (cs.length ? `<div class="sp-cuis">${cs.map(c => `<a href="restaurants.html?cuisine=${encodeURIComponent(c.name)}" class="chip">${c.name}</a>`).join("")}</div>` : "")
    + (rs.length ? `<h5>Restaurants</h5>${rs.map(r => `<a class="sp-item" href="restaurant.html?id=${r.id}"><span class="mini-tile" style="--tile:${restaurantColor(r)}">${thumb(restaurantModel(r), r.image)}</span><span><b>${esc(r.name)}</b><small>${esc(r.cuisine)} · ${meta(r).etaLabel}</small></span></a>`).join("")}` : "")
    + (ds.length ? `<h5>Dishes</h5>${ds.map(d => `<a class="sp-item" href="restaurant.html?id=${d.restaurantId}&item=${d.id}"><span class="mini-tile" style="--tile:${restaurantColor(restaurant(d.restaurantId))}">${thumb(dishInfo(d).model, d.image)}</span><span><b>${esc(d.name)}</b><small>${esc(restaurant(d.restaurantId)?.name)} · ${money(d.price)}</small></span></a>`).join("")}` : "")
    + (!rs.length && !ds.length && !cs.length ? `<p class="sp-none">No results for “${esc(input.value)}”</p>` : `<a class="sp-all" href="restaurants.html?q=${encodeURIComponent(input.value.trim())}">See all results ${icon("arrow")}</a>`);
  pop.classList.remove("hidden");
  hydrateThumbs();
}

function ripple(e){
  const b = e.target.closest(".btn, .chip, .add-btn, .stepper button, .fchip, .seg button");
  if (!b || REDUCED) return;
  const r = b.getBoundingClientRect(), s = document.createElement("span");
  const size = Math.max(r.width, r.height) * 1.6;
  s.className = "ripple";
  Object.assign(s.style, {width: size + "px", height: size + "px", left: (e.clientX - r.left - size / 2) + "px", top: (e.clientY - r.top - size / 2) + "px"});
  b.appendChild(s);
  setTimeout(() => s.remove(), 600);
}

function applyCode(code){
  code = String(code || "").trim().toUpperCase();
  if (!PROMO_CODES[code]){ toast("That code isn't valid."); $("#promo-input")?.classList.add("bad"); return; }
  S.promo = code; save();
  toast(`${code} applied: ${PROMO_CODES[code].label}`);
  if (current.name === "checkout") renderCoSide();
  if (current.name === "deals") refresh();
}

async function reorder(id){
  const o = S.orders.find(x => String(x.id) === String(id)); if (!o) return;
  const items = o.items.map(i => ({i, d: dish(i.id)})).filter(x => x.d && x.d.available);
  if (!items.length){ toast("Those items aren't available any more."); return; }
  const rid = items[0].d.restaurantId;
  if (S.bag.lines.length && S.bag.rid !== rid){
    if (!(await confirmBox({title: "Replace your bag?", text: "Your bag has items from another restaurant.", ok: "Replace"}))) return;
    S.bag.lines = [];
  }
  S.bag.rid = rid;
  items.forEach(({i, d}) => {
    const sel = i.sel || defaultSel(d), key = lineKey(d.id, sel, i.note || "");
    const ex = S.bag.lines.find(l => l.key === key);
    if (ex) ex.qty += i.qty; else S.bag.lines.push({key, dishId: d.id, qty: i.qty, sel, note: i.note || ""});
  });
  save(); updateBagUI(); bumpBag();
  renderBagDrawer(); openOverlay("bag-drawer");
}
