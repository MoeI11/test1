/* ==========================================================
 * js/pages/admin.js
 * Manage restaurants, menus and order status
 * ========================================================== */

let adminTab = "orders";

function renderAdmin(){
  syncStatuses();
  const active = S.orders.filter(o => !["Completed", "Cancelled"].includes(o.status)).length;
  const sales = S.orders.filter(o => o.status !== "Cancelled").reduce((s, o) => s + o.total, 0);
  $("#page-admin").innerHTML = `
    <div class="page-head row"><div><h1>Admin</h1><p>Manage restaurants, menus and incoming orders.</p></div><a class="btn ghost" href="index.html">View store</a></div>
    <div class="stats">
      <div class="stat"><span>Orders</span><b>${S.orders.length}</b></div>
      <div class="stat"><span>Active now</span><b>${active}</b></div>
      <div class="stat"><span>Sales</span><b>${money(sales)}</b></div>
      <div class="stat"><span>Restaurants · dishes</span><b>${S.restaurants.length} · ${S.dishes.length}</b></div>
    </div>
    ${segHTML("tab", [["orders", "Orders"], ["restaurants", "Restaurants"], ["menu", "Menu items"]], adminTab, "admin-tab")}
    <div class="admin-panel">${adminTab === "orders" ? adminOrders() : adminTab === "restaurants" ? adminRestaurants() : adminMenu()}</div>`;
}

function adminOrders(){
  if (!S.orders.length) return `<p class="muted-sm">No orders yet. Place one from the store to see it here.</p>`;
  return S.orders.map(o => `
    <div class="a-row">
      <div class="a-main"><b>#${String(o.id).slice(-6)} · ${esc(o.name)} · ${esc(restaurant(o.rid)?.name || o.rname)}</b>
        <small>${esc(o.method)} · ${esc(o.schedule)} · ${esc(o.payment)} · ${esc(o.date)} · ${esc(o.phone)}</small>
        <small>${o.method === "Pickup" ? "Pickup" : esc(`${o.buildingNumber}, ${o.aptNumber}, ${o.address}, ${o.city}`)}${o.notes ? " · Note: " + esc(o.notes) : ""}${o.contactless ? " · Contactless" : ""}${o.cutlery ? " · Cutlery" : ""}</small>
        <small>${o.items.map(i => `${i.qty}× ${esc(i.name)}${i.options ? ` (${esc(i.options)})` : ""}`).join(" · ")}</small>
        ${o.issue ? `<small class="bad">Customer reported: ${esc(o.issue)}</small>` : ""}
      </div>
      <b>${money(o.total)}</b>
      <select data-order-status="${o.id}" aria-label="Status">${[...FLOW, "Cancelled"].map(s => `<option ${o.status === s ? "selected" : ""}>${s}</option>`).join("")}</select>
    </div>`).join("");
}

function adminRestaurants(){
  return `
    <form class="a-form" id="restaurant-form">
      <input type="hidden" id="ar-id">
      <input id="ar-name" placeholder="Restaurant name" required>
      <input id="ar-cuisine" placeholder="Cuisine (e.g. Burgers · American)" required>
      <input id="ar-desc" placeholder="Short description" required>
      <input id="ar-image" placeholder="Photo URL (optional, used if 3D is unavailable)">
      <input id="ar-eta" type="number" min="5" placeholder="Delivery minutes (blank = auto)">
      <input id="ar-fee" type="number" min="0" step="0.01" placeholder="Delivery fee $ (blank = auto)">
      <input id="ar-min" type="number" min="0" step="0.5" placeholder="Minimum order $ (blank = auto)">
      <select id="ar-offer"><option value="auto">Offer: automatic</option><option value="none">Offer: none</option><option value="freedel">Offer: free delivery</option><option value="pct10">Offer: 10% off</option><option value="pct20">Offer: 20% off</option></select>
      <label class="color-fld"><span>Tile colour</span><input id="ar-color" type="color" value="#F6C344"></label>
      <button class="btn primary" type="submit">Save restaurant</button>
    </form>
    ${S.restaurants.map(r => { const m = meta(r); return `
      <div class="a-row"><span class="mini-tile" style="--tile:${restaurantColor(r)}">${thumb(restaurantModel(r), r.image)}</span>
        <div class="a-main"><b>${esc(r.name)}</b><small>${esc(r.cuisine)} · ${m.etaLabel} · fee ${money(m.fee)} · min ${money(m.min)} · ${m.offer ? esc(m.offer.label) : "no offer"}${r.active ? "" : " · paused"}</small></div>
        <button class="btn small ghost" data-action="a-edit-r" data-id="${r.id}">${icon("edit")}Edit</button>
        <button class="btn small ghost" data-action="a-toggle-r" data-id="${r.id}">${r.active ? "Pause" : "Activate"}</button>
        <button class="btn small ghost danger" data-action="a-del-r" data-id="${r.id}">${icon("trash")}</button></div>`; }).join("")}`;
}

function adminMenu(){
  return `
    <form class="a-form" id="dish-form">
      <input type="hidden" id="ad-id">
      <select id="ad-rest" required>${S.restaurants.map(r => `<option value="${r.id}">${esc(r.name)}</option>`).join("")}</select>
      <input id="ad-name" placeholder="Dish name (the 3D model is picked from the name)" required>
      <select id="ad-cat">${CATEGORIES.map(c => `<option ${c === "Main Dishes" ? "selected" : ""}>${c}</option>`).join("")}</select>
      <input id="ad-price" type="number" min="0.01" step="0.01" placeholder="Price $" required>
      <input id="ad-was" type="number" min="0" step="0.01" placeholder="Was price $ (deals, optional)">
      <input id="ad-kcal" type="number" min="0" step="10" placeholder="Calories (optional)">
      <input id="ad-desc" placeholder="Description" required>
      <input id="ad-image" placeholder="Photo URL (optional)">
      <button class="btn primary" type="submit">Save menu item</button>
    </form>
    ${S.dishes.map(d => `
      <div class="a-row"><span class="mini-tile" style="--tile:${restaurant(d.restaurantId) ? restaurantColor(restaurant(d.restaurantId)) : "#ddd"}">${thumb(dishInfo(d).model, d.image)}</span>
        <div class="a-main"><b>${esc(d.name)}</b><small>${esc(restaurant(d.restaurantId)?.name || "No restaurant")} · ${esc(d.category)} · ${money(d.price)} · ${d.available ? "On menu" : "Hidden"}</small></div>
        <button class="btn small ghost" data-action="a-edit-d" data-id="${d.id}">${icon("edit")}Edit</button>
        <button class="btn small ghost" data-action="a-toggle-d" data-id="${d.id}">${d.available ? "Hide" : "Show"}</button>
        ${d.builder ? "" : `<button class="btn small ghost danger" data-action="a-del-d" data-id="${d.id}">${icon("trash")}</button>`}</div>`).join("")}`;
}

function adminEditRestaurant(id){
  const r = restaurant(id); if (!r) return;
  $("#ar-id").value = r.id; $("#ar-name").value = r.name; $("#ar-cuisine").value = r.cuisine; $("#ar-desc").value = r.description;
  $("#ar-image").value = r.image || ""; $("#ar-eta").value = r.eta ?? ""; $("#ar-fee").value = r.fee ?? ""; $("#ar-min").value = r.min ?? "";
  $("#ar-offer").value = r.offer || "auto"; $("#ar-color").value = restaurantColor(r);
  $("#restaurant-form").scrollIntoView({behavior: "smooth", block: "center"});
}

function adminSaveRestaurant(){
  const id = $("#ar-id").value || uid("r");
  const old = restaurant(id);
  const r = {
    ...(old || {active: true}), id,
    name: $("#ar-name").value.trim(), cuisine: $("#ar-cuisine").value.trim(), description: $("#ar-desc").value.trim(),
    image: $("#ar-image").value.trim(), color: $("#ar-color").value,
    eta: num($("#ar-eta").value) ?? undefined, fee: num($("#ar-fee").value) ?? undefined, min: num($("#ar-min").value) ?? undefined,
    offer: $("#ar-offer").value === "auto" ? undefined : $("#ar-offer").value
  };
  if (old) S.restaurants = S.restaurants.map(x => x.id === id ? r : x); else S.restaurants.push(r);
  save(); toast("Restaurant saved"); refresh();
}

function adminEditDish(id){
  const d = dish(id); if (!d) return;
  $("#ad-id").value = d.id; $("#ad-rest").value = d.restaurantId; $("#ad-name").value = d.name; $("#ad-cat").value = d.category;
  $("#ad-price").value = d.price; $("#ad-was").value = d.was ?? ""; $("#ad-kcal").value = d.kcal ?? ""; $("#ad-desc").value = d.description; $("#ad-image").value = d.image || "";
  $("#dish-form").scrollIntoView({behavior: "smooth", block: "center"});
}

function adminSaveDish(){
  const id = $("#ad-id").value || uid("d");
  const old = dish(id);
  const d = {
    ...(old || {available: true}), id,
    restaurantId: $("#ad-rest").value, name: $("#ad-name").value.trim(), category: $("#ad-cat").value,
    price: Number($("#ad-price").value), was: num($("#ad-was").value) ?? undefined, kcal: num($("#ad-kcal").value) ?? undefined,
    description: $("#ad-desc").value.trim(), image: $("#ad-image").value.trim()
  };
  if (old) S.dishes = S.dishes.map(x => x.id === id ? d : x); else S.dishes.push(d);
  save(); toast("Menu item saved"); refresh();
}

/* Header: shrink on scroll; home builder reacts to scroll */
