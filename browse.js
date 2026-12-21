/* ==========================================================
 * js/pages/browse.js
 * Browse all restaurants with search, filters and sort
 * ========================================================== */

let BROWSE = {q: "", cuisine: "All", sort: "recommended", offers: false, freeDel: false, fast: false, top: false, favs: false};

function renderBrowse(rt){
  const p = rt.params;
  BROWSE = {q: p.get("q") || "", cuisine: p.get("cuisine") || "All", sort: p.get("sort") || "recommended", offers: false, freeDel: false, fast: false, top: false, favs: false};
  (p.get("f") || "").split(",").filter(Boolean).forEach(k => { if (k in BROWSE) BROWSE[k] = true; });

  $("#page-browse").innerHTML = `
    <div class="page-head">
      <h1>Restaurants</h1>
      <p id="browse-count"></p>
    </div>
    <nav class="cats small" aria-label="Cuisines">
      <button class="cat ${BROWSE.cuisine === "All" ? "on" : ""}" data-action="browse-cuisine" data-c="All"><span class="cat-tile all">${icon("grid")}</span><span>All</span></button>
      ${CUISINES.map(c => `<button class="cat ${BROWSE.cuisine === c.name ? "on" : ""}" data-action="browse-cuisine" data-c="${c.name}"><span class="cat-tile">${thumb(c.model)}</span><span>${c.name}</span></button>`).join("")}
    </nav>
    <div class="toolbar">
      <div class="search field">${icon("search")}<input id="browse-q" type="search" placeholder="Search restaurants or dishes" value="${esc(BROWSE.q)}" aria-label="Search restaurants"></div>
      <label class="select">${icon("sliders")}<select id="browse-sort" aria-label="Sort">
        ${[["recommended", "Recommended"], ["rating", "Top rated"], ["eta", "Fastest"], ["fee", "Lowest delivery fee"], ["min", "Lowest minimum"], ["km", "Nearest"]].map(([v, l]) => `<option value="${v}" ${BROWSE.sort === v ? "selected" : ""}>${l}</option>`).join("")}
      </select></label>
    </div>
    <div class="filter-chips">
      ${[["offers", "percent", "Offers"], ["freeDel", "bike", "Free delivery"], ["fast", "bolt", "Under 30 min"], ["top", "star", "Rated 4.5+"], ["favs", "heart", "Saved"]].map(([k, ic, l]) =>
        `<button class="fchip ${BROWSE[k] ? "on" : ""}" aria-pressed="${BROWSE[k]}" data-action="browse-filter" data-k="${k}">${icon(ic)}${l}</button>`).join("")}
    </div>
    <div class="r-grid" id="browse-grid"></div>`;
  renderBrowseGrid();
}

function renderBrowseGrid(){
  const q = BROWSE.q.trim().toLowerCase();
  const list = liveRestaurants().filter(r => {
    const m = meta(r);
    if (BROWSE.cuisine !== "All"){
      const c = CUISINES.find(x => x.name === BROWSE.cuisine);
      if (c && !c.match.test((r.cuisine + " " + r.name + " " + r.description).toLowerCase())) return false;
    }
    if (q){
      const text = (r.name + " " + r.cuisine + " " + r.description + " " + menuOf(r.id).map(d => d.name).join(" ")).toLowerCase();
      if (!text.includes(q)) return false;
    }
    if (BROWSE.offers && !m.offer) return false;
    if (BROWSE.freeDel && feeFor(r) !== 0) return false;
    if (BROWSE.fast && m.eta + 10 > 30) return false;
    if (BROWSE.top && m.rating < 4.5) return false;
    if (BROWSE.favs && !S.favs.includes(r.id)) return false;
    return true;
  });
  const by = {
    recommended: (a, b) => (!!meta(b).offer - !!meta(a).offer) || meta(b).rating - meta(a).rating,
    rating: (a, b) => meta(b).rating - meta(a).rating,
    eta: (a, b) => meta(a).eta - meta(b).eta,
    fee: (a, b) => feeFor(a) - feeFor(b),
    min: (a, b) => meta(a).min - meta(b).min,
    km: (a, b) => meta(a).km - meta(b).km
  }[BROWSE.sort] || (() => 0);
  list.sort(by);
  $("#browse-count").textContent = `${list.length} ${list.length === 1 ? "place" : "places"}${BROWSE.cuisine !== "All" ? " · " + BROWSE.cuisine : ""}${q ? ` · “${BROWSE.q}”` : ""}`;
  $("#browse-grid").innerHTML = list.map(restaurantCard).join("") ||
    emptyState("search", "Nothing matches those filters", "Try removing a filter or searching for something else.", `<button class="btn ghost" data-action="browse-reset">Clear filters</button>`);
  afterRender();
}

function browseToHash(){
  const p = new URLSearchParams();
  if (BROWSE.q) p.set("q", BROWSE.q);
  if (BROWSE.cuisine !== "All") p.set("cuisine", BROWSE.cuisine);
  if (BROWSE.sort !== "recommended") p.set("sort", BROWSE.sort);
  const f = ["offers", "freeDel", "fast", "top", "favs"].filter(k => BROWSE[k]);
  if (f.length) p.set("f", f.join(","));
  const qs = p.toString();
  history.replaceState(null, "", "restaurants.html" + (qs ? "?" + qs : ""));
}
