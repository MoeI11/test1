/* ==========================================================
 * js/pages/deals.js
 * Combos, offers and promo codes
 * ========================================================== */

function renderDeals(){
  const deals = S.dishes.filter(d => d.category === "Deals" && d.available && restaurant(d.restaurantId)?.active);
  $("#page-deals").innerHTML = `
    <div class="page-head"><h1>Deals</h1><p>Bundles and combos, already discounted. Codes stack with restaurant offers.</p></div>
    <div class="codes">
      ${Object.entries(PROMO_CODES).map(([code, c]) => `<div class="code-card rv"><div><b>${code}</b><span>${esc(c.label)}${c.min && !c.freeDelivery ? ` · min ${money(c.min)}` : ""}</span></div><button class="btn small ${S.promo === code ? "ghost" : "primary"}" data-action="apply-code" data-code="${code}">${S.promo === code ? icon("check") + "Applied" : "Apply"}</button></div>`).join("")}
    </div>
    <div class="deal-grid">${deals.map(dealCard).join("") || emptyState("tag", "No deals right now", "Check back soon.")}</div>`;
}
