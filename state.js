/* ==========================================================
 * js/state.js
 * Saved app state (localStorage), bag, prices and totals, order status helpers
 * ========================================================== */


/* ---------- 4. State & storage ---------- */
const STORE_KEY = "akelny_reef_state";
const DEFAULT_STATE = () => ({
  restaurants: SEED_RESTAURANTS.map(r => ({...r})),
  dishes: SEED_DISHES.map(d => ({...d})),
  orders: [],
  bag: {rid: null, lines: []},          // lines: {key, dishId, qty, sel, note}
  favs: [],
  addresses: [],
  addrId: null,
  profile: {name: "", phone: "", pro: false},
  mode: "Delivery",
  promo: null,
  reward: null,
  tip: 1,
  points: 350,
  lifetime: 350,
  pointsLog: [{text: "Welcome bonus", pts: 350, date: new Date().toLocaleDateString()}]
});

function loadState(){
  const base = DEFAULT_STATE();
  try{
    const saved = JSON.parse(localStorage.getItem(STORE_KEY));
    if (!saved || typeof saved !== "object") return base;
    const s = {...base, ...saved};
    // add any new seed restaurants/dishes without overwriting admin edits
    SEED_RESTAURANTS.forEach(r => { if (!s.restaurants.some(x => x.id === r.id)) s.restaurants.push({...r}); });
    SEED_DISHES.forEach(d => { if (!s.dishes.some(x => x.id === d.id)) s.dishes.push({...d}); });
    if (!s.bag || !Array.isArray(s.bag.lines)) s.bag = {rid: null, lines: []};
    if (!s.profile) s.profile = base.profile;
    return s;
  } catch { return base; }
}
let S = loadState();
function save(){ try{ localStorage.setItem(STORE_KEY, JSON.stringify(S)); } catch {} }

const restaurant = id => S.restaurants.find(r => r.id === id);
const dish = id => S.dishes.find(d => d.id === id);
const liveRestaurants = () => S.restaurants.filter(r => r.active);
const menuOf = rid => S.dishes.filter(d => d.restaurantId === rid && d.available);
const selectedAddress = () => S.addresses.find(a => a.id === S.addrId) || null;

/* Sample delivery data per restaurant: deterministic, overridable in Admin */
function meta(r){
  const h = hash(r.id);
  const autoOffer = ["pct20", "freedel", null, "pct10", null, null][h % 6];
  const offerKey = (r.offer === undefined || r.offer === "auto") ? autoOffer : (r.offer === "none" ? null : r.offer);
  const baseRating = 4.1 + (h % 9) / 10, baseCount = 120 + (h % 900);
  const rated = S.orders.filter(o => o.rid === r.id && o.rating);
  const rating = (baseRating * baseCount + rated.reduce((s, o) => s + o.rating, 0)) / (baseCount + rated.length);
  const eta = num(r.eta) ?? 15 + (h % 6) * 5;
  return {
    rating, count: baseCount + rated.length, eta, etaLabel: `${eta}–${eta + 10} min`,
    fee: num(r.fee) ?? [0.99, 1.49, 1.99, 2.49, 0][(h >> 3) % 5],
    min: num(r.min) ?? [5, 8, 10, 12][(h >> 5) % 4],
    km: 0.6 + (h % 45) / 10,
    offer: offerKey ? OFFERS[offerKey] : null
  };
}
function feeFor(r){
  const m = meta(r);
  if (S.mode === "Pickup" || S.profile.pro || m.offer?.type === "freedel") return 0;
  return m.fee;
}

/* ---------- 5. Pricing ---------- */
function lineKey(dishId, sel, note){
  const parts = Object.keys(sel).sort().map(k => k + "=" + [...sel[k]].sort().join("+"));
  return dishId + "|" + parts.join("&") + "|" + (note || "").trim().toLowerCase();
}
function unitPrice(d, sel){
  let p = d.price;
  groupsFor(d).forEach(g => {
    if (!groupVisible(g, sel)) return;
    (sel[g.id] || []).forEach(id => { p += g.options.find(o => o.id === id)?.price || 0; });
  });
  return Math.max(0, p);
}
function selLabel(d, sel, note){
  const out = [];
  groupsFor(d).forEach(g => {
    if (!groupVisible(g, sel)) return;
    const chosen = (sel[g.id] || []).map(id => g.options.find(o => o.id === id)).filter(Boolean);
    if (g.type === "one"){
      const first = g.options.find(o => o.def) || g.options[0];
      if (chosen[0] && (chosen[0].id !== first.id || d.builder)) out.push(chosen[0].label);
    } else chosen.forEach(o => out.push(o.label));
  });
  if (note) out.push(`“${note}”`);
  return out.join(" · ");
}

function bagRows(){
  return S.bag.lines.map(l => {
    const d = dish(l.dishId);
    if (!d) return null;
    const unit = unitPrice(d, l.sel);
    return {line: l, dish: d, unit, total: unit * l.qty};
  }).filter(Boolean);
}
const bagCount = () => S.bag.lines.reduce((s, l) => s + l.qty, 0);
const dishQty = id => S.bag.lines.filter(l => l.dishId === id).reduce((s, l) => s + l.qty, 0);

function totals(){
  const rows = bagRows();
  const sub = rows.reduce((s, x) => s + x.total, 0);
  const r = restaurant(S.bag.rid), m = r ? meta(r) : null;
  const pickup = S.mode === "Pickup";
  const baseFee = m && !pickup ? m.fee : 0;
  let fee = baseFee, feeNote = "";
  if (fee && S.profile.pro){ fee = 0; feeNote = "Akelny Pro"; }
  if (fee && m.offer?.type === "freedel"){ fee = 0; feeNote = "Restaurant offer"; }
  const offer = m?.offer?.type === "pct" ? sub * m.offer.value / 100 : 0;

  let promo = 0, promoNote = "";
  const code = S.promo && PROMO_CODES[S.promo];
  if (code){
    if (code.min && sub < code.min) promoNote = `Add ${money(code.min - sub)} more to use ${S.promo}`;
    else { promo = code.calc(sub - offer); if (code.freeDelivery && fee){ fee = 0; feeNote = S.promo; } }
  }
  let reward = 0, rewardNote = "";
  const rw = REWARDS.find(x => x.id === S.reward);
  if (rw){
    if (rw.min && sub < rw.min) rewardNote = `${rw.title} needs a ${money(rw.min)} order`;
    else if (rw.freeDelivery){ if (fee){ fee = 0; feeNote = "Reward"; } }
    else reward = rw.value;
  }
  const afterOffer = Math.max(0, sub - offer);
  promo = Math.min(promo, afterOffer);
  reward = Math.min(reward, afterOffer - promo);
  const taxable = Math.max(0, sub - offer - promo - reward);
  const service = sub ? clamp(sub * 0.03, 0.5, 3) : 0;
  const tip = pickup || !sub ? 0 : S.tip;
  const tax = taxable * TAX_RATE;
  const total = sub ? taxable + fee + service + tip + tax : 0;
  const min = m ? m.min : 0;
  return {
    rows, sub, r, m, offer, offerLabel: m?.offer?.label, promo, promoNote, reward, rewardNote, rewardObj: rw,
    baseFee, fee, feeNote, service, tip, tax, total, min, short: sub ? Math.max(0, min - sub) : 0,
    earn: Math.floor(taxable * POINTS_PER_DOLLAR)
  };
}

function tierInfo(){
  let i = 0; TIERS.forEach((t, k) => { if (S.lifetime >= t.at) i = k; });
  const cur = TIERS[i], next = TIERS[i + 1];
  return {cur, next, pct: next ? (S.lifetime - cur.at) / (next.at - cur.at) * 100 : 100};
}

function autoStatus(o){
  if (o.manual || o.status === "Cancelled") return o.status;
  // the status from the backend, if it was checked a moment ago
  if (o.serverStatus && Date.now() - o.serverAt < 5000) return o.serverStatus;
  const e = (Date.now() - o.createdAt) / 1000;
  let s = FLOW[0];
  STAGE_SECONDS.forEach((sec, i) => { if (e >= sec) s = FLOW[i]; });
  return s;
}

function syncStatuses(){
  let changed = false;
  S.orders.forEach(o => { const s = autoStatus(o); if (s !== o.status){ o.status = s; changed = true; } });
  if (changed) save();
}

function routeProgress(o){
  if (o.status === "Completed") return 1;
  if (o.status !== "On the way") return 0;
  if (o.manual) return 0.5;
  const e = (Date.now() - o.createdAt) / 1000;
  return clamp((e - STAGE_SECONDS[2]) / (STAGE_SECONDS[3] - STAGE_SECONDS[2]), 0, 1);
}
