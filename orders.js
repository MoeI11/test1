/* ==========================================================
 * js/pages/orders.js
 * Active and past orders
 * ========================================================== */

let ordersTab = "active";

function renderOrders(){
  syncStatuses();
  const isActive = o => !["Completed", "Cancelled"].includes(o.status);
  const list = S.orders.filter(o => ordersTab === "active" ? isActive(o) : !isActive(o));
  $("#page-orders").innerHTML = `
    <div class="page-head"><h1>Orders</h1></div>
    ${segHTML("tab", [["active", `Active <b>${S.orders.filter(isActive).length}</b>`], ["past", "Past"]], ordersTab, "orders-tab")}
    <div class="order-list">
      ${list.map(o => {
        const r = restaurant(o.rid);
        const cls = o.status === "Completed" ? "ok" : o.status === "Cancelled" ? "bad" : "live";
        return `<article class="order rv">
          <div class="order-art" style="--tile:${r ? restaurantColor(r) : "#F6C344"}">${r ? thumb(restaurantModel(r), r.image) : ""}</div>
          <div class="order-main">
            <div class="order-top"><h3>${esc(r?.name || o.rname)}</h3><span class="status ${cls}">${esc(o.status)}</span></div>
            <p>${o.items.map(i => `${i.qty}× ${esc(i.name)}`).join(", ")}</p>
            <p class="muted-sm">${esc(o.date)} · ${esc(o.method)} · <b>${money(o.total)}</b></p>
          </div>
          <div class="order-actions">
            ${isActive(o) ? `<a class="btn small primary" href="track.html?id=${o.id}">Track ${icon("arrow")}</a>`
              : `<a class="btn small ghost" href="track.html?id=${o.id}&receipt=1">Receipt</a><button class="btn small primary" data-action="reorder" data-id="${o.id}">${icon("redo")}Reorder</button>`}
            ${o.status === "Completed" ? `<div class="stars sm">${[1, 2, 3, 4, 5].map(n => `<button class="${n <= (o.rating || 0) ? "on" : ""}" data-action="rate" data-id="${o.id}" data-n="${n}" aria-label="${n} stars">${icon("star")}</button>`).join("")}</div>` : ""}
          </div>
        </article>`;
      }).join("") || emptyState(ordersTab === "active" ? "bike" : "receipt", ordersTab === "active" ? "No active orders" : "No past orders yet", "", `<a class="btn primary" href="restaurants.html">Find something to eat</a>`)}
    </div>`;
}
