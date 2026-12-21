/* ==========================================================
 * js/app.js
 * Runs on every page (loaded last).
 * 1. works out which page this is from <body data-page="...">
 * 2. renders it, then wires up all clicks / forms / keyboard events
 * 3. handles moving between pages with the bubble transition
 * ========================================================== */

/* ---------- which page are we on ---------- */
const PAGES = {home: renderHome, browse: renderBrowse, restaurant: renderRestaurant, deals: renderDeals, rewards: renderRewards, checkout: renderCheckout, track: renderTrack, orders: renderOrders, account: renderAccount, admin: renderAdmin};
const NAV_OF = {home: "home", browse: "browse", restaurant: "browse", deals: "deals", rewards: "rewards", orders: "orders", track: "orders", account: "account"};

const pageParams = new URLSearchParams(location.search);
// current.id comes from ?id=... (restaurant.html?id=r1, track.html?id=1042)
let current = {name: document.body.dataset.page || "home", id: pageParams.get("id"), params: pageParams};

function renderPage(){
  const el = document.getElementById("page-" + current.name);
  try { PAGES[current.name](current); }
  catch (err){ console.error(err); el.innerHTML = emptyState("alert", "Something went wrong on this page", String(err.message || err), `<a class="btn primary" href="index.html">Go home</a>`); }
  $$("[data-nav]").forEach(a => a.classList.toggle("on", a.dataset.nav === NAV_OF[current.name]));
  afterRender();
  updateBagUI();
}

// Re-render the current page in place (keeps scroll position)
function refresh(){
  const y = window.scrollY;
  try { PAGES[current.name](current); } catch (err){ console.error(err); }
  afterRender(); updateBagUI();
  window.scrollTo(0, y);
}

/* ---------- moving between pages ---------- */
let leavingPage = false;
function go(url){
  const target = new URL(url, location.href);
  if (target.pathname === location.pathname && target.search === location.search){ refresh(); return; }
  if (leavingPage) return;                       // already on the way to another page
  leavingPage = true;
  closeAll();
  const toCheckout = /checkout\.html$/.test(target.pathname) && current.name !== "checkout";
  // Start the sounds NOW, on the click (browsers allow sound only right after a click)
  Sound.carry("bubble", toCheckout ? 0.3 : undefined);
  if (toCheckout) Sound.carry("money");
  // Wait until the important part has played, then change page
  const started = Date.now();
  const hold = Sound.holdFor(toCheckout ? ["bubble", "money"] : ["bubble"]);
  F3D.leave(() => {
    const wait = Math.max(0, hold - (Date.now() - started));
    setTimeout(() => { location.href = target.href; }, wait);
  });
}

function uncoverPage(){
  const root = document.documentElement;
  if (!root.classList.contains("arriving")) return;
  root.classList.add("uncover");
  root.classList.remove("arriving");
  setTimeout(() => root.classList.remove("uncover"), 460);
}

/* ---------- events ---------- */
document.addEventListener("click", async e => {
  if (!e.target.closest("[data-search]")) $$(".search-pop").forEach(p => p.classList.add("hidden"));
  if (e.target.closest(".search-pop a")) $$(".search-pop").forEach(p => p.classList.add("hidden"));
  ripple(e);
  const el = e.target.closest("[data-action]");
  if (!el) return;
  const a = el.dataset.action, id = el.dataset.id;
  if (el.tagName === "A" || el.closest("a")) { if (a !== "close") e.preventDefault(); }
  if (el.matches("input")) return; // checkbox actions handled in "change"

  switch (a){
    case "close": closeAll(); break;
    case "toggle-sound": Sound.toggle(); break;
    case "confirm-yes": settleConfirm(true); break;
    case "confirm-no": settleConfirm(false); break;
    case "open-bag": renderBagDrawer(); openOverlay("bag-drawer"); break;
    case "open-address": openAddress(); break;
    case "mode": setMode(el.dataset.mode); if (!$("#address-sheet").classList.contains("hidden")) openAddress(); break;
    case "fav": {
      const on = !S.favs.includes(id);
      S.favs = on ? [...S.favs, id] : S.favs.filter(x => x !== id); save();
      $$(`.fav[data-id="${CSS.escape(id)}"]`).forEach(b => { b.classList.toggle("on", on); b.setAttribute("aria-pressed", on); b.classList.remove("pop"); void b.offsetWidth; b.classList.add("pop"); });
      toast(on ? "Saved to your restaurants" : "Removed from saved");
      if (current.name === "browse" && BROWSE.favs) renderBrowseGrid();
      if (current.name === "account") refresh();
      break;
    }
    case "open-item": openItem(id); break;
    case "quick-add": quickAdd(id, el); break;
    case "dish-dec": dishDec(id); break;
    case "line-inc": changeLine(el.dataset.key, 1); break;
    case "line-dec": changeLine(el.dataset.key, -1); break;
    case "clear-bag": if (await confirmBox({title: "Clear your bag?", ok: "Clear", danger: true})){ S.bag = {rid: null, lines: []}; save(); updateBagUI(); } break;
    case "need-min": toast(`Add ${money(totals().short)} more to reach the minimum order.`); break;
    case "item-qty": itemState.qty = clamp(itemState.qty + Number(el.dataset.d), 1, 20); updateItemFoot(); break;
    case "item-add": {
      const d = dish(itemState.id);
      const img = $("#item-sheet .item-stage canvas") ? null : $("#item-sheet img.thumb");
      if (await addLine(d, itemState.sel, itemState.qty, $("#item-note").value, img)) closeOverlay("item-sheet");
      break;
    }
    case "build-opt": {
      const g = BUILDER_GROUPS.find(x => x.id === el.dataset.g), o = el.dataset.o;
      if (g.type === "one") HB.sel[g.id] = [o];
      else if (HB.sel[g.id].includes(o)) HB.sel[g.id] = HB.sel[g.id].filter(x => x !== o);
      else if (g.max && HB.sel[g.id].length >= g.max) toast(`You can pick up to ${g.max}`);
      else HB.sel[g.id] = [...HB.sel[g.id], o];
      renderBuilderControls();
      F3D.updateBuilder(HB.sel);
      break;
    }
    case "build-qty": HB.qty = clamp(HB.qty + Number(el.dataset.d), 1, 10); renderBuilderControls(); break;
    case "build-add": addLine(dish("build"), HB.sel, HB.qty, "", $("#builder .stage-fallback")); break;
    case "rail": { const r = document.getElementById(el.dataset.target); r?.scrollBy({left: Number(el.dataset.dir) * r.clientWidth * 0.85, behavior: "smooth"}); break; }
    case "browse-cuisine": BROWSE.cuisine = el.dataset.c; $$(".cats.small .cat").forEach(c => c.classList.toggle("on", c.dataset.c === BROWSE.cuisine)); browseToHash(); renderBrowseGrid(); break;
    case "browse-filter": { const k = el.dataset.k; BROWSE[k] = !BROWSE[k]; el.classList.toggle("on", BROWSE[k]); el.setAttribute("aria-pressed", BROWSE[k]); browseToHash(); renderBrowseGrid(); break; }
    case "browse-reset": go("restaurants.html"); break;
    case "scroll-sec": { const s = document.getElementById(el.dataset.sec); if (s) window.scrollTo({top: s.getBoundingClientRect().top + window.scrollY - menuOffset(), behavior: REDUCED ? "auto" : "smooth"}); break; }
    case "apply-code": applyCode(el.dataset.code); break;
    case "apply-code-input": applyCode($("#promo-input")?.value); break;
    case "remove-code": S.promo = null; save(); renderCoSide(); break;
    case "redeem": S.reward = id; save(); toast("Reward added to your next checkout"); refresh(); break;
    case "unredeem": S.reward = null; save(); refresh(); break;
    case "tip": S.tip = Number(el.dataset.v); save(); $$(".tips .chip").forEach(c => c.classList.toggle("on", c === el)); renderCoSide(); break;
    case "use-address": S.addrId = id; save(); updateAddressLabel(); fillCoAddress(); $$(".addr-chips .chip").forEach(c => c.classList.toggle("on", c === el)); break;
    case "select-address": S.addrId = id; if (S.mode === "Pickup") S.mode = "Delivery"; save(); updateAddressLabel(); closeAll(); toast("Delivery address updated"); refresh(); break;
    case "delete-address": S.addresses = S.addresses.filter(x => x.id !== id); if (S.addrId === id) S.addrId = S.addresses[0]?.id || null; save(); updateAddressLabel(); refresh(); break;
    case "addr-label": addrLabel = el.dataset.label; $$("#address-form .seg button").forEach(b => b.classList.toggle("on", b === el)); syncSegs(); break;
    case "orders-tab": ordersTab = el.dataset.tab; renderOrders(); afterRender(); break;
    case "admin-tab": adminTab = el.dataset.tab; renderAdmin(); afterRender(); break;
    case "reorder": reorder(id); break;
    case "rate": { const o = S.orders.find(x => String(x.id) === id); if (o){ o.rating = Number(el.dataset.n); save(); toast("Thanks for rating!"); current.name === "track" ? updateTrack(o.id) : refresh(); } break; }
    case "report": { const o = S.orders.find(x => String(x.id) === id); if (o){ o.issue = el.dataset.issue; save(); updateTrack(o.id); toast("Reported. The restaurant will look into it (demo)."); } break; }
    case "demo": toast(el.dataset.msg); break;
    case "reset": if (await confirmBox({title: "Reset demo data?", text: "Orders, bag, addresses, points and admin changes will be cleared.", ok: "Reset", danger: true})){ localStorage.removeItem(STORE_KEY); location.href = "index.html"; } break;
    case "a-edit-r": adminEditRestaurant(id); break;
    case "a-toggle-r": { const r = restaurant(id); r.active = !r.active; save(); refresh(); break; }
    case "a-del-r": if (await confirmBox({title: "Delete restaurant?", text: "Its menu items will be deleted too.", ok: "Delete", danger: true})){ S.restaurants = S.restaurants.filter(r => r.id !== id); S.dishes = S.dishes.filter(d => d.restaurantId !== id); S.favs = S.favs.filter(f => f !== id); if (S.bag.rid === id) S.bag = {rid: null, lines: []}; save(); refresh(); } break;
    case "a-edit-d": adminEditDish(id); break;
    case "a-toggle-d": { const d = dish(id); d.available = !d.available; save(); refresh(); break; }
    case "a-del-d": if (await confirmBox({title: "Delete menu item?", ok: "Delete", danger: true})){ S.dishes = S.dishes.filter(d => d.id !== id); S.bag.lines = S.bag.lines.filter(l => l.dishId !== id); if (!S.bag.lines.length) S.bag.rid = null; save(); refresh(); } break;
  }
});

// keyboard access for clickable cards

document.addEventListener("keydown", e => {
  if (e.key === "Escape"){ closeAll(); $$(".search-pop").forEach(p => p.classList.add("hidden")); }
  if ((e.key === "Enter" || e.key === " ") && e.target.matches("[data-action='open-item']")){ e.preventDefault(); openItem(e.target.dataset.id); }
  if (e.key === "Enter" && e.target.id === "promo-input"){ e.preventDefault(); applyCode(e.target.value); }
  if (e.key === "Enter" && e.target.closest("[data-search]")){
    e.preventDefault();
    const v = e.target.value.trim();
    $$(".search-pop").forEach(p => p.classList.add("hidden"));
    e.target.blur();
    go("restaurants.html" + (v ? "?q=" + encodeURIComponent(v) : ""));
  }
});

document.addEventListener("input", e => {
  const t = e.target;
  if (t.closest("[data-search]") && t.matches("input")) renderSearch(t.closest("[data-search]"));
  if (t.id === "browse-q"){ BROWSE.q = t.value; browseToHash(); renderBrowseGrid(); }
  if (t.id === "menu-q") renderMenuSections();
  if (t.closest(".co-form") && t.classList.contains("bad") && t.value.trim()) { t.classList.remove("bad"); t.closest(".fld")?.classList.remove("bad"); }
});

document.addEventListener("change", e => {
  const t = e.target;
  if (t.id === "browse-sort"){ BROWSE.sort = t.value; browseToHash(); renderBrowseGrid(); }
  if (t.id === "veg-only"){ menuVegOnly = t.checked; renderMenuSections(); }
  if (t.name === "when") $("#co-slot-wrap")?.classList.toggle("hidden", t.value !== "later");
  if (t.id === "co-reward"){ S.reward = t.value || null; save(); renderCoSide(); }
  if (t.dataset.action === "toggle-pro"){ S.profile.pro = t.checked; save(); toast(t.checked ? "Pro is on: free delivery everywhere" : "Pro membership turned off"); refresh(); }
  if (t.matches("[data-order-status]")){ const o = S.orders.find(x => String(x.id) === t.dataset.orderStatus); if (o){ o.status = t.value; o.manual = true; save(); toast("Order status updated"); renderAdmin(); afterRender(); } }
  if (t.dataset.g && itemState){
    const d = dish(itemState.id), g = groupsFor(d).find(x => x.id === t.dataset.g);
    if (g.type === "one") itemState.sel[g.id] = [t.value];
    else {
      let cur = itemState.sel[g.id] || [];
      cur = t.checked ? [...cur, t.value] : cur.filter(x => x !== t.value);
      if (g.max && cur.length > g.max){ t.checked = false; cur = cur.filter(x => x !== t.value); toast(`You can pick up to ${g.max}`); }
      itemState.sel[g.id] = cur;
    }
    const visibleCount = groupsFor(d).filter(x => groupVisible(x, itemState.sel)).length;
    if (visibleCount !== $$("#item-groups fieldset").length) renderItemGroups(); else updateItemFoot();
    if (d.builder) F3D.updateItem(d, itemState.sel);
  }
});

document.addEventListener("submit", e => {
  const f = e.target;
  e.preventDefault();
  if (f.id === "co-form") placeOrder();
  if (f.id === "profile-form"){ S.profile.name = $("#pf-name").value.trim(); S.profile.phone = $("#pf-phone").value.trim(); save(); toast("Profile saved"); }
  if (f.id === "address-form"){
    const vals = ["building", "apt", "street", "city"].map(k => $("#na-" + k).value.trim());
    if (vals.some(v => !v)){ toast("Please fill in every address field."); return; }
    const a = {id: uid("a"), label: addrLabel, building: vals[0], apt: vals[1], street: vals[2], city: vals[3]};
    S.addresses.push(a); S.addrId = a.id; S.mode = "Delivery"; save();
    updateAddressLabel(); closeAll(); toast(`Delivering to ${a.label}`); refresh();
  }
  if (f.id === "restaurant-form") adminSaveRestaurant();
  if (f.id === "dish-form") adminSaveDish();
});

window.addEventListener("scroll", () => {
  $("#topbar").classList.toggle("scrolled", window.scrollY > 8);
  F3D.onScroll();
}, {passive: true});

window.addEventListener("resize", () => { syncSegs(); moveInk(); });



// Links to other pages of the site get the bubble transition
document.addEventListener("click", e => {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const a = e.target.closest("a[href]");
  if (!a || a.target === "_blank" || a.hasAttribute("download")) return;
  const href = a.getAttribute("href");
  if (!/^[\w-]+\.html([?#]|$)/.test(href)) return;
  e.preventDefault();
  go(href);
});

// Coming back with the browser's back button (page restored from cache)
window.addEventListener("pageshow", e => { if (e.persisted){ leavingPage = false; F3D.resetTransition(); updateBagUI(); } });

/* ---------- boot ---------- */
// load the menus from the backend first, then show the page
setTimeout(uncoverPage, 1600); // never leave the cover up if 3D is slow to load
loadFromBackend().then(() => {
  updateAddressLabel();
  renderPage();
  Sound.updateButtons();
  const resumed = Sound.resume();
  // opened checkout directly (typed the address / refreshed): try the money sound too
  if (current.name === "checkout" && !resumed.includes("money")) Sound.playOrWait("money");
  Sound.preload();
  F3D.init().then(ok => {
    document.body.classList.add(ok ? "gl" : "no-gl");
    F3D.remount();
    F3D.arrive();
  });
});
