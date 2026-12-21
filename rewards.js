/* ==========================================================
 * js/pages/rewards.js
 * Points, tiers and rewards to redeem
 * ========================================================== */

function renderRewards(){
  const t = tierInfo();
  $("#page-rewards").innerHTML = `
    <div class="rewards-top">
      <div class="points-card">
        <p>Your points</p>
        <strong class="points-num" data-count="${S.points}">0</strong>
        <div class="tier"><span>${t.cur.name}</span>${t.next ? `<span>${t.next.at - S.lifetime} to ${t.next.name}</span>` : "<span>Top tier</span>"}</div>
        <div class="bar gold"><i style="width:${clamp(t.pct, 2, 100)}%"></i></div>
      </div>
      <div class="how">
        <h3>How it works</h3>
        <ol>
          <li><b>Earn ${POINTS_PER_DOLLAR} points per $1</b> on every order, added as soon as you order.</li>
          <li><b>Pick a reward</b> below. It's applied to your next checkout.</li>
          <li><b>Points are spent</b> only when that order is placed.</li>
        </ol>
      </div>
    </div>
    <h2 class="h2">Rewards</h2>
    <div class="reward-grid">
      ${REWARDS.map(rw => {
        const chosen = S.reward === rw.id, can = S.points >= rw.pts;
        return `<article class="reward rv ${chosen ? "chosen" : ""}">
          <div class="reward-art">${thumb(rw.model)}</div>
          <h3>${rw.title}</h3><p>${rw.note}</p>
          <div class="reward-foot"><span class="pts">${rw.pts} pts</span>
          ${chosen ? `<button class="btn small ghost" data-action="unredeem">${icon("check")}Selected</button>`
            : can ? `<button class="btn small primary" data-action="redeem" data-id="${rw.id}">Use</button>`
            : `<span class="need">${rw.pts - S.points} more</span>`}</div>
        </article>`;
      }).join("")}
    </div>
    <h2 class="h2">History</h2>
    <ul class="history">${S.pointsLog.slice(0, 12).map(h => `<li><span>${esc(h.text)}<small>${esc(h.date)}</small></span><b class="${h.pts < 0 ? "neg" : ""}">${h.pts > 0 ? "+" : ""}${h.pts}</b></li>`).join("")}</ul>`;
  countUp($(".points-num"));
}
