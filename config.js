/* ==========================================================
 * js/config.js
 * Menu options, 3D model mapping, offers, promo codes, rewards, delivery stages
 * ========================================================== */


// Brand tile colour + signature 3D model for each restaurant
const BRAND = {
  r1: {color: "#FFF56D", sig: "burger:double"},
  r2: {color: "#FF6B8B", sig: "pasta"},
  r3: {color: "#B9F0FF", sig: "sushi:salmon"},
  r4: {color: "#8CE052", sig: "bowl:avocado"},
  r5: {color: "#FFB36B", sig: "burger:beef"},
  r6: {color: "#FF9F7A", sig: "bucket"},
  r7: {color: "#9FF0C8", sig: "pizza:pepperoni"},
  r8: {color: "#D4F7A8", sig: "iced:caramel"},
  r9: {color: "#FFC2D1", sig: "pizza:cheese"},
  r10: {color: "#FFE08A", sig: "burger:smoky"},
  r11: {color: "#C9E87A", sig: "sub:bmt"},
  r12: {color: "#D7C2FF", sig: "donut:chocolate"}
};
const TILE_COLORS = ["#FFF56D", "#FF6B8B", "#B9F0FF", "#8CE052", "#FFB36B", "#FF9F7A", "#9FF0C8", "#D4F7A8", "#FFC2D1", "#FFE08A", "#C9E87A", "#D7C2FF"];

const BUILDER_DISH = {
  id: "build", restaurantId: "r1", name: "Build your own Reef Stack", category: "Main Dishes", price: 7.5,
  description: "Choose your bun, patty, cheese, toppings and sauce. Stacked to order.", image: "", available: true, builder: true
};

const DEALS = [
  {id: "deal1", restaurantId: "r1", name: "Reef Stack combo for two", price: 29.9, was: 38, combo: "burger", description: "2 Reef Stacks, 2 Tide Pool Fries and 2 drinks."},
  {id: "deal2", restaurantId: "r5", name: "Family burger box", price: 34, was: 44.5, combo: "burger", description: "4 burgers, 2 large fries, 10 nuggets and 4 drinks."},
  {id: "deal3", restaurantId: "r6", name: "Bucket night", price: 22, was: 29, combo: "bucket", description: "Original bucket, 2 sides and a 1.5L drink."},
  {id: "deal4", restaurantId: "r7", name: "Two medium pizzas", price: 21, was: 28, combo: "pizza", description: "Any two medium pizzas with garlic bread."},
  {id: "deal5", restaurantId: "r9", name: "Pan pizza feast", price: 26, was: 33, combo: "pizza", description: "Large pan pizza, cheesy bites and 2 drinks."},
  {id: "deal6", restaurantId: "r8", name: "Coffee & muffin", price: 8, was: 9.5, combo: "coffee", description: "Any regular latte with a blueberry muffin."},
  {id: "deal7", restaurantId: "r12", name: "Half dozen donuts", price: 11, was: 15, combo: "donut", description: "6 glazed and chocolate donuts."},
  {id: "deal8", restaurantId: "r10", name: "Flame-grilled duo", price: 19.5, was: 25, combo: "burger", description: "2 flame-grilled burgers, onion rings and 2 shakes."}
].map(d => ({...d, category: "Deals", image: "", available: true}));

const SEED_RESTAURANTS = [...starterRestaurants, ...extraRestaurants].map(r => ({...r, color: BRAND[r.id]?.color}));
const SEED_DISHES = [...starterDishes, ...extraDishRows, BUILDER_DISH, ...DEALS];

const CATEGORIES = ["Deals", "Main Dishes", "Appetizers", "Desserts", "Drinks"];

const CUISINES = [
  {name: "Burgers", model: "burger:beef", match: /burger/},
  {name: "Pizza", model: "pizza:pepperoni", match: /pizza/},
  {name: "Chicken", model: "bucket", match: /chicken/},
  {name: "Coffee", model: "coffee:hot", match: /coffee|espresso/},
  {name: "Sushi", model: "sushi:salmon", match: /sushi|japanese/},
  {name: "Pasta", model: "pasta", match: /pasta|italian/},
  {name: "Healthy", model: "bowl:avocado", match: /healthy|salad|bowl/},
  {name: "Sandwiches", model: "sub:bmt", match: /sandwich|\bsubs?\b/},
  {name: "Desserts", model: "donut:glazed", match: /donut|dessert|bakery|sweet/}
];

/* --- Which 3D model represents a dish (keyword based, works for admin-added dishes too) --- */
function modelOf(d){
  if (d.builder) return "burger:build";
  if (d.category === "Deals") return "combo:" + (d.combo || "burger");
  const n = d.name.toLowerCase();
  const t = re => re.test(n);
  if (t(/shake/)) return "shake:" + (t(/straw/) ? "strawberry" : t(/choc/) ? "chocolate" : "vanilla");
  if (t(/latte|coffee|cappuccino|matcha|espresso/)) return t(/iced/) ? "iced:" + (t(/matcha/) ? "matcha" : t(/caramel/) ? "caramel" : "coffee") : "coffee:hot";
  if (t(/juice|lemonade|lemon drink|iced tea|pepsi|cola|soda|water/)) return "soda:" + (t(/pepsi|cola/) ? "cola" : t(/tea/) ? "tea" : t(/juice|orange/) ? "orange" : "lemon");
  if (t(/donut/)) return "donut:" + (t(/choc/) ? "chocolate" : t(/pink|straw/) ? "pink" : "glazed");
  if (t(/cookie/)) return "cookie";
  if (t(/muffin/)) return "muffin";
  if (t(/brownie|lava|sweet finish|pie|cake/)) return "cake:" + (t(/pie/) ? "pie" : "brownie");
  if (t(/sundae|yogurt|tiramisu|ice cream/)) return "sundae:" + (t(/yogurt/) ? "berry" : t(/tiramisu/) ? "tiramisu" : "chocolate");
  if (t(/onion rings/)) return "rings";
  if (t(/fries|hash brown/)) return "fries:" + (t(/loaded/) ? "loaded" : t(/hash/) ? "hash" : "plain");
  if (t(/bucket/)) return "bucket";
  if (t(/wings|drumstick/)) return "wings";
  if (t(/nugget|popcorn chicken|tenders/)) return "nuggets";
  if (t(/pizza|margherita/)) return "pizza:" + (t(/pepperoni/) ? "pepperoni" : t(/bbq/) ? "bbq" : t(/four cheese|pan|cheese/) ? "cheese" : "margherita");
  if (t(/garlic bread|cheesy bites|cinnamon|breadstick/)) return "bread:" + (t(/cinnamon/) ? "cinnamon" : "garlic");
  if (t(/roll|sushi|maki/)) return "sushi:" + (t(/shrimp|tempura/) ? "shrimp" : "salmon");
  if (t(/alfredo|pasta|spaghetti|penne/)) return "pasta";
  if (t(/\bsub\b|b\.m\.t|delite|wrap/)) return "sub:" + (t(/teriyaki/) ? "teriyaki" : t(/veggie/) ? "veggie" : "bmt");
  if (t(/edamame/)) return "bowl:edamame";
  if (t(/bowl|salad|coleslaw|slaw/)) return "bowl:" + (t(/slaw/) ? "slaw" : "avocado");
  if (t(/chick|chicken burger|chicken sandwich/)) return "burger:chicken";
  if (t(/burger|whopper|classic|smoky|big mac|stack/)) return "burger:" + (t(/smoky|whopper|flame/) ? "smoky" : t(/big mac|club classic|double|reef stack/) ? "double" : "beef");
  return {"Drinks": "soda:cola", "Desserts": "cake:brownie", "Appetizers": "fries:plain"}[d.category] || "burger:beef";
}
const kindOf = d => modelOf(d).split(":")[0];

function restaurantModel(r){
  if (BRAND[r.id]) return BRAND[r.id].sig;
  const c = (r.cuisine + " " + r.name).toLowerCase();
  const hit = CUISINES.find(x => x.match.test(c));
  return hit ? hit.model : "burger:beef";
}
function restaurantColor(r){ return r.color || TILE_COLORS[hash(r.id) % TILE_COLORS.length]; }

/* --- Sample nutrition & tags --- */
const KCAL = {burger: 640, fries: 380, rings: 410, pizza: 1080, bread: 340, bucket: 1550, nuggets: 420, wings: 520, shake: 540, coffee: 140, iced: 190, soda: 160, donut: 260, cookie: 220, muffin: 420, cake: 470, sundae: 340, sushi: 320, pasta: 780, bowl: 430, sub: 480, combo: 1380};
const VEG_KINDS = ["fries", "rings", "bread", "shake", "coffee", "iced", "soda", "donut", "cookie", "muffin", "cake", "sundae", "pasta"];
function dishInfo(d){
  const m = modelOf(d), kind = m.split(":")[0], v = m.split(":")[1];
  const base = KCAL[kind] || 450;
  const kcal = num(d.kcal) ?? Math.round((base + (hash(d.id) % 120) - 60) / 10) * 10 + (v === "double" ? 220 : 0);
  const veg = d.veg ?? (VEG_KINDS.includes(kind) || ["margherita", "cheese", "avocado", "edamame", "slaw", "veggie"].includes(v));
  const spicy = /spicy|hot|jalape|chili|bbq/.test((d.name + " " + d.description).toLowerCase());
  return {model: m, kind, kcal, veg, spicy};
}

/* ---------- 3. Menu options, offers, promo codes, rewards ---------- */
const opt = (id, label, price = 0, def = false) => ({id, label, price, def});
const DRINK_CHOICES = [opt("cola", "Cola"), opt("orange", "Orange juice"), opt("lemonade", "Lemonade"), opt("water", "Water")];
const G = {
  meal: {id: "meal", title: "Make it a meal", type: "one", options: [opt("none", "Just the item"), opt("meal", "Meal · fries & drink", 3.5), opt("large", "Large meal · large fries & drink", 4.75)]},
  mealDrink: {id: "drink", title: "Meal drink", type: "one", showIf: ["meal", ["meal", "large"]], options: DRINK_CHOICES},
  burgerExtras: {id: "extras", title: "Extras", type: "many", max: 4, options: [opt("cheese", "Extra cheese", 1), opt("patty", "Extra patty", 3), opt("jalapeno", "Jalapeños", 0.5), opt("bacon", "Beef bacon", 1.5), opt("egg", "Fried egg", 1)]},
  remove: {id: "remove", title: "Remove", type: "many", options: [opt("onion", "No onion"), opt("pickles", "No pickles"), opt("tomato", "No tomato"), opt("sauce", "No sauce")]},
  subExtras: {id: "extras", title: "Extras", type: "many", options: [opt("cheese", "Extra cheese", 1), opt("meat", "Double meat", 3), opt("avocado", "Avocado", 1.5)]},
  dips: {id: "dips", title: "Dipping sauces", type: "many", max: 2, options: [opt("ketchup", "Ketchup"), opt("garlic", "Garlic mayo"), opt("bbq", "BBQ"), opt("chili", "Sweet chili"), opt("ranch", "Ranch")]},
  sideSize: {id: "size", title: "Size", type: "one", options: [opt("regular", "Regular"), opt("large", "Large", 1.5)]},
  pizzaSize: {id: "size", title: "Size", type: "one", options: [opt("medium", "Medium · 8 slices"), opt("large", "Large · 10 slices", 4), opt("family", "Family · 12 slices", 7)]},
  crust: {id: "crust", title: "Crust", type: "one", options: [opt("classic", "Classic"), opt("thin", "Thin & crispy"), opt("stuffed", "Cheese-stuffed", 2)]},
  drinkSize: {id: "size", title: "Size", type: "one", options: [opt("regular", "Regular"), opt("large", "Large", 1)]},
  ice: {id: "ice", title: "Ice", type: "one", options: [opt("regular", "Regular ice"), opt("light", "Light ice"), opt("none", "No ice")]},
  milk: {id: "milk", title: "Milk", type: "one", options: [opt("whole", "Whole"), opt("skimmed", "Skimmed"), opt("oat", "Oat", 0.6), opt("almond", "Almond", 0.6)]},
  coffeeAdd: {id: "add", title: "Add-ons", type: "many", options: [opt("shot", "Extra shot", 0.8), opt("vanilla", "Vanilla syrup", 0.5), opt("caramel", "Caramel drizzle", 0.5)]},
  dessertAdd: {id: "add", title: "Extras", type: "many", options: [opt("scoop", "Extra scoop", 1.5), opt("choc", "Chocolate sauce", 0.5), opt("nuts", "Crushed nuts", 0.75)]},
  sushiPieces: {id: "pieces", title: "Pieces", type: "one", options: [opt("6", "6 pieces"), opt("12", "12 pieces", 6)]},
  sushiAdd: {id: "add", title: "On the side", type: "many", options: [opt("wasabi", "Extra wasabi"), opt("ginger", "Pickled ginger"), opt("soy", "Low-sodium soy")]},
  protein: {id: "protein", title: "Add protein", type: "one", options: [opt("none", "No thanks"), opt("chicken", "Grilled chicken", 3), opt("salmon", "Salmon", 4), opt("tofu", "Tofu", 2)]},
  comboDrinks: {id: "drinks", title: "Drinks", type: "one", options: [opt("cola", "Cola"), opt("lemonade", "Lemonade"), opt("tea", "Iced tea")]},
  // burger builder
  bun: {id: "bun", title: "Bun", type: "one", options: [opt("brioche", "Brioche"), opt("sesame", "Sesame"), opt("potato", "Sea-salt potato")]},
  patty: {id: "patty", title: "Patty", type: "one", options: [opt("beef", "Beef"), opt("chicken", "Crispy chicken")]},
  patties: {id: "patties", title: "How many", type: "one", options: [opt("1", "Single"), opt("2", "Double", 3), opt("3", "Triple", 5.5)]},
  cheese: {id: "cheese", title: "Cheese", type: "one", options: [opt("1", "Cheddar", 0, true), opt("0", "No cheese"), opt("2", "Double cheddar", 0.8)]},
  toppings: {id: "toppings", title: "Toppings", type: "many", max: 4, options: [opt("lettuce", "Crisp lettuce", 0, true), opt("tomato", "Tomato", 0, true), opt("onion", "Red onion"), opt("pickles", "Pickles", 0, true), opt("jalapeno", "Jalapeños", 0.5), opt("bacon", "Beef bacon", 1.5)]},
  sauce: {id: "sauce", title: "Sauce", type: "one", options: [opt("house", "Reef sauce"), opt("bbq", "Smoky BBQ"), opt("garlic", "Garlic mayo"), opt("spicy", "Spicy mayo"), opt("none", "No sauce")]}
};
const BUILDER_GROUPS = [G.bun, G.patty, G.patties, G.cheese, G.toppings, G.sauce];

// only the groups the backend has for this dish
function groupsFor(d){
  const groups = groupsForKind(d);
  if (!d.codes) return groups;
  return groups.filter(g => d.codes.includes(g.id));
}
function groupsForKind(d){
  if (d.builder) return BUILDER_GROUPS;
  const [kind, v] = modelOf(d).split(":");
  switch (kind){
    case "burger": return [G.meal, G.mealDrink, G.burgerExtras, G.remove];
    case "sub": return [G.meal, G.mealDrink, G.subExtras, G.remove];
    case "bucket": case "nuggets": case "wings": case "bread": return [G.dips];
    case "fries": case "rings": return [G.sideSize, G.dips];
    case "pizza": return [G.pizzaSize, G.crust];
    case "soda": return [G.drinkSize, G.ice];
    case "shake": return [G.drinkSize];
    case "coffee": return [G.drinkSize, G.milk, G.coffeeAdd];
    case "iced": return [G.drinkSize, G.milk, G.ice, G.coffeeAdd];
    case "cake": case "sundae": return [G.dessertAdd];
    case "sushi": return [G.sushiPieces, G.sushiAdd];
    case "pasta": case "bowl": return v === "slaw" || v === "edamame" ? [] : [G.protein];
    case "combo": return [G.comboDrinks];
    default: return [];
  }
}
function defaultSel(d){
  const sel = {};
  groupsFor(d).forEach(g => {
    if (g.type === "one") sel[g.id] = [(g.options.find(o => o.def) || g.options[0]).id];
    else sel[g.id] = g.options.filter(o => o.def).map(o => o.id);
  });
  return sel;
}
function groupVisible(g, sel){ return !g.showIf || (sel[g.showIf[0]] || []).some(x => g.showIf[1].includes(x)); }

// Restaurant offers shown on cards and applied automatically
const OFFERS = {
  freedel: {type: "freedel", label: "Free delivery"},
  pct10: {type: "pct", value: 10, label: "10% off"},
  pct20: {type: "pct", value: 20, label: "20% off"}
};
const PROMO_CODES = {
  AKELNY20: {label: "20% off, up to $8", min: 15, calc: sub => Math.min(sub * 0.2, 8)},
  WELCOME5: {label: "$5 off orders over $20", min: 20, calc: () => 5},
  FREEDEL: {label: "Free delivery", freeDelivery: true, calc: () => 0}
};
const REWARDS = [
  {id: "rw-drink", title: "Free drink", note: "Up to $3 off", pts: 200, value: 3, model: "soda:cola"},
  {id: "rw-del", title: "Free delivery", note: "On your next order", pts: 250, freeDelivery: true, model: "combo:burger"},
  {id: "rw-fries", title: "Free fries", note: "Up to $4.50 off", pts: 300, value: 4.5, model: "fries:plain"},
  {id: "rw-dessert", title: "Free dessert", note: "Up to $6 off", pts: 450, value: 6, model: "donut:pink"},
  {id: "rw-burger", title: "Free burger", note: "Up to $12 off orders over $20", pts: 900, value: 12, min: 20, model: "burger:double"}
];
const TIERS = [{name: "Bronze", at: 0}, {name: "Silver", at: 1000}, {name: "Gold", at: 2500}, {name: "Platinum", at: 5000}];

const FLOW = ["Received", "Preparing", "On the way", "Completed"];
const STAGE_SECONDS = [0, 15, 40, 90]; // demo speed: "delivered" about 90 seconds after ordering
const RIDERS = ["Omar", "Youssef", "Mariam", "Karim", "Salma", "Hassan"];
