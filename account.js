/* ==========================================================
 * js/pages/account.js
 * Profile, addresses, saved restaurants, Pro
 * ========================================================== */

function renderAccount(){
  const favs = S.restaurants.filter(r => S.favs.includes(r.id));
  const t = tierInfo();
  $("#page-account").innerHTML = `
    <div class="page-head"><h1>Account</h1></div>
    <div class="acct-grid">
      <form class="card" id="profile-form">
        <h3>Profile</h3>
        <label class="fld"><span>Full name</span><input id="pf-name" value="${esc(S.profile.name)}" autocomplete="name"></label>
        <label class="fld"><span>Phone</span><input id="pf-phone" type="tel" value="${esc(S.profile.phone)}" autocomplete="tel"></label>
        <button class="btn primary" type="submit">Save</button>
      </form>
      <div class="card pro ${S.profile.pro ? "on" : ""}">
        <h3>${icon("crown")}Akelny Pro</h3>
        <p>${S.profile.pro ? "You're a member. Delivery is free on every order." : "Free delivery on every order. Demo membership, no payment taken."}</p>
        <label class="switch row light"><input type="checkbox" data-action="toggle-pro" ${S.profile.pro ? "checked" : ""}><span class="track"><i></i></span>${S.profile.pro ? "Membership on" : "Turn on Pro"}</label>
      </div>
      <div class="card">
        <div class="card-head"><h3>Addresses</h3><button class="btn small ghost" data-action="open-address">${icon("plus")}Add</button></div>
        ${S.addresses.map(x => `<div class="addr-row ${x.id === S.addrId ? "on" : ""}">${icon(x.label === "Work" ? "store" : "home")}<span><b>${esc(x.label)}</b>${esc(x.building)}, ${esc(x.apt)}, ${esc(x.street)}, ${esc(x.city)}</span>
          ${x.id === S.addrId ? `<em>Default</em>` : `<button class="link" data-action="select-address" data-id="${x.id}">Use</button>`}
          <button class="round sm" data-action="delete-address" data-id="${x.id}" aria-label="Delete address">${icon("trash")}</button></div>`).join("") || `<p class="muted-sm">No saved addresses yet.</p>`}
      </div>
      <div class="card">
        <div class="card-head"><h3>Saved restaurants</h3><a class="link" href="restaurants.html?f=favs">See all</a></div>
        ${favs.map(r => `<a class="fav-row" href="restaurant.html?id=${r.id}"><span class="mini-tile" style="--tile:${restaurantColor(r)}">${thumb(restaurantModel(r), r.image)}</span><b>${esc(r.name)}</b>${icon("right")}</a>`).join("") || `<p class="muted-sm">Tap the heart on a restaurant to save it.</p>`}
      </div>
      <a class="card link-card" href="rewards.html"><h3>${icon("gift")}${S.points} points</h3><p>${t.cur.name} member${t.next ? ` · ${t.next.at - S.lifetime} points to ${t.next.name}` : ""}</p></a>
      <div class="card">
        <h3>Demo data</h3>
        <p class="muted-sm">Everything is saved in this browser only. Reset to start fresh.</p>
        <button class="btn ghost danger" data-action="reset">Reset demo data</button>
      </div>
    </div>`;
}
