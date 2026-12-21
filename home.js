/* ==========================================================
 * js/pages/home.js
 * Home: hero, burger builder, categories, rails
 * ========================================================== */

let HB = {sel: defaultSel(BUILDER_DISH), qty: 1};   // home burger builder state

function renderHome(){
  const el = $("#page-home");
  const a = selectedAddress();
  const live = liveRestaurants();
  const dealOfDay = S.dishes.find(d => d.id === "deal1" && d.available) || S.dishes.find(d => d.category === "Deals" && d.available);
  const first = (S.profile.name || "").split(" ")[0];

  const again = [];
  const seen = new Set();
  for (const o of S.orders){
    const r = restaurant(o.rid);
    if (r && r.active && !seen.has(r.id)){ seen.add(r.id); again.push(o); }
    if (again.length >= 6) break;
  }

  el.innerHTML = `
  <section class="hero">
    <div class="hero-copy">
      <h1>${first ? `Hungry, ${esc(first)}?` : "What are you craving?"}</h1>
      <p class="hero-sub">${S.mode === "Pickup" ? `${icon("store")} Pickup mode · skip the delivery fee` : a ? `${icon("pin")} Delivering to ${esc(a.street)}, ${esc(a.city)}` : `${icon("pin")} <button class="linkish" data-action="open-address">Add your address</button> to see delivery times`}</p>
      <div class="search big" data-search>
        ${icon("search")}
        <input type="search" placeholder="Burgers, pizza, iced latte…" autocomplete="off" aria-label="Search food">
        <div class="search-pop hidden"></div>
      </div>
      <div class="quick">
        <a href="restaurants.html?f=fast">${icon("bolt")}Under 30 min</a>
        <a href="restaurants.html?f=freeDel">${icon("bike")}Free delivery</a>
        <a href="restaurants.html?f=offers">${icon("percent")}Offers</a>
        <a href="restaurants.html?sort=rating">${icon("star")}Top rated</a>
      </div>
    </div>
    ${dealOfDay ? `
    <div class="hero-deal" data-action="open-item" data-id="${esc(dealOfDay.id)}" style="--tile:${restaurantColor(restaurant(dealOfDay.restaurantId))}">
      <div class="hero-deal-art">${thumb(dishInfo(dealOfDay).model, "", "big")}</div>
      <div class="hero-deal-info">
        <span class="pill-gold">Deal of the day</span>
        <h3>${esc(dealOfDay.name)}</h3>
        <p>${esc(restaurant(dealOfDay.restaurantId)?.name || "")}</p>
        <div class="d-price"><strong>${money(dealOfDay.price)}</strong>${dealOfDay.was ? `<s>${money(dealOfDay.was)}</s>` : ""}</div>
      </div>
    </div>` : ""}
  </section>

  <nav class="cats" aria-label="Cuisines">
    ${CUISINES.map((c, i) => `<a class="cat rv" style="--d:${i}" href="restaurants.html?cuisine=${encodeURIComponent(c.name)}"><span class="cat-tile">${thumb(c.model)}</span><span>${c.name}</span></a>`).join("")}
  </nav>

  <div class="offers">
    <article class="offer o-green rv">
      <div><h3>20% off your order</h3><p>Up to $8 on orders over $15.</p><button class="btn light" data-action="apply-code" data-code="AKELNY20">Use AKELNY20</button></div>
      ${thumb("combo:burger", "", "offer-art")}
    </article>
    <article class="offer o-gold rv">
      <div><h3>Delivery's on us</h3><p>Free delivery on any order.</p><button class="btn dark" data-action="apply-code" data-code="FREEDEL">Use FREEDEL</button></div>
      ${thumb("fries:plain", "", "offer-art")}
    </article>
    <article class="offer o-red rv">
      <div><h3>${S.points} points to spend</h3><p>Swap them for free fries, drinks or a burger.</p><a class="btn light" href="rewards.html">See rewards</a></div>
      ${thumb("donut:pink", "", "offer-art")}
    </article>
  </div>

  <section class="builder rv" id="builder">
    <div class="builder-stage" style="--tile:#B9F0FF">
      <div class="gl-slot" data-gl="builder"></div>
      ${thumb("burger:build", "", "stage-fallback")}
      <span class="stage-hint">${icon("spin")}Drag to spin · hover to float the layers</span>
    </div>
    <div class="builder-panel">
      <p class="muted-sm">${icon("store")}${esc(restaurant("r1")?.name || "The Reef Shack")}</p>
      <h2>Stack your own Reef Stack</h2>
      <div id="builder-groups"></div>
      <div class="builder-foot">
        <div class="builder-price"><strong id="build-price"></strong><small id="build-kcal"></small></div>
        <div class="stepper light" role="group" aria-label="Quantity">
          <button data-action="build-qty" data-d="-1" aria-label="Less">${icon("minus")}</button><span id="build-qty">1</span><button data-action="build-qty" data-d="1" aria-label="More">${icon("plus")}</button>
        </div>
        <button class="btn primary grow" data-action="build-add">${icon("bag")}Add to bag</button>
      </div>
    </div>
  </section>

  ${rail("rail-again", "Order again", "One tap to get your usual.", again.map(o => {
    const r = restaurant(o.rid);
    return `<article class="again-card rv" style="--tile:${restaurantColor(r)}">
      <div class="again-art">${thumb(restaurantModel(r), r.image)}</div>
      <div><h4>${esc(r.name)}</h4><p>${o.items.map(i => `${i.qty}× ${esc(i.name)}`).join(", ")}</p>
      <button class="btn small primary" data-action="reorder" data-id="${o.id}">${icon("redo")}Reorder · ${money(o.total)}</button></div>
    </article>`;
  }), "orders.html")}
  ${rail("rail-deals", "Deals near you", "Combos and bundles, already discounted.", S.dishes.filter(d => d.category === "Deals" && d.available && restaurant(d.restaurantId)?.active).map(dealCard), "deals.html")}
  ${rail("rail-fast", "Fastest near you", "", [...live].sort((x, y) => meta(x).eta - meta(y).eta).slice(0, 8).map(restaurantCard), "restaurants.html?sort=eta")}
  ${rail("rail-top", "Top rated", "", [...live].sort((x, y) => meta(y).rating - meta(x).rating).slice(0, 8).map(restaurantCard), "restaurants.html?sort=rating")}
  ${rail("rail-free", "Free delivery", "", live.filter(r => feeFor(r) === 0).map(restaurantCard), "restaurants.html?f=freeDel")}
  `;
  renderBuilderControls();
  F3D.mountBuilder();
}

function renderBuilderControls(){
  const box = $("#builder-groups"); if (!box) return;
  box.innerHTML = BUILDER_GROUPS.map(g => `
    <div class="b-group">
      <h4>${g.title}${g.type === "many" ? " <small>pick any</small>" : ""}</h4>
      <div class="chips">${g.options.map(o => {
        const on = (HB.sel[g.id] || []).includes(o.id);
        return `<button class="chip ${on ? "on" : ""}" aria-pressed="${on}" data-action="build-opt" data-g="${g.id}" data-o="${o.id}">${g.type === "many" ? (on ? icon("check") : icon("plus")) : ""}${esc(o.label)}${o.price ? ` <small>+${money(o.price)}</small>` : ""}</button>`;
      }).join("")}</div>
    </div>`).join("");
  $("#build-price").textContent = money(unitPrice(BUILDER_DISH, HB.sel) * HB.qty);
  const p = Number(HB.sel.patties[0]), c = Number(HB.sel.cheese[0]);
  $("#build-kcal").textContent = `about ${520 + (p - 1) * 240 + c * 110 + HB.sel.toppings.length * 15 + (HB.sel.toppings.includes("bacon") ? 90 : 0)} kcal`;
  $("#build-qty").textContent = HB.qty;
}
