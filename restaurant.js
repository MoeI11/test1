/* ==========================================================
 * js/pages/restaurant.js
 * One restaurant's menu  (restaurant.html?id=r1)
 * ========================================================== */

let menuVegOnly = false;

function renderRestaurant(rt){
  const r = restaurant(rt.id);
  const el = $("#page-restaurant");
  if (!r){ el.innerHTML = emptyState("store", "Restaurant not found", "", `<a class="btn primary" href="restaurants.html">Browse restaurants</a>`); return; }
  const m = meta(r), fav = S.favs.includes(r.id);
  el.innerHTML = `
    <div class="r-hero" style="--tile:${restaurantColor(r)}">
      <a class="back" href="restaurants.html">${icon("left")}All restaurants</a>
      <div class="r-hero-grid">
        <div class="r-hero-text">
          <h1>${esc(r.name)}</h1>
          <p>${esc(r.cuisine)} · ${esc(r.description)}</p>
          <div class="facts">
            <span>${icon("star")}<b>${m.rating.toFixed(1)}</b> (${m.count})</span>
            <span>${icon("clock")}${S.mode === "Pickup" ? "Ready in " + m.eta + " min" : m.etaLabel}</span>
            <span>${feeText(r)}</span>
            <span>${icon("bag")}Min ${money(m.min)}</span>
            <span>${icon("pin")}${m.km.toFixed(1)} km</span>
          </div>
          ${m.offer ? `<p class="offer-line">${icon("percent")}${esc(m.offer.label)}${m.offer.type === "pct" ? " your order, applied at checkout" : " on every order"}</p>` : ""}
        </div>
        <div class="r-hero-art">${thumb(restaurantModel(r), r.image, "big")}</div>
        <button class="fav big ${fav ? "on" : ""}" data-action="fav" data-id="${esc(r.id)}" aria-pressed="${fav}" aria-label="Save restaurant">${icon("heart")}</button>
      </div>
    </div>
    <div class="menu-bar" id="menu-bar">
      <div class="menu-tabs" id="menu-tabs"></div>
      <div class="menu-tools">
        <div class="search field small">${icon("search")}<input id="menu-q" type="search" placeholder="Search menu" aria-label="Search menu"></div>
        <label class="switch"><input type="checkbox" id="veg-only" ${menuVegOnly ? "checked" : ""}><span class="track"><i></i></span>Veg only</label>
      </div>
    </div>
    <div class="menu-layout">
      <div id="menu-sections"></div>
      <aside class="mini-bag" id="mini-bag"></aside>
    </div>`;
  renderMenuSections(r);
  renderMiniBag();
  const item = rt.params.get("item");
  if (item && dish(item)) setTimeout(() => openItem(item), 250);
}

let spy = null;

function renderMenuSections(r){
  r = r || restaurant(current.id);
  if (!r) return;
  const q = ($("#menu-q")?.value || "").trim().toLowerCase();
  let items = menuOf(r.id).filter(d => (!q || (d.name + " " + d.description).toLowerCase().includes(q)) && (!menuVegOnly || dishInfo(d).veg));
  const counts = {};
  S.orders.forEach(o => o.items.forEach(i => { counts[i.id] = (counts[i.id] || 0) + i.qty; }));
  const sections = [];
  const deals = items.filter(d => d.category === "Deals");
  if (deals.length) sections.push({id: "sec-deals", title: "Deals", items: deals});
  const mains = items.filter(d => d.category !== "Deals");
  if (!q && mains.length >= 5){
    const pop = [...mains].filter(d => !d.builder).sort((a, b) => (counts[b.id] || 0) - (counts[a.id] || 0) || hash(a.id) % 7 - hash(b.id) % 7).slice(0, 3);
    sections.push({id: "sec-popular", title: "Popular", items: pop, popular: true});
  }
  ["Main Dishes", "Appetizers", "Desserts", "Drinks"].forEach(c => {
    const list = mains.filter(d => d.category === c);
    if (list.length) sections.push({id: "sec-" + c.split(" ")[0].toLowerCase(), title: c === "Main Dishes" ? "Mains" : c === "Appetizers" ? "Sides" : c, items: list});
  });
  $("#menu-tabs").innerHTML = sections.map((s, i) => `<button class="${i ? "" : "on"}" data-action="scroll-sec" data-sec="${s.id}">${s.title}</button>`).join("") + `<span class="tab-ink"></span>`;
  $("#menu-sections").innerHTML = sections.map(s => `
    <section class="menu-sec" id="${s.id}">
      <h2>${s.title}</h2>
      <div class="d-grid">${s.items.map(d => d.category === "Deals" ? dealCard(d) : dishCard(d, {popular: s.popular})).join("")}</div>
    </section>`).join("") || emptyState("search", "No dishes match", menuVegOnly ? "Turn off “Veg only” to see everything." : "Try a different search.");
  moveInk();
  spy?.disconnect();
  if ("IntersectionObserver" in window){
    spy = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting){ $$("#menu-tabs button").forEach(b => b.classList.toggle("on", b.dataset.sec === e.target.id)); moveInk(); }
    }), {rootMargin: "-140px 0px -65% 0px"});
    $$(".menu-sec").forEach(s => spy.observe(s));
  }
  afterRender();
}

function moveInk(){
  const tabs = $("#menu-tabs"); if (!tabs) return;
  const on = $("button.on", tabs) || $("button", tabs), ink = $(".tab-ink", tabs);
  if (!on || !ink) return;
  ink.style.width = on.offsetWidth + "px";
  ink.style.transform = `translateX(${on.offsetLeft}px)`;
  if (on.offsetLeft < tabs.scrollLeft || on.offsetLeft + on.offsetWidth > tabs.scrollLeft + tabs.clientWidth) tabs.scrollTo({left: on.offsetLeft - 20, behavior: "smooth"});
}

function menuOffset(){ return ($("#topbar")?.offsetHeight || 70) + ($("#menu-bar")?.offsetHeight || 56) + 8; }
