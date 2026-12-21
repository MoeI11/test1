/* ==========================================================
 * js/pages/track.js
 * Live order tracking with 3D map  (track.html?id=1042)
 * ========================================================== */

let trackTimer = null;

function renderTrack(rt){
  syncStatuses();
  const o = S.orders.find(x => String(x.id) === String(rt.id)) || S.orders[0];
  const el = $("#page-track");
  if (!o){ el.innerHTML = emptyState("receipt", "No orders yet", "", `<a class="btn primary" href="restaurants.html">Order something</a>`); return; }
  const r = restaurant(o.rid);
  const pickup = o.method === "Pickup";
  const steps = pickup ? ["Order placed", "Preparing", "Ready for pickup", "Picked up"] : ["Order placed", "Preparing", "On the way", "Delivered"];
  const rider = RIDERS[hash(o.id) % RIDERS.length];
  el.innerHTML = `
    <div class="track-layout">
      <div class="track-map ${pickup ? "is-pickup" : ""}" style="--tile:${r ? restaurantColor(r) : "#F6C344"}">
        <div class="gl-slot" data-gl="map"></div>
        <div class="map-fallback"><div class="mf-road"><i id="mf-dot"></i></div></div>
        <div class="eta-card"><small id="tr-label"></small><strong id="tr-eta"></strong></div>
      </div>
      <div class="track-side">
        <p class="muted-sm">Order #${String(o.id).slice(-6)} · ${esc(o.date)}</p>
        <h1>${esc(r?.name || o.rname)}</h1>
        <ol class="t-steps" id="tr-steps">${steps.map((s, i) => `<li data-i="${i}"><span class="dot">${icon("check")}</span>${s}</li>`).join("")}</ol>
        ${pickup ? "" : `<div class="rider">
          <span class="avatar">${rider[0]}</span>
          <div><b>${rider}</b><small>Your rider · scooter ${1000 + hash(o.id) % 8999}</small></div>
          <button class="round" data-action="demo" data-msg="Calling isn't connected in this demo." aria-label="Call rider">${icon("phone")}</button>
          <button class="round" data-action="demo" data-msg="Chat isn't connected in this demo." aria-label="Message rider">${icon("chat")}</button>
        </div>`}
        <details class="receipt" ${rt.params.get("receipt") ? "open" : ""}>
          <summary>Order details ${icon("down")}</summary>
          <ul>${o.items.map(i => `<li><span>${i.qty}× ${esc(i.name)}${i.options ? `<small>${esc(i.options)}</small>` : ""}</span><b>${money(i.price * i.qty)}</b></li>`).join("")}</ul>
          <div class="sum">
            <div class="sum-row"><span>Subtotal</span><b>${money(o.subtotal)}</b></div>
            ${o.discount ? `<div class="sum-row good"><span>Discounts</span><b>−${money(o.discount)}</b></div>` : ""}
            <div class="sum-row"><span>Delivery</span><b>${money(o.deliveryFee)}</b></div>
            <div class="sum-row"><span>Service fee</span><b>${money(o.serviceFee)}</b></div>
            ${o.tip ? `<div class="sum-row"><span>Tip</span><b>${money(o.tip)}</b></div>` : ""}
            <div class="sum-row"><span>Tax</span><b>${money(o.tax)}</b></div>
            <div class="sum-row total"><span>Total</span><b>${money(o.total)}</b></div>
          </div>
          <p class="muted-sm">${esc(o.payment)} · ${pickup ? "Pickup" : esc(`${o.buildingNumber}, ${o.aptNumber}, ${o.address}, ${o.city}`)}${o.schedule !== "ASAP" ? " · " + esc(o.schedule) : ""}</p>
        </details>
        <div class="track-actions" id="tr-actions"></div>
      </div>
    </div>`;
  updateTrack(o.id);
  F3D.mountMap(pickup);
  clearInterval(trackTimer);
  trackTimer = setInterval(() => {
    if (current.name !== "track") return clearInterval(trackTimer);
    checkServerStatus(o);
    updateTrack(o.id);
  }, 1000);
}

function updateTrack(id){
  syncStatuses();
  const o = S.orders.find(x => x.id === id); if (!o) return;
  const idx = FLOW.indexOf(o.status), p = routeProgress(o), pickup = o.method === "Pickup";
  const done = o.status === "Completed", cancelled = o.status === "Cancelled";
  let label, eta;
  if (cancelled){ label = "Status"; eta = "Cancelled"; }
  else if (done){ label = pickup ? "Picked up" : "Delivered"; eta = "Enjoy!"; }
  else {
    const frac = idx < 2 ? idx * 0.2 : 0.4 + 0.6 * p;
    label = pickup ? "Ready in" : "Arriving in";
    eta = `${Math.max(1, Math.round(o.eta * (1 - frac)))} min`;
  }
  $("#tr-label").textContent = label; $("#tr-eta").textContent = eta;
  $$("#tr-steps li").forEach(li => {
    const i = Number(li.dataset.i);
    li.classList.toggle("done", !cancelled && (i < idx || done));
    li.classList.toggle("now", !cancelled && i === idx && !done);
  });
  const dot = $("#mf-dot"); if (dot) dot.style.left = (pickup ? (done ? 100 : idx / 3 * 100) : p * 100) + "%";
  F3D.setMapProgress(pickup ? 0 : p, o.status);
  const acts = $("#tr-actions");
  const key = o.status + (o.rating || 0) + (o.issue ? 1 : 0);
  if (acts && acts.dataset.key !== key){
    acts.dataset.key = key;
    acts.innerHTML = (done ? `<div class="rate"><span>Rate this order</span><div class="stars">${[1, 2, 3, 4, 5].map(n => `<button class="${n <= (o.rating || 0) ? "on" : ""}" data-action="rate" data-id="${o.id}" data-n="${n}" aria-label="${n} stars">${icon("star")}</button>`).join("")}</div></div>` : "")
      + (o.issue ? `<p class="note">${icon("check")}Reported: ${esc(o.issue)}. The restaurant has been notified (demo).</p>`
        : `<details class="report"><summary>${icon("alert")}Something wrong?</summary><div class="chips">${["Missing item", "Wrong item", "Order is late", "Food was cold"].map(x => `<button class="chip" data-action="report" data-id="${o.id}" data-issue="${x}">${x}</button>`).join("")}</div></details>`)
      + `<div class="row"><button class="btn ghost" data-action="reorder" data-id="${o.id}">${icon("redo")}Reorder</button><a class="btn ghost" href="orders.html">All orders</a></div>`;
  }
  // Rider has arrived: "2,000 years later…" (once per order)
  if (done && o.arrivalCard){ o.arrivalCard = false; save(); showArrivalCard(); }
  if (done || cancelled) clearInterval(trackTimer);
}
