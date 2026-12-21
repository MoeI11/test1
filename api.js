/* ==========================================================
 * js/api.js
 * Talks to the backend, if it is not running the site uses its own data
 * ========================================================== */

// send a request and give back the json
// a network problem gives an error with offline = true
async function api(url, options){
  let res;
  try { res = await fetch(url, options); }
  catch (err){ const e = new Error("Can't reach the server"); e.offline = true; throw e; }
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Something went wrong");
  return data;
}

// the offer key the site uses for a backend offer
function offerKey(offer){
  if (!offer) return "none";
  if (offer.type === "freedel") return "freedel";
  return "pct" + offer.value;
}

// load restaurants and menus from the backend into the site data
async function loadFromBackend(){
  if (location.protocol === "file:") return;
  try {
    const list = await api("/api/restaurants");
    const menus = await Promise.all(list.map(r => api("/api/restaurants/" + r.id + "/menu")));

    for (const r of list){
      const local = restaurant(r.id);
      if (!local) continue;
      local.name = r.name;
      local.cuisine = r.cuisine;
      local.description = r.description;
      local.fee = r.delivery_fee;
      local.min = r.min_order;
      local.eta = r.eta_minutes;
      local.offer = offerKey(r.offer);
    }

    for (const menu of menus){
      const rid = menu.restaurant.id;
      // every dish of this restaurant is unavailable unless the menu lists it
      for (const d of S.dishes){
        if (d.restaurantId === rid) d.available = false;
      }
      for (const section of menu.sections){
        for (const item of section.dishes){
          let d = dish(item.id);
          if (!d){
            d = {id: item.id, restaurantId: rid, image: ""};
            S.dishes.push(d);
          }
          d.name = item.name;
          d.category = item.category;
          d.price = item.price;
          d.description = item.description;
          d.kcal = item.calories;
          d.veg = item.vegetarian;
          d.available = true;
          // the option groups this dish has on the server
          d.codes = item.options.map(g => g.code);
        }
      }
    }
    save();
  } catch (err){
    console.log("Backend not available, using the site data");
  }
}

// get the status of a placed order from the backend
async function checkServerStatus(o){
  if (!o.serverId) return;
  try {
    const data = await api("/api/orders/" + o.serverId);
    o.serverStatus = data.status;
    o.serverAt = Date.now();
  } catch (err){}
}
