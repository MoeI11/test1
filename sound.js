/* ==========================================================
 * js/sound.js
 * Sound effects:
 *   bubble  - every page change (with the bubble transition)
 *   money   - going into the checkout page
 *   later   - "2000 years later" when the rider delivers the order
 * The speaker button in the top bar turns all sounds on/off (remembered).
 *
 * Browsers only allow sound right after a click, so every sound starts
 * ON the click, and the page waits (covered in bubbles) until the
 * important part has played before moving to the next page.
 * Unused clips are kept in assets/sounds/later/.
 * ========================================================== */

// start = seconds of silence to skip at the beginning of the file
// hold  = how long the page waits for this sound before changing page (ms)
const SOUNDS = {
  bubble: {src: "assets/sounds/bubble-transition.mp3", volume: 0.55, length: 3.24, start: 0.2, hold: 1250},
  money:  {src: "assets/sounds/hello-i-like-money.mp3", volume: 1, length: 2.02, start: 0, hold: 1850},
  later:  {src: "assets/sounds/2000-years-later.mp3", volume: 1, length: 3.58, start: 0, hold: 0}
};

const Sound = (() => {
  const ON_KEY = "akelny_sound";      // localStorage: "off" = muted
  const CARRY_KEY = "akelny_carry";   // sessionStorage: sounds still playing while the page changes
  let on = true;
  try { on = localStorage.getItem(ON_KEY) !== "off"; } catch (e){}
  const players = {};

  // Load the files as soon as the page opens, so they start instantly on a click
  function preload(){ Object.keys(SOUNDS).forEach(name => { if (name !== "later" || document.body.dataset.page === "track") player(name); }); }

  function player(name){
    if (!players[name]){
      const a = new Audio(SOUNDS[name].src);
      a.preload = "auto";
      players[name] = a;
    }
    return players[name];
  }

  // Play a sound. `at` = start this many seconds in. Resolves true if it played.
  // Browsers block sound until the visitor has clicked something, so this can resolve false.
  function play(name, at, volume){
    if (!on || !SOUNDS[name]) return Promise.resolve(false);
    const a = player(name);
    a.volume = volume ?? SOUNDS[name].volume;
    try { a.currentTime = at ?? SOUNDS[name].start; } catch (e){}   // skip the silent start
    return a.play().then(() => true).catch(() => false);
  }

  // Play now; if the browser blocks it, play it on the visitor's next click or key press instead
  function playOrWait(name){
    play(name).then(played => {
      if (played || !on) return;
      const later = () => { play(name); document.removeEventListener("pointerdown", later, true); document.removeEventListener("keydown", later, true); };
      document.addEventListener("pointerdown", later, true);
      document.addEventListener("keydown", later, true);
    });
  }

  // How long a page change should wait so these sounds can be heard (0 when muted)
  function holdFor(names){
    if (!on) return 0;
    let ms = 0;
    names.forEach(n => { ms = Math.max(ms, SOUNDS[n].hold); });
    return ms;
  }

  function stopAll(){ Object.values(players).forEach(a => { a.pause(); }); }

  // Start a sound now and let the next page continue it from the same spot.
  // `delay` = seconds to wait before it starts (it then starts on the next page).
  function carry(name, volume){
    if (!on) return;
    play(name, SOUNDS[name].start, volume);                    // starts ON the click: always allowed
    let list = [];
    try { list = JSON.parse(sessionStorage.getItem(CARRY_KEY) || "[]"); } catch (e){}
    list.push({name, start: Date.now() - SOUNDS[name].start * 1000, volume});
    try { sessionStorage.setItem(CARRY_KEY, JSON.stringify(list)); } catch (e){}
  }

  // Called when a page loads: continue any sound the previous page started.
  // Returns the names of the sounds it picked up.
  function resume(){
    let list = [];
    try { list = JSON.parse(sessionStorage.getItem(CARRY_KEY) || "[]"); sessionStorage.removeItem(CARRY_KEY); } catch (e){}
    const names = [];
    list.forEach(s => {
      const elapsed = Math.max(0, (Date.now() - s.start) / 1000);
      names.push(s.name);
      if (elapsed < SOUNDS[s.name].length - 0.4) play(s.name, elapsed, s.volume);   // the rest, if the browser allows it
    });
    return names;
  }

  function updateButtons(){
    $$("[data-action='toggle-sound']").forEach(b => {
      b.setAttribute("aria-pressed", on);
      b.setAttribute("aria-label", on ? "Turn sound off" : "Turn sound on");
      b.title = on ? "Sound on" : "Sound off";
      b.innerHTML = icon(on ? "sound" : "mute");
    });
  }

  function toggle(){
    on = !on;
    try { localStorage.setItem(ON_KEY, on ? "on" : "off"); } catch (e){}
    if (!on) stopAll();
    updateButtons();
    toast(on ? "Sound on" : "Sound off");
  }

  return {play, playOrWait, holdFor, carry, resume, preload, toggle, updateButtons, stopAll, get on(){ return on; }};
})();

/* "2,000 years later…" card when the order arrives */
function showArrivalCard(){
  if ($(".later-card")) return;
  const card = document.createElement("div");
  card.className = "later-card";
  card.setAttribute("role", "status");
  card.innerHTML = `<div class="later-inner"><span class="later-title">2,000 years later…</span><small>Your order has arrived. Enjoy!</small><em class="later-tap hidden">Tap for sound</em></div>`;
  document.body.appendChild(card);

  let timer = 0;
  const close = () => { clearTimeout(timer); card.classList.add("out"); setTimeout(() => card.remove(), 400); };
  const closeLater = ms => { clearTimeout(timer); timer = setTimeout(close, ms); };

  Sound.play("later").then(played => {
    if (played || !Sound.on){ closeLater(3800); return; }
    // Browser blocked the sound: play it on the first tap instead
    $(".later-tap", card).classList.remove("hidden");
    closeLater(6000);
    card.addEventListener("click", () => {
      $(".later-tap", card).classList.add("hidden");
      Sound.play("later").then(ok => closeLater(ok ? 3800 : 0));
    }, {once: true});
  });
}
