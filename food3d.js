/* ==========================================================
 * js/food3d.js
 * All three.js / WebGL: food models, thumbnails, 3D stages, delivery map, underwater background, bubble page transition
 * ========================================================== */


/* ---------- 11. 3D (three.js) ---------- */
const F3D = (() => {
  const CDNS = [
    "https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js",
    "https://cdn.jsdelivr.net/npm/three@0.128.0/build/three.min.js",
    "https://unpkg.com/three@0.128.0/build/three.min.js"
  ];
  let T = null, failed = false;
  const THUMB_KEY = "akelny_thumbs_v1";
  const cache = new Map();
  try { Object.entries(JSON.parse(sessionStorage.getItem(THUMB_KEY) || "{}")).forEach(([k, v]) => v && cache.set(k, v)); } catch (e){}
  let saveTimer = 0;
  function saveThumbs(){
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      const obj = {}; cache.forEach((v, k) => { if (v) obj[k] = v; });
      try { sessionStorage.setItem(THUMB_KEY, JSON.stringify(obj)); } catch (e){ /* storage full: skip */ }
    }, 400);
  }
  const queue = [];
  let pumping = false;
  let thumbR = null, thumbScene = null, thumbCam = null, thumbShadow = null;
  const canvases = {builder: makeCanvas(), item: makeCanvas(), map: makeCanvas()};
  const stages = {};
  let mapCtl = null, wipeCtl = null;
  let lastItem = null, lastMapPickup = false, mapProgress = {p: 0, status: "Received"};
  let sharedTex = {};

  function makeCanvas(){ const c = document.createElement("canvas"); c.className = "gl"; return c; }
  const sleep = ms => new Promise(r => setTimeout(r, ms));

  /* --- loading --- */
  function loadScript(src){
    return new Promise(res => {
      const s = document.createElement("script");
      const timer = setTimeout(() => { s.remove(); res(false); }, 7000);
      s.src = src; s.async = true;
      s.onload = () => { clearTimeout(timer); res(!!window.THREE); };
      s.onerror = () => { clearTimeout(timer); s.remove(); res(false); };
      document.head.appendChild(s);
    });
  }
  async function init(){
    try{
      const test = document.createElement("canvas");
      if (!(test.getContext("webgl") || test.getContext("experimental-webgl"))) throw new Error("WebGL not supported");
      if (!window.THREE){ for (const src of CDNS){ if (await loadScript(src)) break; } }
      if (!window.THREE) throw new Error("three.js could not be loaded");
      T = window.THREE;
      setupThumbs();
      try { seaCtl = createSea(); } catch (e){ console.warn("sea background off", e); }
      return true;
    } catch (err){
      console.info("3D disabled:", err.message);
      failed = true; T = null;
      return false;
    }
  }
  function remount(){
    hydrate();
    if ($('[data-gl="builder"]')) mountBuilder();
    if ($('[data-gl="map"]')) mountMap(lastMapPickup);
    if (lastItem && !$("#item-sheet").classList.contains("hidden")) mountItem(lastItem.d, lastItem.sel);
  }

  /* --- small helpers --- */
  function rng(seed){ let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  // Cartoon look: 3-step toon shading + ink outlines (inverted hull)
  const INK_HEX = 0x20263b;
  let RAMP = null, INK = null;
  function toonRamp(){
    if (RAMP) return RAMP;
    const d = new Uint8Array([110, 110, 110, 255, 190, 190, 190, 255, 255, 255, 255, 255]);
    RAMP = new T.DataTexture(d, 3, 1, T.RGBAFormat);
    RAMP.minFilter = T.NearestFilter; RAMP.magFilter = T.NearestFilter;
    RAMP.generateMipmaps = false; RAMP.needsUpdate = true; RAMP.__keep = true;
    return RAMP;
  }
  function inkMat(){
    if (!INK){ INK = new T.MeshBasicMaterial({color: INK_HEX, side: T.BackSide}); INK.__keep = true; }
    return INK;
  }
  function mat(color, rough = 0.6, extra = {}){
    const e = Object.assign({}, extra); delete e.flatShading;
    return new T.MeshToonMaterial(Object.assign({color, gradientMap: toonRamp()}, e));
  }
  // Add an ink outline behind every solid mesh: a slightly larger back-face copy
  function addOutlines(root, t){
    const targets = [];
    root.traverse(o => {
      if (!o.isMesh || o.userData.isOutline || o.userData.outlined || o.userData.noOutline) return;
      const m = o.material;
      if (!m || Array.isArray(m) || m.transparent || m.side === T.DoubleSide || m.isMeshBasicMaterial) return;
      targets.push(o);
    });
    targets.forEach(m => {
      if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere();
      const bs = m.geometry.boundingSphere;
      const r = bs.radius * Math.max(m.scale.x, m.scale.y, m.scale.z);
      if (!(r > 0.12)) return;
      const f = 1 + Math.min(0.14, t / r);
      const o = new T.Mesh(m.geometry, inkMat());
      o.scale.setScalar(f);
      o.position.set(-bs.center.x * (f - 1), -bs.center.y * (f - 1), -bs.center.z * (f - 1));
      o.userData.isOutline = true;
      m.add(o);
      m.userData.outlined = true;
    });
  }
  function mesh(geo, color, rough, extra){ return new T.Mesh(geo, mat(color, rough, extra)); }
  function put(obj, x = 0, y = 0, z = 0){ obj.position.set(x, y, z); return obj; }
  const cyl = (rt, rb, h, s = 40, hs = 1, open = false, t0 = 0, tl = Math.PI * 2) => new T.CylinderGeometry(rt, rb, h, s, hs, open, t0, tl);
  const sph = (r, ws = 24, hs = 16) => new T.SphereGeometry(r, ws, hs);
  const box = (x, y, z) => new T.BoxGeometry(x, y, z);
  function lumpy(r, amp, detail, seed){
    const g = new T.IcosahedronGeometry(r, detail);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++){
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const n = Math.sin(x * 7.1 + seed) * Math.cos(y * 6.3 - seed) + Math.sin(z * 8.2 + seed * 0.7) * 0.6;
      const k = 1 + amp * n * 0.5;
      p.setXYZ(i, x * k, y * k, z * k);
    }
    g.computeVertexNormals();
    return g;
  }
  function capsule(r, len, color, rough = 0.6){
    const g = new T.Group();
    g.add(mesh(cyl(r, r, len, 16), color, rough));
    g.add(put(mesh(sph(r, 16, 10), color, rough), 0, len / 2, 0));
    g.add(put(mesh(sph(r, 16, 10), color, rough), 0, -len / 2, 0));
    return g;
  }
  function radialTexture(inner, outer){
    const c = document.createElement("canvas"); c.width = c.height = 128;
    const ctx = c.getContext("2d"), grd = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    grd.addColorStop(0, inner); grd.addColorStop(1, outer);
    ctx.fillStyle = grd; ctx.fillRect(0, 0, 128, 128);
    const tex = new T.CanvasTexture(c); tex.__keep = true;
    return tex;
  }
  function stripeTexture(){
    if (sharedTex.stripes) return sharedTex.stripes;
    const c = document.createElement("canvas"); c.width = 256; c.height = 64;
    const ctx = c.getContext("2d");
    for (let i = 0; i < 16; i++){ ctx.fillStyle = i % 2 ? "#ffffff" : "#ff6b8b"; ctx.fillRect(i * 16, 0, 16, 64); }
    const tex = new T.CanvasTexture(c); tex.__keep = true;
    sharedTex.stripes = tex;
    return tex;
  }
  function shadowMesh(){
    if (!sharedTex.shadow) sharedTex.shadow = radialTexture("rgba(40,30,10,0.42)", "rgba(40,30,10,0)");
    const m = new T.Mesh(new T.PlaneGeometry(2, 2), new T.MeshBasicMaterial({map: sharedTex.shadow, transparent: true, depthWrite: false}));
    m.rotation.x = -Math.PI / 2;
        return m;
  }
  function lights(scene){
    scene.add(new T.HemisphereLight(0xffffff, 0xcfe9f2, 0.7));
    const key = new T.DirectionalLight(0xffffff, 0.9); key.position.set(3, 6, 5); scene.add(key);
    const fill = new T.DirectionalLight(0xfff6d0, 0.25); fill.position.set(-5, 2, 2); scene.add(fill);
  }
  function dispose(obj){
    obj.traverse(o => {
      if (o.geometry) o.geometry.dispose();
      if (o.material){
        (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => {
          if (m.__keep) return;
          if (m.map && !m.map.__keep) m.map.dispose();
          m.dispose();
        });
      }
    });
  }
  const easeOutBack = k => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(k - 1, 3) + c1 * Math.pow(k - 1, 2); };

  /* --- food models --- */
  const BUN = {brioche: 0xd8893a, sesame: 0xe6a24e, potato: 0xf0c47c};
  const SAUCE = {house: 0xef9a5c, bbq: 0x6b2a17, garlic: 0xf4ecd6, spicy: 0xe2572c};

  function burgerCfg(v, sel){
    if (v === "build" && sel){
      return {bun: sel.bun?.[0] || "brioche", patty: sel.patty?.[0] || "beef", patties: Number(sel.patties?.[0] || 1), cheese: Number(sel.cheese?.[0] ?? 1), top: new Set(sel.toppings || []), sauce: sel.sauce?.[0] || "house"};
    }
    return {
      beef: {bun: "sesame", patty: "beef", patties: 1, cheese: 1, top: new Set(["lettuce", "tomato", "onion", "pickles"]), sauce: "house"},
      double: {bun: "sesame", patty: "beef", patties: 2, cheese: 2, top: new Set(["lettuce", "pickles", "onion"]), sauce: "house"},
      smoky: {bun: "brioche", patty: "beef", patties: 1, cheese: 1, top: new Set(["bacon", "onion", "lettuce"]), sauce: "bbq"},
      chicken: {bun: "brioche", patty: "chicken", patties: 1, cheese: 0, top: new Set(["lettuce", "tomato"]), sauce: "garlic"},
      build: {bun: "brioche", patty: "beef", patties: 1, cheese: 1, top: new Set(["lettuce", "tomato", "pickles"]), sauce: "house"}
    }[v] || null;
  }

  function makeBurger(v, sel){
    const cfg = burgerCfg(v, sel) || burgerCfg("beef");
    const g = new T.Group(), layers = [];
    let y = 0;
    const push = (obj, h) => { obj.position.y += y + h / 2; obj.userData.baseY = obj.position.y; g.add(obj); layers.push(obj); y += h; };
    const R = rng(11);

    push(mesh(cyl(1.42, 1.32, 0.42), BUN[cfg.bun], 0.55), 0.42);

    for (let i = 0; i < cfg.patties; i++){
      if (cfg.patty === "chicken"){
        const geo = cyl(1.56, 1.48, 0.44, 36, 3);
        const p = geo.attributes.position;
        for (let k = 0; k < p.count; k++){
          const x = p.getX(k), yy = p.getY(k), z = p.getZ(k);
          const n = 1 + 0.06 * Math.sin(x * 9 + z * 7) * Math.cos(z * 8 - x * 5);
          p.setXYZ(k, x * n, yy + 0.04 * Math.sin(x * 11) * Math.cos(z * 9), z * n);
        }
        geo.computeVertexNormals();
        push(mesh(geo, 0xd2892f, 1), 0.44);
      } else {
        const geo = cyl(1.52, 1.52, 0.36, 40, 2);
        const p = geo.attributes.position;
        for (let k = 0; k < p.count; k++){
          const x = p.getX(k), yy = p.getY(k), z = p.getZ(k);
          const n = 1 + 0.03 * Math.sin(x * 7 + z * 5) * Math.cos(z * 6 - x * 3);
          p.setXYZ(k, x * n, yy + 0.02 * Math.sin(x * 9) * Math.cos(z * 8), z * n);
        }
        geo.computeVertexNormals();
        push(mesh(geo, 0x5c2e17, 0.95), 0.36);
      }
      const slices = cfg.cheese === 2 && cfg.patties === 1 ? 2 : (cfg.cheese >= 1 && i === 0) || (cfg.cheese === 2 && i === 1) ? 1 : 0;
      for (let s = 0; s < slices; s++){
        const cg = new T.BoxGeometry(3.05, 0.06, 3.05, 16, 1, 16);
        const p = cg.attributes.position;
        for (let k = 0; k < p.count; k++){ const x = p.getX(k), z = p.getZ(k), r = Math.hypot(x, z); if (r > 1.45) p.setY(k, p.getY(k) - (r - 1.45) * 0.55); }
        cg.computeVertexNormals();
        const c = mesh(cg, 0xf6b928, 0.4);
        c.rotation.y = Math.PI / 4 + s * 0.4;
        push(c, 0.06);
      }
    }
    if (cfg.top.has("bacon")){
      const bg = new T.Group();
      for (let s = 0; s < 2; s++){
        const geo = new T.BoxGeometry(2.7, 0.06, 0.42, 24, 1, 1);
        const p = geo.attributes.position;
        for (let k = 0; k < p.count; k++) p.setY(k, p.getY(k) + Math.sin(p.getX(k) * 4 + s) * 0.06);
        geo.computeVertexNormals();
        const m = mesh(geo, 0xa4402c, 0.7); m.position.z = s ? 0.35 : -0.3; m.rotation.y = s ? 0.35 : -0.25; bg.add(m);
      }
      push(bg, 0.12);
    }
    if (cfg.top.has("onion")){
      const og = new T.Group();
      [[-0.5, 0.2], [0.45, -0.35], [0.2, 0.6]].forEach(([x, z]) => { const t = mesh(new T.TorusGeometry(0.42, 0.06, 8, 28), 0xe7cfe8, 0.5); t.rotation.x = Math.PI / 2; og.add(put(t, x, 0, z)); });
      push(og, 0.1);
    }
    if (cfg.top.has("pickles")){
      const pg = new T.Group();
      [[-0.6, -0.2], [0.5, 0.4], [0.1, -0.7], [0.7, -0.4]].forEach(([x, z]) => pg.add(put(mesh(cyl(0.3, 0.3, 0.05, 20), 0x7da24a, 0.5), x, 0, z)));
      push(pg, 0.06);
    }
    if (cfg.top.has("jalapeno")){
      const jg = new T.Group();
      for (let k = 0; k < 6; k++){ const t = mesh(new T.TorusGeometry(0.16, 0.06, 8, 18), 0x3c8a35, 0.5); t.rotation.x = Math.PI / 2; jg.add(put(t, Math.cos(k) * 0.9, 0, Math.sin(k * 1.7) * 0.9)); }
      push(jg, 0.1);
    }
    if (cfg.top.has("tomato")){
      const tg = new T.Group();
      [[-0.55, 0.25], [0.6, -0.3], [0.1, 0.75]].forEach(([x, z]) => tg.add(put(mesh(cyl(0.62, 0.62, 0.13, 32), 0xd9352a, 0.35), x, 0, z)));
      push(tg, 0.13);
    }
    if (cfg.top.has("lettuce")){
      const geo = new T.CircleGeometry(1.8, 120);
      const p = geo.attributes.position;
      for (let k = 0; k < p.count; k++){
        const x = p.getX(k), yy = p.getY(k), r = Math.hypot(x, yy), a = Math.atan2(yy, x), f = r / 1.8;
        const grow = 1 + 0.05 * Math.sin(a * 9);
        p.setXYZ(k, x * grow, yy * grow, (Math.sin(a * 14) * 0.09 + Math.sin(a * 5) * 0.04) * f);
      }
      geo.computeVertexNormals();
      const l = mesh(geo, 0x6cc24a, 0.55, {side: T.DoubleSide});
      l.rotation.x = -Math.PI / 2;
      push(l, 0.12);
    }
    if (cfg.sauce && cfg.sauce !== "none"){
      const sg = new T.Group();
      sg.add(mesh(cyl(1.4, 1.4, 0.05, 40), SAUCE[cfg.sauce], 0.25));
      for (let k = 0; k < 6; k++){ const a = k * 1.05 + R(); const d = mesh(sph(0.11, 12, 8), SAUCE[cfg.sauce], 0.25); d.scale.set(1, 1.6, 1); sg.add(put(d, Math.cos(a) * 1.38, -0.08, Math.sin(a) * 1.38)); }
      push(sg, 0.05);
    }
    // top bun
    const top = new T.Group();
    const bunMat = mat(BUN[cfg.bun], cfg.bun === "brioche" ? 0.38 : 0.55);
    const baseB = new T.Mesh(cyl(1.5, 1.46, 0.2), bunMat); baseB.position.y = 0.1; top.add(baseB);
    const dome = new T.Mesh(new T.SphereGeometry(1.5, 40, 24, 0, Math.PI * 2, 0, Math.PI / 2), bunMat); dome.scale.y = 0.7; dome.position.y = 0.2; top.add(dome);
    if (cfg.bun === "sesame"){
      const sg = sph(1, 8, 6), sm = mat(0xfff4dc, 0.5);
      for (let k = 0; k < 34; k++){
        const polar = 0.15 + R() * 1.05, az = R() * Math.PI * 2;
        const s = new T.Mesh(sg, sm);
        s.position.set(Math.sin(polar) * Math.cos(az) * 1.52, 0.2 + Math.cos(polar) * 1.52 * 0.7, Math.sin(polar) * Math.sin(az) * 1.52);
        s.scale.set(0.07, 0.035, 0.035);
        s.lookAt(s.position.x * 2, s.position.y * 2, s.position.z * 2);
        top.add(s);
      }
    }
    top.children.forEach(c => { c.position.y -= 0.625; });
    push(top, 1.25);
    return {group: g, layers};
  }

  function makeFries(v){
    const g = new T.Group(), R = rng(5);
    if (v === "hash"){
      const sleeve = mesh(cyl(0.9, 0.9, 0.9, 4, 1, true), 0xf4efe4, 0.7, {side: T.DoubleSide}); sleeve.rotation.y = Math.PI / 4; sleeve.scale.set(1, 1, 0.45); g.add(sleeve);
      for (let i = 0; i < 3; i++){ const h = mesh(lumpy(0.5, 0.12, 2, i), 0xd9a24a, 0.9); h.scale.set(1.3, 0.35, 0.9); g.add(put(h, (i - 1) * 0.15, 0.35 + i * 0.18, (i - 1) * 0.05)); }
      return g;
    }
    const carton = mesh(cyl(0.8, 0.58, 1.1, 4, 1, true), 0xe0412f, 0.55, {side: T.DoubleSide}); carton.rotation.y = Math.PI / 4; g.add(carton);
    const band = mesh(cyl(0.74, 0.68, 0.2, 4, 1, true), 0xf6c344, 0.5, {side: T.DoubleSide}); band.rotation.y = Math.PI / 4; band.position.y = -0.05; band.scale.setScalar(1.015); g.add(band);
    const fm = mat(0xf5c542, 0.7), fg = box(0.12, 1.25, 0.12);
    for (let i = 0; i < 18; i++){
      const f = new T.Mesh(fg, fm);
      f.position.set((R() - 0.5) * 0.75, 0.35 + R() * 0.35, (R() - 0.5) * 0.75);
      f.rotation.set((R() - 0.5) * 0.4, R() * 2, (R() - 0.5) * 0.4);
      g.add(f);
    }
    if (v === "loaded"){
      for (let i = 0; i < 6; i++){ const c = mesh(sph(0.2, 16, 10), 0xf2a51f, 0.3); c.scale.set(1.4, 0.5, 1.2); g.add(put(c, (R() - 0.5) * 0.6, 1.05 + R() * 0.15, (R() - 0.5) * 0.6)); }
      for (let i = 0; i < 10; i++) g.add(put(mesh(box(0.06, 0.03, 0.06), 0x3f8f3a, 0.6), (R() - 0.5) * 0.7, 1.15 + R() * 0.1, (R() - 0.5) * 0.7));
    }
    return g;
  }

  function makeRings(){
    const g = new T.Group();
    [[0, 0, 0, 1.2], [0.45, 0.32, 0.25, 0.9], [-0.35, 0.55, -0.2, 1.5]].forEach(([x, y, z, rx], i) => {
      const t = mesh(new T.TorusGeometry(0.55, 0.2, 16, 40), i % 2 ? 0xd59a45 : 0xc9853a, 0.9);
      t.rotation.set(rx, i * 0.6, 0.3); g.add(put(t, x, y, z));
    });
    return g;
  }

  function makePizza(v){
    const g = new T.Group(), R = rng(9);
    g.add(put(mesh(cyl(1.85, 1.85, 0.12, 48), 0xb98252, 0.8), 0, -0.14, 0));
    g.add(mesh(cyl(1.62, 1.6, 0.16, 64), 0xe0a454, 0.75));
    g.add(put(mesh(cyl(1.46, 1.46, 0.03, 64), 0xc8372a, 0.5), 0, 0.09, 0));
    g.add(put(mesh(cyl(1.42, 1.42, 0.04, 64), 0xf6d06a, 0.45), 0, 0.11, 0));
    const spots = [];
    for (let i = 0; i < 12; i++){ const a = i * 2.4 + R() * 0.4, r = 0.35 + (i % 3) * 0.38; spots.push([Math.cos(a) * r, Math.sin(a) * r]); }
    if (v === "pepperoni"){
      spots.forEach(([x, z]) => g.add(put(mesh(cyl(0.2, 0.2, 0.04, 24), 0xb5291f, 0.45), x, 0.15, z)));
    } else if (v === "margherita"){
      spots.slice(0, 7).forEach(([x, z]) => { const m = mesh(sph(0.22, 16, 10), 0xfbf6ea, 0.5); m.scale.set(1, 0.3, 1); g.add(put(m, x, 0.14, z)); });
      spots.slice(5).forEach(([x, z]) => { const b = mesh(sph(0.13, 12, 8), 0x3e8f3a, 0.5); b.scale.set(1, 0.18, 0.6); b.rotation.y = x * 3; g.add(put(b, x * 0.8 + 0.2, 0.16, z * 0.8)); });
    } else if (v === "bbq"){
      spots.forEach(([x, z], i) => g.add(put(mesh(lumpy(0.13, 0.3, 1, i), 0x9b5a2b, 0.8), x, 0.17, z)));
      spots.slice(0, 6).forEach(([x, z]) => { const t = mesh(new T.TorusGeometry(0.14, 0.035, 6, 18), 0x8f3a7a, 0.5); t.rotation.x = Math.PI / 2; g.add(put(t, z * 0.9, 0.15, x * 0.9)); });
    } else {
      spots.forEach(([x, z], i) => { const m = mesh(sph(0.2, 16, 10), i % 2 ? 0xfbf3df : 0xf2b04a, 0.45); m.scale.set(1, 0.28, 1); g.add(put(m, x, 0.14, z)); });
    }
    return g;
  }

  function makeBread(v){
    const g = new T.Group(), R = rng(3);
    g.add(put(mesh(box(2.2, 0.03, 1.6), 0xf4efe4, 0.8), 0, -0.18, 0));
    for (let i = 0; i < 5; i++){
      const s = capsule(0.17, 1.4, v === "cinnamon" ? 0xc0763a : 0xdfa458, 0.75);
      s.rotation.z = Math.PI / 2; s.rotation.y = (R() - 0.5) * 0.15;
      g.add(put(s, 0, 0, (i - 2) * 0.32));
      for (let k = 0; k < 6; k++) g.add(put(mesh(box(0.05, 0.03, 0.05), v === "cinnamon" ? 0xfdf8ee : 0x4d8f3a, 0.6), (R() - 0.5) * 1.3, 0.16, (i - 2) * 0.32 + (R() - 0.5) * 0.1));
    }
    return g;
  }

  function makeBucket(){
    const g = new T.Group(), R = rng(4);
    const b = new T.Mesh(cyl(1.0, 0.75, 1.3, 40, 1, true), new T.MeshToonMaterial({map: stripeTexture(), gradientMap: toonRamp(), side: T.DoubleSide}));
    g.add(b);
    g.add(put(mesh(cyl(0.75, 0.75, 0.04, 32), 0xffffff, 0.6), 0, -0.65, 0));
    const rim = mesh(new T.TorusGeometry(1.0, 0.05, 8, 48), 0xffffff, 0.5); rim.rotation.x = Math.PI / 2; g.add(put(rim, 0, 0.65, 0));
    [[0, 0.85, 0], [-0.45, 0.72, 0.3], [0.45, 0.74, -0.2], [0.2, 0.7, 0.5], [-0.3, 0.75, -0.45], [0.55, 0.68, 0.35]].forEach(([x, y, z], i) => {
      const p = mesh(lumpy(0.4, 0.22, 1, i * 3), i % 2 ? 0xc9802f : 0xd38f3b, 0.95);
      p.scale.set(1, 0.85, 1.15); p.rotation.set(R(), R() * 3, R());
      g.add(put(p, x, y, z));
    });
    const bone = new T.Group();
    bone.add(mesh(cyl(0.06, 0.06, 0.5, 10), 0xf4efe4, 0.5));
    bone.add(put(mesh(sph(0.1, 10, 8), 0xf4efe4, 0.5), 0, 0.27, 0));
    bone.rotation.z = -0.7; g.add(put(bone, 0.25, 1.15, 0.05));
    return g;
  }

  function makeNuggets(){
    const g = new T.Group();
    g.add(put(mesh(box(1.9, 0.3, 1.3), 0xe0412f, 0.55), 0, -0.15, 0));
    g.add(put(mesh(box(1.7, 0.05, 1.1), 0xf4efe4, 0.7), 0, 0.02, 0));
    [[-0.5, -0.2], [0.05, -0.25], [0.55, -0.15], [-0.3, 0.25], [0.3, 0.25]].forEach(([x, z], i) => {
      const n = mesh(lumpy(0.3, 0.25, 1, i * 5), 0xd79a45, 0.95); n.scale.set(1.25, 0.6, 0.95); n.rotation.y = i;
      g.add(put(n, x, 0.18, z));
    });
    const cup = new T.Group();
    cup.add(mesh(cyl(0.28, 0.22, 0.26, 24), 0xffffff, 0.5));
    cup.add(put(mesh(cyl(0.25, 0.25, 0.02, 24), 0xc8372a, 0.3), 0, 0.12, 0));
    g.add(put(cup, 1.25, 0.0, 0.35));
    return g;
  }

  function makeWings(){
    const g = new T.Group();
    g.add(put(mesh(cyl(1.5, 1.4, 0.08, 48), 0xffffff, 0.4), 0, -0.25, 0));
    [[-0.5, 0.1, 0.4], [0.45, -0.3, -0.3], [0.5, 0.45, 2.1], [-0.4, -0.45, 1.2]].forEach(([x, z, ry], i) => {
      const w = new T.Group();
      const meat = mesh(lumpy(0.34, 0.2, 1, i * 7), 0xb5562a, 0.55); meat.scale.set(1, 0.85, 1.5); w.add(meat);
      w.add(put(mesh(cyl(0.06, 0.06, 0.4, 10), 0xf4efe4, 0.5), 0, 0, 0.6)).children[1].rotation.x = Math.PI / 2;
      w.rotation.y = ry; g.add(put(w, x, 0.05, z));
    });
    return g;
  }

  function cupBase(color, rTop = 0.6, rBot = 0.45, h = 1.4){
    const g = new T.Group();
    g.add(mesh(cyl(rTop, rBot, h, 40), color, 0.45));
    return g;
  }
  function straw(color, h = 1.3){ const s = mesh(cyl(0.05, 0.05, h, 10), color, 0.4); s.rotation.z = -0.22; return s; }

  function makeShake(v){
    const col = {strawberry: 0xf49ac1, chocolate: 0x7b4a2e, vanilla: 0xf6e5c2}[v] || 0xf6e5c2;
    const g = cupBase(col, 0.62, 0.45, 1.5);
    g.add(put(mesh(cyl(0.66, 0.64, 0.1, 40), 0xffffff, 0.4), 0, 0.72, 0));
    [[0, 0.95, 0, 0.5], [0.05, 1.28, 0, 0.36], [0, 1.52, 0.02, 0.22]].forEach(([x, y, z, r]) => g.add(put(mesh(sph(r, 24, 16), 0xfffaf0, 0.6), x, y, z)));
    g.add(put(mesh(sph(0.13, 16, 10), 0xc8102e, 0.25), 0.04, 1.78, 0.02));
    g.add(put(straw(0xe0412f, 1.5), 0.25, 1.35, -0.1));
    return g;
  }
  function makeCoffee(){
    const g = cupBase(0xf7f2ea, 0.58, 0.44, 1.3);
    g.add(put(mesh(cyl(0.56, 0.5, 0.45, 40), 0xb88a5a, 0.8), 0, -0.05, 0)).children[1].scale.setScalar(1.03);
    g.add(put(mesh(cyl(0.64, 0.64, 0.1, 40), 0xffffff, 0.4), 0, 0.7, 0));
    g.add(put(mesh(cyl(0.48, 0.58, 0.14, 40), 0xffffff, 0.4), 0, 0.82, 0));
    g.add(put(mesh(sph(0.12, 16, 10), 0x0e4b3a, 0.5), 0, -0.05, 0.56)).children[4].scale.set(1, 1, 0.2);
    return g;
  }
  function makeIced(v){
    const g = new T.Group();
    const [bot, top] = {caramel: [0x9b6535, 0xe8d2b0], matcha: [0x7fb24f, 0xedf1dc], coffee: [0x5e3a22, 0xd9bf99]}[v] || [0x5e3a22, 0xd9bf99];
    g.add(put(mesh(cyl(0.52, 0.42, 0.62, 32), bot, 0.4), 0, -0.4, 0));
    g.add(put(mesh(cyl(0.57, 0.52, 0.62, 32), top, 0.4), 0, 0.22, 0));
    for (let i = 0; i < 4; i++){ const c = mesh(box(0.26, 0.26, 0.26), 0xffffff, 0.1, {transparent: true, opacity: 0.55}); c.rotation.set(i, i * 2, 0); g.add(put(c, Math.cos(i * 1.6) * 0.25, 0.35 + (i % 2) * 0.15, Math.sin(i * 1.6) * 0.25)); }
    g.add(mesh(cyl(0.62, 0.46, 1.5, 40, 1, true), 0xffffff, 0.1, {transparent: true, opacity: 0.28, side: T.DoubleSide, depthWrite: false}));
    const lid = mesh(new T.SphereGeometry(0.63, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2), 0xffffff, 0.1, {transparent: true, opacity: 0.3, depthWrite: false}); lid.scale.y = 0.45;
    g.add(put(lid, 0, 0.75, 0));
    g.add(put(straw(0x2f8a4f, 1.6), 0.2, 1.0, 0));
    return g;
  }
  function makeSoda(v){
    const col = {cola: 0xd93a2b, lemon: 0xf2cf3c, tea: 0xc98a3c, orange: 0xf39a2f}[v] || 0xd93a2b;
    const g = cupBase(0xfdfbf7, 0.6, 0.45, 1.4);
    const band = mesh(cyl(0.575, 0.51, 0.5, 40), col, 0.45); band.scale.setScalar(1.025); g.add(put(band, 0, 0.0, 0));
    g.add(put(mesh(cyl(0.66, 0.66, 0.1, 40), 0xffffff, 0.4), 0, 0.72, 0));
    g.add(put(mesh(cyl(0.2, 0.25, 0.08, 24), 0xffffff, 0.4), 0, 0.8, 0));
    g.add(put(straw(col, 1.2), 0.12, 1.15, 0));
    return g;
  }
  function makeDonut(v){
    const g = new T.Group(), R = rng(13);
    const glaze = {glazed: 0xf6deb0, chocolate: 0x5b321e, pink: 0xf28db2}[v] || 0xf6deb0;
    const d = new T.Group();
    d.add(mesh(new T.TorusGeometry(0.62, 0.3, 24, 48), 0xdca15f, 0.75));
    const icing = mesh(new T.TorusGeometry(0.62, 0.315, 24, 48), glaze, v === "glazed" ? 0.25 : 0.35);
    icing.scale.set(1, 1, 0.62); icing.position.z = 0.1; d.add(icing);
    if (v !== "glazed"){
      const cols = [0xffffff, 0xf6c344, 0x4fb3a5, 0xe0412f, 0x7fc4e8];
      for (let i = 0; i < 28; i++){
        const a = R() * Math.PI * 2, off = (R() - 0.5) * 0.36, r = 0.62 + off;
        const s = mesh(cyl(0.018, 0.018, 0.11, 6), cols[i % cols.length], 0.4);
        s.rotation.set(Math.PI / 2, 0, R() * 3); s.rotation.x += (R() - 0.5);
        d.add(put(s, Math.cos(a) * r, Math.sin(a) * r, 0.1 + 0.62 * Math.sqrt(Math.max(0, 0.1 - off * off)) + 0.06));
      }
    }
    d.rotation.x = -Math.PI / 2;
    g.add(d);
    return g;
  }
  function makeCookie(){
    const g = new T.Group(), R = rng(21);
    const geo = cyl(1, 1, 0.22, 40, 1);
    const p = geo.attributes.position;
    for (let k = 0; k < p.count; k++){ const x = p.getX(k), z = p.getZ(k), a = Math.atan2(z, x); const n = 1 + 0.04 * Math.sin(a * 7) + 0.03 * Math.sin(a * 13); p.setX(k, x * n); p.setZ(k, z * n); }
    geo.computeVertexNormals();
    g.add(mesh(geo, 0xd59a55, 0.85));
    for (let i = 0; i < 10; i++){ const a = R() * 6.28, r = R() * 0.8; const c = mesh(box(0.15, 0.08, 0.13), 0x4a2a17, 0.6); c.rotation.y = R() * 3; g.add(put(c, Math.cos(a) * r, 0.12, Math.sin(a) * r)); }
    return g;
  }
  function makeMuffin(){
    const g = new T.Group(), R = rng(8);
    g.add(mesh(cyl(0.68, 0.5, 0.62, 20), 0x9fc9e8, 0.7, {flatShading: true}));
    const top = mesh(lumpy(0.78, 0.08, 2, 2), 0xc98a4a, 0.9); top.scale.set(1, 0.62, 1); g.add(put(top, 0, 0.42, 0));
    for (let i = 0; i < 8; i++){ const a = R() * 6.28, polar = 0.3 + R() * 0.9; g.add(put(mesh(sph(0.09, 12, 8), 0x3a3f8f, 0.4), Math.sin(polar) * Math.cos(a) * 0.76, 0.42 + Math.cos(polar) * 0.76 * 0.62, Math.sin(polar) * Math.sin(a) * 0.76)); }
    return g;
  }
  function makeCake(v){
    const g = new T.Group();
    g.add(put(mesh(cyl(1.35, 1.3, 0.08, 48), 0xffffff, 0.4), 0, -0.34, 0));
    if (v === "pie"){
      const pie = mesh(lumpy(0.8, 0.06, 2, 4), 0xdda35d, 0.75); pie.scale.set(1.15, 0.38, 0.8); g.add(pie);
      for (let i = 0; i < 3; i++) g.add(put(mesh(box(0.42, 0.03, 0.05), 0x8a5a2a, 0.7), (i - 1) * 0.35, 0.3, 0));
      return g;
    }
    g.add(put(mesh(box(1.4, 0.55, 1.4), 0x5a3420, 0.85), 0, 0, 0));
    g.add(put(mesh(sph(0.45, 24, 16), 0xfaf3e3, 0.6), 0.05, 0.55, 0));
    const drip = mesh(new T.TorusGeometry(0.3, 0.05, 8, 24), 0x3d2214, 0.3); drip.rotation.x = Math.PI / 2; g.add(put(drip, 0.05, 0.72, 0));
    return g;
  }
  function makeSundae(v){
    const g = new T.Group(), R = rng(6);
    if (v === "tiramisu"){
      const cols = [0x5a3622, 0xf3e3c3, 0x5a3622, 0xf3e3c3];
      cols.forEach((c, i) => g.add(put(mesh(cyl(0.6 - i * 0.02, 0.62 - i * 0.02, 0.28, 32), c, 0.7), 0, -0.4 + i * 0.28, 0)));
      g.add(put(mesh(cyl(0.56, 0.56, 0.03, 32), 0x6b3f22, 0.9), 0, 0.15, 0));
      g.add(put(mesh(cyl(0.68, 0.66, 1.25, 32, 1, true), 0xffffff, 0.1, {transparent: true, opacity: 0.25, side: T.DoubleSide, depthWrite: false}), 0, -0.05, 0));
      return g;
    }
    g.add(mesh(cyl(0.75, 0.48, 0.75, 40), 0xffffff, 0.4));
    if (v === "berry"){
      const y = mesh(sph(0.72, 32, 16), 0xfdfaf2, 0.6); y.scale.y = 0.5; g.add(put(y, 0, 0.38, 0));
      for (let i = 0; i < 12; i++){ const a = R() * 6.28, r = R() * 0.5; g.add(put(mesh(sph(i % 2 ? 0.1 : 0.12, 12, 8), i % 2 ? 0x3a3f8f : 0xc8243a, 0.35), Math.cos(a) * r, 0.62 + R() * 0.05, Math.sin(a) * r)); }
      return g;
    }
    g.add(put(mesh(sph(0.5, 24, 16), 0xfaf1dc, 0.6), -0.15, 0.55, 0));
    g.add(put(mesh(sph(0.42, 24, 16), 0xfaf1dc, 0.6), 0.25, 0.65, 0.1));
    const sauce = mesh(new T.SphereGeometry(0.47, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2.4), 0x4a2614, 0.25); g.add(put(sauce, 0.25, 0.68, 0.1));
    g.add(put(mesh(sph(0.12, 16, 10), 0xc8102e, 0.25), 0.25, 1.15, 0.12));
    return g;
  }
  function makeSushi(v){
    const g = new T.Group();
    g.add(put(mesh(box(2.8, 0.15, 1.3), 0xc79a62, 0.8), 0, -0.3, 0));
    const fill = v === "shrimp" ? 0xe58a3c : 0xf27e4f;
    [-0.85, 0, 0.85].forEach((x, i) => {
      const r = new T.Group();
      r.add(mesh(cyl(0.42, 0.42, 0.45, 32), 0x1d2a22, 0.6));
      r.add(mesh(cyl(0.38, 0.38, 0.47, 32), 0xfbfaf3, 0.8));
      r.add(put(mesh(cyl(0.15, 0.15, 0.48, 16), fill, 0.4), -0.05, 0, 0));
      r.add(put(mesh(cyl(0.08, 0.08, 0.48, 12), 0x7cb342, 0.5), 0.13, 0, 0.05));
      if (i === 1){ const top = mesh(box(0.75, 0.08, 0.42), fill, 0.35); top.rotation.y = 0.3; r.add(put(top, 0, 0.28, 0)); }
      g.add(put(r, x, 0, 0));
    });
    return g;
  }
  function bowlShell(){
    const g = new T.Group();
    g.add(mesh(new T.SphereGeometry(1.1, 40, 20, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), 0xfbf8f2, 0.45, {side: T.DoubleSide}));
    const rim = mesh(new T.TorusGeometry(1.1, 0.05, 8, 48), 0xfbf8f2, 0.45); rim.rotation.x = Math.PI / 2; g.add(rim);
    return g;
  }
  function makePasta(){
    const g = bowlShell(), R = rng(17);
    for (let i = 0; i < 16; i++){
      const t = mesh(new T.TorusGeometry(0.3 + R() * 0.25, 0.055, 8, 40, Math.PI * 1.6), 0xf3d68c, 0.55);
      t.rotation.set(R() * 3, R() * 3, R() * 3);
      g.add(put(t, (R() - 0.5) * 0.9, 0.05 + R() * 0.25, (R() - 0.5) * 0.9));
    }
    for (let i = 0; i < 5; i++){ const m = mesh(new T.SphereGeometry(0.14, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), 0x9a7b5c, 0.7); g.add(put(m, (R() - 0.5) * 0.8, 0.32, (R() - 0.5) * 0.8)); }
    for (let i = 0; i < 14; i++) g.add(put(mesh(box(0.05, 0.02, 0.05), 0x3f8f3a, 0.6), (R() - 0.5) * 0.9, 0.42, (R() - 0.5) * 0.9));
    return g;
  }
  function makeBowl(v){
    const g = bowlShell(), R = rng(29);
    if (v === "edamame"){
      for (let i = 0; i < 12; i++){ const p = capsule(0.09, 0.4, 0x7cc04f, 0.55); p.rotation.set(Math.PI / 2, R() * 3, R()); g.add(put(p, (R() - 0.5) * 1.1, 0.05 + R() * 0.15, (R() - 0.5) * 1.1)); }
      return g;
    }
    if (v === "slaw"){
      const cols = [0xf3f0e6, 0x8b3a7a, 0xf3f0e6, 0xef8a35];
      for (let i = 0; i < 46; i++){ const s = mesh(box(0.5, 0.03, 0.04), cols[i % 4], 0.6); s.rotation.set(R(), R() * 3, R()); g.add(put(s, (R() - 0.5) * 1.2, 0.02 + R() * 0.22, (R() - 0.5) * 1.2)); }
      return g;
    }
    for (let i = 0; i < 11; i++){ const l = mesh(sph(0.32, 16, 10), i % 2 ? 0x6cbf4a : 0x4fa83c, 0.6); l.scale.set(1, 0.3, 1); g.add(put(l, (R() - 0.5) * 1.1, 0.06 + R() * 0.08, (R() - 0.5) * 1.1)); }
    const av = new T.Group();
    const half = mesh(sph(0.32, 24, 16), 0xb9d66a, 0.5); half.scale.set(1, 0.45, 1.4); av.add(half);
    av.add(put(mesh(sph(0.11, 16, 10), 0x6b4423, 0.4), 0, 0.12, 0));
    g.add(put(av, 0.3, 0.25, -0.1));
    for (let i = 0; i < 4; i++) g.add(put(mesh(sph(0.13, 16, 10), 0xd9352a, 0.3), -0.35 + (i % 2) * 0.2, 0.26, 0.35 - i * 0.12));
    for (let i = 0; i < 18; i++) g.add(put(mesh(sph(0.035, 6, 4), 0xe9d9b0, 0.8), (R() - 0.5) * 0.8, 0.27, (R() - 0.5) * 0.8));
    return g;
  }
  function makeSub(v){
    const g = new T.Group();
    const bread = 0xe3b06a;
    const bottom = mesh(cyl(0.45, 0.45, 2.8, 24, 1, false, 0, Math.PI), bread, 0.7); bottom.rotation.z = -Math.PI / 2; g.add(bottom);
    const lettuce = new T.BoxGeometry(2.7, 0.07, 0.86, 30, 1, 4);
    const lp = lettuce.attributes.position; for (let k = 0; k < lp.count; k++) lp.setY(k, lp.getY(k) + Math.sin(lp.getX(k) * 8) * 0.03 * Math.abs(lp.getZ(k) * 2));
    lettuce.computeVertexNormals();
    g.add(put(mesh(lettuce, 0x6cc24a, 0.6), 0, 0.05, 0));
    const filling = v === "teriyaki" ? 0x8a4a1f : v === "veggie" ? 0x9cc76a : 0xd8746f;
    if (v === "teriyaki"){ for (let i = 0; i < 9; i++) g.add(put(mesh(lumpy(0.13, 0.3, 1, i), filling, 0.5), -1.1 + i * 0.28, 0.15, (i % 2 - 0.5) * 0.3)); }
    else g.add(put(mesh(box(2.6, 0.08, 0.8), filling, 0.6), 0, 0.12, 0));
    for (let i = 0; i < 5; i++) g.add(put(mesh(cyl(0.22, 0.22, 0.05, 20), v === "veggie" ? 0x7fb24f : 0xd9352a, 0.4), -1 + i * 0.5, 0.2, 0.15 * (i % 2 ? 1 : -1)));
    const top = mesh(cyl(0.45, 0.45, 2.8, 24, 1, false, 0, Math.PI), bread, 0.6); top.rotation.z = Math.PI / 2; g.add(put(top, 0, 0.27, 0));
    return g;
  }
  function onGround(key, size, x, z, ry = 0){
    const o = buildModel(key, null, size);
    o.wrap.position.set(x, -o.bottom, z); o.wrap.rotation.y = ry;
    return o.wrap;
  }
  function makeCombo(v){
    const g = new T.Group();
    if (v === "bucket"){ g.add(onGround("bucket", 2.1, -0.4, 0)); g.add(onGround("soda:cola", 1.5, 1.3, -0.3)); return g; }
    if (v === "pizza"){
      g.add(put(mesh(box(2.7, 0.25, 2.7), 0xc9a173, 0.8), 0, 0.125, 0));
      const p = onGround("pizza:pepperoni", 2.4, 0, 0); p.position.y += 0.25; g.add(p);
      g.add(onGround("soda:cola", 1.4, 1.7, -0.9));
      return g;
    }
    if (v === "coffee"){ g.add(onGround("coffee:hot", 1.7, -0.55, 0)); g.add(onGround("muffin", 1.2, 0.75, 0.35)); return g; }
    if (v === "donut"){
      g.add(put(mesh(box(2.4, 0.3, 1.7), 0xc9a173, 0.8), 0, 0.15, 0));
      ["glazed", "chocolate", "pink"].forEach((k, i) => { const d = onGround("donut:" + k, 0.95, -0.75 + i * 0.75, (i % 2 ? 0.25 : -0.25)); d.position.y += 0.3; d.rotation.x = 0.15; g.add(d); });
      return g;
    }
    g.add(onGround("burger:beef", 1.6, 0, 0.35));
    g.add(onGround("fries:plain", 1.35, -1.35, -0.45, 0.3));
    g.add(onGround("soda:cola", 1.45, 1.35, -0.55));
    return g;
  }

  const MODELS = {
    burger: makeBurger, fries: makeFries, rings: makeRings, pizza: makePizza, bread: makeBread, bucket: makeBucket,
    nuggets: makeNuggets, wings: makeWings, shake: makeShake, coffee: makeCoffee, iced: makeIced, soda: makeSoda,
    donut: makeDonut, cookie: makeCookie, muffin: makeMuffin, cake: makeCake, sundae: makeSundae, sushi: makeSushi,
    pasta: makePasta, bowl: makeBowl, sub: makeSub, combo: makeCombo
  };

  // Build a model, centre it and scale it to fit `fit` units
  function buildModel(key, sel, fit = 2.6){
    const [kind, v] = String(key).split(":");
    const out = (MODELS[kind] || MODELS.burger)(v, sel);
    const group = out.isObject3D ? out : out.group;
    const layers = out.isObject3D ? null : out.layers;
    const wrap = new T.Group(); wrap.add(group);
    const bb = new T.Box3().setFromObject(group), size = new T.Vector3(), c = new T.Vector3();
    bb.getSize(size); bb.getCenter(c);
    const s = fit / Math.max(size.x, size.y, size.z, 0.001);
    group.position.set(-c.x, -c.y, -c.z);
    wrap.scale.setScalar(s);
    addOutlines(group, 0.045 / s);
    return {wrap, layers, scale: s, bottom: -size.y * s / 2, radius: Math.max(size.x, size.z) * s / 2};
  }

  /* --- thumbnails --- */
  const THUMB = 384;
  function setupThumbs(){
    const c = document.createElement("canvas");
    thumbR = new T.WebGLRenderer({canvas: c, antialias: true, alpha: true, preserveDrawingBuffer: true});
    thumbR.setPixelRatio(1);
    thumbR.setSize(THUMB, THUMB, false);
    thumbR.setClearColor(0x000000, 0);
    thumbScene = new T.Scene();
    lights(thumbScene);
    thumbCam = new T.PerspectiveCamera(30, 1, 0.1, 50);
    thumbCam.position.set(0, 2.7, 6.3);
    thumbCam.lookAt(0, -0.1, 0);
    thumbShadow = shadowMesh();
    thumbScene.add(thumbShadow);
  }
  function renderThumb(key){
    const o = buildModel(key, null, 2.6);
    o.wrap.rotation.y = -0.55;
    thumbScene.add(o.wrap);
    thumbShadow.position.y = o.bottom + 0.01;
    thumbShadow.scale.setScalar(o.radius * 1.25);
    thumbR.render(thumbScene, thumbCam);
    let url = thumbR.domElement.toDataURL("image/webp", 0.85);
    if (!url.startsWith("data:image/webp")) url = thumbR.domElement.toDataURL("image/png");
    thumbScene.remove(o.wrap);
    dispose(o.wrap);
    return url;
  }
  function applyThumb(key, url){
    $$(`img.thumb[data-model="${key}"]`).forEach(img => { if (!img.dataset.done){ img.src = url; img.dataset.done = "1"; img.classList.add("ready"); } });
  }
  function pump(){
    if (pumping || !queue.length) return;
    pumping = true;
    requestAnimationFrame(function step(){
      const t0 = performance.now();
      while (queue.length && performance.now() - t0 < 14){
        const key = queue.shift();
        if (cache.has(key)){ applyThumb(key, cache.get(key)); continue; }
        try { const url = renderThumb(key); cache.set(key, url); applyThumb(key, url); saveThumbs(); }
        catch (err){ console.warn("thumb failed", key, err); cache.set(key, ""); $$(`img.thumb[data-model="${key}"]`).forEach(fallbackImg); }
      }
      if (queue.length) requestAnimationFrame(step); else pumping = false;
    });
  }
  function fallbackImg(img){
    img.dataset.done = "1";
    const fb = img.dataset.fallback;
    if (fb){ img.src = fb; img.classList.add("ready", "photo"); } else img.classList.add("broken");
  }
  function hydrate(){
    $$("img.thumb[data-model]").forEach(img => {
      if (img.dataset.done) return;
      const key = img.dataset.model;
      const url = cache.get(key);
      if (url && !T){ img.src = url; img.dataset.done = "1"; img.classList.add("ready"); return; }
      if (failed){ fallbackImg(img); return; }
      if (!T) return;
      if (url){ img.src = url; img.dataset.done = "1"; img.classList.add("ready"); }
      else if (url === ""){ fallbackImg(img); }
      else if (!queue.includes(key)) queue.push(key);
    });
    pump();
  }

  /* --- interactive stages (home builder + item sheet) --- */
  function createStage(canvas, {spin = 0.35, cam = [0, 2.3, 6.8], fit = 2.6} = {}){
    const r = new T.WebGLRenderer({canvas, antialias: true, alpha: true});
    r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    r.setClearColor(0x000000, 0);
    const scene = new T.Scene(); lights(scene);
    const camera = new T.PerspectiveCamera(30, 1, 0.1, 60);
    camera.position.set(cam[0], cam[1], cam[2]); camera.lookAt(0, -0.1, 0);
    const shadow = shadowMesh(); scene.add(shadow);
    const pivot = new T.Group(); scene.add(pivot);
    const st = {obj: null, rot: -0.6, vel: 0, drag: false, lastX: 0, explode: 0, explodeT: 0, dropAt: -1, pendingDrop: false, bounce: 0, scrollRot: 0, visible: false, active: false, raf: 0, last: 0, fit};

    canvas.style.touchAction = "pan-y";
    canvas.addEventListener("pointerdown", e => { st.drag = true; st.lastX = e.clientX; canvas.classList.add("grab"); try{ canvas.setPointerCapture(e.pointerId); }catch{} kick(); });
    canvas.addEventListener("pointermove", e => { if (!st.drag) return; const dx = e.clientX - st.lastX; st.lastX = e.clientX; st.rot += dx * 0.012; st.vel = dx * 0.012; });
    const end = () => { st.drag = false; canvas.classList.remove("grab"); };
    canvas.addEventListener("pointerup", end);
    canvas.addEventListener("pointercancel", end);
    canvas.addEventListener("pointerenter", e => { if (e.pointerType === "mouse"){ st.explodeT = 1; kick(); } });
    canvas.addEventListener("pointerleave", () => { st.explodeT = 0; end(); kick(); });

    if ("IntersectionObserver" in window){
      new IntersectionObserver(([e]) => {
        st.visible = e.isIntersecting;
        if (st.visible && st.pendingDrop && !REDUCED){ st.dropAt = performance.now(); st.pendingDrop = false; }
        kick();
      }, {threshold: 0.25}).observe(canvas);
    } else st.visible = true;
    if ("ResizeObserver" in window) new ResizeObserver(resize).observe(canvas);
    document.addEventListener("visibilitychange", kick);

    function resize(){
      const w = canvas.clientWidth, h = canvas.clientHeight;
      if (!w || !h) return;
      r.setSize(w, h, false);
      camera.aspect = w / h;
      camera.position.z = cam[2] / Math.min(1, Math.pow(camera.aspect, 0.8));
      camera.lookAt(0, -0.1, 0);
      camera.updateProjectionMatrix();
      kick();
    }
    function setModel(obj, opts = {}){
      if (st.obj){ pivot.remove(st.obj.wrap); dispose(st.obj.wrap); }
      st.obj = obj; pivot.add(obj.wrap);
      shadow.position.y = obj.bottom + 0.01;
      shadow.scale.setScalar(obj.radius * 1.3);
      if (opts.drop) st.pendingDrop = true;
      if (opts.bounce) st.bounce = 1;
      if (opts.drop && st.visible && !REDUCED){ st.dropAt = performance.now(); st.pendingDrop = false; }
      resize(); kick();
    }
    function kick(){
      if (st.raf || !st.active || !st.visible || document.hidden) return;
      st.last = performance.now();
      st.raf = requestAnimationFrame(frame);
    }
    function frame(now){
      st.raf = 0;
      const dt = Math.min(0.05, (now - st.last) / 1000 || 0.016); st.last = now;
      if (!st.drag){ st.vel *= Math.pow(0.04, dt); st.rot += st.vel + (REDUCED ? 0 : dt * spin); }
      pivot.rotation.y = st.rot + st.scrollRot;
      st.explode += (st.explodeT - st.explode) * Math.min(1, dt * 7);
      st.bounce *= Math.pow(0.015, dt);
      const b = Math.sin(now * 0.025) * st.bounce * 0.07;
      pivot.scale.set(1 + b, 1 - b, 1 + b);
      const L = st.obj?.layers;
      if (L){
        const s = st.obj.scale, n = L.length;
        L.forEach((m, i) => {
          let y = m.userData.baseY + (i - (n - 1) / 2) * st.explode * 0.3 / s;
          if (st.dropAt >= 0){
            const k = clamp((now - st.dropAt - i * 85) / 520, 0, 1);
            y += (1 - easeOutBack(k)) * 3.2 / s;
          }
          m.position.y = y;
        });
        if (st.dropAt >= 0 && now - st.dropAt > n * 85 + 600) st.dropAt = -1;
      }
      r.render(scene, camera);
      if (st.active && st.visible && !document.hidden) st.raf = requestAnimationFrame(frame);
    }
    return {
      st, setModel, resize, kick,
      start(){ st.active = true; kick(); },
      stop(){ st.active = false; if (st.raf){ cancelAnimationFrame(st.raf); st.raf = 0; } }
    };
  }

  function place(name){
    const slot = $(`[data-gl="${name}"]`);
    if (!slot) return null;
    if (canvases[name].parentElement !== slot) slot.appendChild(canvases[name]);
    slot.parentElement.classList.add("has-gl");
    return slot;
  }

  function mountBuilder(){
    if (!T) return;
    if (!place("builder")) return;
    try{
      if (!stages.builder) stages.builder = createStage(canvases.builder, {spin: 0.3, cam: [0, 2.2, 7.2], fit: 2.7});
      stages.builder.setModel(buildModel("burger:build", HB.sel, 2.7), {drop: true});
      stages.builder.start();
    } catch (err){ console.warn(err); canvases.builder.parentElement?.parentElement.classList.remove("has-gl"); }
  }
  function updateBuilder(sel){
    if (!T || !stages.builder) return;
    stages.builder.setModel(buildModel("burger:build", sel, 2.7), {bounce: true});
  }
  function mountItem(d, sel){
    lastItem = {d, sel};
    if (!T) return;
    if (!place("item")) return;
    try{
      if (!stages.item) stages.item = createStage(canvases.item, {spin: 0.45, cam: [0, 2.3, 6.6], fit: 2.6});
      stages.item.setModel(buildModel(dishInfo(d).model, sel, 2.6), {drop: d.builder});
      stages.item.start();
    } catch (err){ console.warn(err); }
  }
  function updateItem(d, sel){
    lastItem = {d, sel};
    if (!T || !stages.item) return;
    stages.item.setModel(buildModel(dishInfo(d).model, sel, 2.6), {bounce: true});
  }
  function stopItem(){ stages.item?.stop(); }

  function onScroll(){
    const s = stages.builder;
    if (!s || current.name !== "home") return;
    const rect = canvases.builder.getBoundingClientRect();
    const p = clamp(1 - (rect.top + rect.height / 2) / window.innerHeight, -0.5, 1.5);
    s.st.scrollRot = p * 1.6;
    s.kick();
  }

  /* --- delivery map --- */
  function createMap(canvas){
    const r = new T.WebGLRenderer({canvas, antialias: true, alpha: true});
    r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    r.setClearColor(0x000000, 0);
    const scene = new T.Scene(); lights(scene);
    const camera = new T.PerspectiveCamera(34, 1, 0.1, 100);
    const R = rng(42);

    const ground = mesh(new T.PlaneGeometry(22, 16), 0xf6e3a1, 1); ground.userData.noOutline = true; ground.rotation.x = -Math.PI / 2; scene.add(ground);
    const roadMat = mat(0xfff3c4, 1);
    [-3, 0, 3].forEach(z => scene.add(put(new T.Mesh(box(22, 0.02, 0.8), roadMat), 0, 0.01, z)));
    [-6, -2, 2, 6].forEach(x => scene.add(put(new T.Mesh(box(0.8, 0.021, 16), roadMat), x, 0.011, 0)));
    const bCols = [0xff6b8b, 0xfff56d, 0x8ce052, 0xb9f0ff, 0xffb36b, 0xd7c2ff];
    const xs = [-8.2, -4, 0, 4, 8.2], zs = [-5.3, -1.5, 1.5, 5.3];
    xs.forEach((x, i) => zs.forEach((z, j) => {
      if ((i + j) % 5 === 2){
        scene.add(put(mesh(box(2.6, 0.06, 2.2), 0x9fe0c0, 1), x, 0.03, z));
        for (let t = 0; t < 4; t++){ const kelp = capsule(0.12, 0.9 + R() * 0.8, 0x3fae5a, 0.8); scene.add(put(kelp, x + (R() - 0.5) * 1.8, 0.7, z + (R() - 0.5) * 1.4)); }
        return;
      }
      for (let k = 0; k < 2; k++){
        const h = 0.4 + R() * 1.4;
        scene.add(put(mesh(box(1.1, h, 1.6), bCols[(i * 3 + j + k) % bCols.length], 0.9), x + (k ? 0.65 : -0.65), h / 2, z));
      }
    }));

    const pts = [[-7, -3], [-2, -3], [-2, 0], [2, 0], [2, 3], [7, 3]].map(([x, z]) => new T.Vector3(x, 0.06, z));
    const curve = new T.CatmullRomCurve3(pts, false, "catmullrom", 0.15);
    const SEG = 220, RAD = 8;
    const routeBg = new T.Mesh(new T.TubeGeometry(curve, SEG, 0.09, RAD, false), mat(0xe6c97c, 0.8));
    const routeFg = new T.Mesh(new T.TubeGeometry(curve, SEG, 0.13, RAD, false), mat(0xff6b8b, 0.5));
    routeBg.userData.noOutline = routeFg.userData.noOutline = true;
    scene.add(routeBg, routeFg);

    function pin(color){
      const g = new T.Group();
      g.add(put(mesh(cyl(0.06, 0.06, 0.9, 10), color, 0.5), 0, 0.45, 0));
      g.add(put(mesh(sph(0.38, 24, 16), color, 0.4), 0, 1.1, 0));
      g.add(put(mesh(sph(0.16, 16, 10), 0xffffff, 0.4), 0, 1.1, 0.3));
      return g;
    }
    const store = pin(0x8ce052); store.position.copy(pts[0]); scene.add(store);
    const home = pin(0xff6b8b); home.position.copy(pts[pts.length - 1]); scene.add(home);
    const pulse = mesh(new T.TorusGeometry(0.6, 0.06, 8, 40), 0xffffff, 0.5, {transparent: true, opacity: 0.8});
    pulse.rotation.x = Math.PI / 2; pulse.position.copy(pts[pts.length - 1]); scene.add(pulse);

    const scooter = new T.Group();
    scooter.add(put(mesh(box(0.7, 0.22, 0.28), 0xfff56d, 0.5), 0, 0.32, 0));
    scooter.add(put(mesh(box(0.42, 0.42, 0.42), 0xff6b8b, 0.6), -0.22, 0.65, 0));
    scooter.add(put(mesh(sph(0.15, 16, 10), 0x8ce052, 0.5), 0.12, 0.72, 0));
    [-0.28, 0.28].forEach(x => { const w = mesh(cyl(0.15, 0.15, 0.1, 18), 0x2a2a2a, 0.8); w.rotation.x = Math.PI / 2; scooter.add(put(w, x, 0.15, 0)); });
    const holder = new T.Group(); holder.add(scooter); scene.add(holder);
    addOutlines(scene, 0.035);

    const st = {p: 0, target: 0, pickup: false, active: false, visible: true, raf: 0, last: 0, t: 0};
    if ("IntersectionObserver" in window) new IntersectionObserver(([e]) => { st.visible = e.isIntersecting; kick(); }).observe(canvas);
    if ("ResizeObserver" in window) new ResizeObserver(resize).observe(canvas);

    function resize(){
      const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return;
      r.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); kick();
    }
    function kick(){ if (st.raf || !st.active || !st.visible || document.hidden) return; st.last = performance.now(); st.raf = requestAnimationFrame(frame); }
    function frame(now){
      st.raf = 0;
      const dt = Math.min(0.05, (now - st.last) / 1000 || 0.016); st.last = now; st.t += dt;
      st.p += (st.target - st.p) * Math.min(1, dt * 2.5);
      const u = clamp(st.p, 0.0001, 0.9999);
      const pos = curve.getPointAt(u), tan = curve.getTangentAt(u);
      holder.position.copy(pos);
      holder.rotation.y = Math.atan2(-tan.z, tan.x);
      scooter.position.y = REDUCED ? 0 : Math.abs(Math.sin(st.t * 9)) * 0.04;
      routeFg.geometry.setDrawRange(0, Math.floor(SEG * st.p) * RAD * 6);
      const k = (st.t * 0.8) % 1;
      pulse.scale.setScalar(1 + k * 1.4); pulse.material.opacity = 0.8 * (1 - k);
      const focus = st.pickup ? pts[0] : new T.Vector3().copy(pos).multiplyScalar(0.35);
      const sway = REDUCED ? 0 : Math.sin(st.t * 0.25) * 1.2;
      camera.position.set(focus.x + sway, st.pickup ? 7 : 11, focus.z + (st.pickup ? 7 : 10));
      camera.lookAt(focus.x, 0, focus.z);
      r.render(scene, camera);
      if (st.active && st.visible && !document.hidden) st.raf = requestAnimationFrame(frame);
    }
    document.addEventListener("visibilitychange", kick);
    return {
      setPickup(v){ st.pickup = v; holder.visible = !v; routeBg.visible = !v; routeFg.visible = !v; pulse.position.copy(v ? pts[0] : pts[pts.length - 1]); home.visible = !v; },
      setProgress(p){ st.target = p; kick(); },
      jump(p){ st.p = p; st.target = p; },
      start(){ st.active = true; resize(); kick(); },
      stop(){ st.active = false; }
    };
  }
  function mountMap(pickup){
    lastMapPickup = pickup;
    if (!T) return;
    if (!place("map")) return;
    try{
      if (!mapCtl) mapCtl = createMap(canvases.map);
      mapCtl.setPickup(pickup);
      mapCtl.jump(mapProgress.p);
      mapCtl.start();
    } catch (err){ console.warn(err); canvases.map.parentElement?.parentElement.classList.remove("has-gl"); }
  }
  function setMapProgress(p, status){ mapProgress = {p, status}; mapCtl?.setProgress(p); }

  /* --- page transition: rising translucent soap bubbles (shader) --- */
  function createWipe(){
    const canvas = $("#wipe-gl");
    const r = new T.WebGLRenderer({canvas, alpha: true, antialias: false, premultipliedAlpha: false});
    r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    r.setClearColor(0x000000, 0);
    const scene = new T.Scene(), cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const uniforms = {
      uCover: {value: 0}, uReveal: {value: 0}, uTime: {value: 0}, uAspect: {value: 1},
      uFill: {value: new T.Color(0x1592c9)}, uInk: {value: new T.Color(0x20263b)}, uTint: {value: new T.Color(0xfff56d)}
    };
    const material = new T.ShaderMaterial({
      uniforms, transparent: true, depthTest: false, depthWrite: false,
      vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",
      fragmentShader: `
        uniform float uCover; uniform float uReveal; uniform float uTime; uniform float uAspect;
        uniform vec3 uFill; uniform vec3 uInk; uniform vec3 uTint; varying vec2 vUv;
        float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        void main(){
          float y = vUv.y;
          float g = clamp((uCover * 1.6 - y) / 0.6, 0.0, 1.0);
          float rv = clamp((uReveal * 1.6 - y) / 0.6, 0.0, 1.0);
          float dens = g * (1.0 - rv);
          vec4 col = vec4(uFill, smoothstep(0.6, 0.97, dens));
          for (int L = 0; L < 3; L++){
            float fl = float(L);
            float scale = 3.5 + fl * 3.0;
            vec2 p = vec2(vUv.x * uAspect, vUv.y) * scale;
            p.y -= uTime * (1.3 + fl * 0.6);
            p.x += sin(p.y * 0.9 + fl * 2.1 + uTime * 1.5) * 0.12;
            vec2 id = floor(p);
            vec2 f = fract(p) - 0.5;
            float rnd = h(id + fl * 13.1);
            if (rnd < 0.2) continue;
            vec2 off = (vec2(h(id + 3.7 + fl), h(id + 9.2 - fl)) - 0.5) * 0.22;
            float r = dens * (0.2 + 0.16 * rnd);
            float d = length(f - off);
            if (r > 0.02 && d < r){
              float edge = r - d;
              vec4 b = vec4(mix(vec3(0.88, 0.98, 1.0), uTint, 0.18 * rnd), 0.32);
              if (edge < 0.08) b = vec4(1.0, 1.0, 1.0, 0.7);
              if (edge < 0.03) b = vec4(uInk, 0.95);
              vec2 hp = f - off - vec2(-0.38, 0.38) * r;
              if (length(hp) < r * 0.2) b = vec4(1.0, 1.0, 1.0, 0.95);
              col.rgb = mix(col.rgb, b.rgb, b.a);
              col.a = max(col.a, b.a);
            }
          }
          if (col.a < 0.01) discard;
          gl_FragColor = col;
        }`
    });
    scene.add(new T.Mesh(new T.PlaneGeometry(2, 2), material));
    let busy = false;
    function run(swap){
      if (busy){ swap(); return; }
      busy = true;
      r.setSize(window.innerWidth, window.innerHeight, false);
      uniforms.uAspect.value = window.innerWidth / Math.max(1, window.innerHeight);
      canvas.classList.add("on");
      const t0 = performance.now(), COVER = 480, REVEAL = 620;
      let swapped = false;
      const step = now => {
        const t = now - t0;
        uniforms.uTime.value = t / 1000;
        if (t < COVER){ const k = t / COVER; uniforms.uCover.value = k * k; uniforms.uReveal.value = 0; }
        else {
          if (!swapped){ swapped = true; uniforms.uCover.value = 1; try { swap(); } catch (e){ console.error(e); } }
          const k = clamp((t - COVER) / REVEAL, 0, 1);
          uniforms.uReveal.value = 1 - Math.pow(1 - k, 2);
        }
        r.render(scene, cam);
        if (t < COVER + REVEAL) requestAnimationFrame(step);
        else { canvas.classList.remove("on"); busy = false; }
      };
      requestAnimationFrame(step);
    }
    function size(){
      r.setSize(window.innerWidth, window.innerHeight, false);
      uniforms.uAspect.value = window.innerWidth / Math.max(1, window.innerHeight);
      canvas.classList.add("on");
    }
    // bubbles rise until they fill the screen, then call done()
    function cover(done){
      if (busy){ done(); return; }
      busy = true; size();
      const t0 = performance.now(), COVER = 480;
      const step = now => {
        const t = now - t0, k = clamp(t / COVER, 0, 1);
        uniforms.uTime.value = t / 1000; uniforms.uCover.value = k * k; uniforms.uReveal.value = 0;
        r.render(scene, cam);
        if (k < 1) requestAnimationFrame(step); else { busy = false; done(); }
      };
      requestAnimationFrame(step);
    }
    // starts fully covered, bubbles drift up and clear the new page
    function reveal(onFirstFrame){
      busy = true; size();
      const t0 = performance.now(), REVEAL = 620;
      let first = true;
      const step = now => {
        const t = now - t0, k = clamp(t / REVEAL, 0, 1);
        uniforms.uTime.value = 0.48 + t / 1000; uniforms.uCover.value = 1; uniforms.uReveal.value = 1 - Math.pow(1 - k, 2);
        r.render(scene, cam);
        if (first){ first = false; onFirstFrame && onFirstFrame(); }
        if (k < 1) requestAnimationFrame(step); else { canvas.classList.remove("on"); busy = false; }
      };
      requestAnimationFrame(step);
    }
    function hide(){ canvas.classList.remove("on"); busy = false; }
    return {run, cover, reveal, hide};
  }

  /* --- underwater background: caustic light, soft rays, small rising bubbles --- */
  let seaCtl = null;
  function createSea(){
    const canvas = $("#sea-gl");
    if (!canvas) return null;
    const r = new T.WebGLRenderer({canvas, alpha: false, antialias: false});
    r.setPixelRatio(0.5);
    const scene = new T.Scene(), cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const uniforms = {uTime: {value: 0}, uAspect: {value: 1}, uTop: {value: new T.Color(0x45cdf3)}, uBot: {value: new T.Color(0x1bb1e7)}};
    const material = new T.ShaderMaterial({
      uniforms, depthTest: false, depthWrite: false,
      vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",
      fragmentShader: `
        uniform float uTime; uniform float uAspect; uniform vec3 uTop; uniform vec3 uBot; varying vec2 vUv;
        float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        void main(){
          vec2 p = vec2(vUv.x * uAspect, vUv.y);
          vec3 col = mix(uBot, uTop, smoothstep(0.0, 1.0, vUv.y));
          float t = uTime * 0.35;
          vec2 q = p * 3.2;
          float w = sin(q.x * 2.0 + sin(q.y * 1.5 + t) * 1.6 + t) * sin(q.y * 2.3 + sin(q.x * 1.3 - t) * 1.6 - t * 0.8);
          col += vec3(1.0) * 0.09 * (1.0 - smoothstep(0.0, 0.09, abs(w))) * (0.35 + 0.65 * vUv.y);
          float ray = sin(p.x * 5.0 + sin(uTime * 0.15) * 2.0) * 0.5 + 0.5;
          col += vec3(1.0) * 0.05 * ray * smoothstep(0.35, 1.0, vUv.y);
          vec2 b = p * 9.0;
          b.y -= uTime * 0.55;
          vec2 id = floor(b);
          vec2 f = fract(b) - 0.5;
          float rn = h(id);
          if (rn > 0.84){
            vec2 o = (vec2(h(id + 1.3), h(id + 2.7)) - 0.5) * 0.4;
            o.x += sin(uTime + rn * 6.0) * 0.08;
            float d = length(f - o);
            float rr = 0.07 + 0.08 * h(id + 5.1);
            float ring = smoothstep(rr - 0.05, rr - 0.03, d) - smoothstep(rr - 0.015, rr, d);
            col = mix(col, vec3(1.0), clamp(ring, 0.0, 1.0) * 0.5);
          }
          gl_FragColor = vec4(col, 1.0);
        }`
    });
    scene.add(new T.Mesh(new T.PlaneGeometry(2, 2), material));
    let raf = 0, skip = false;
    const t0 = performance.now();
    function resize(){ r.setSize(window.innerWidth, window.innerHeight, false); uniforms.uAspect.value = window.innerWidth / Math.max(1, window.innerHeight); draw(); }
    function draw(){ uniforms.uTime.value = (performance.now() - t0) / 1000; r.render(scene, cam); }
    function loop(){ raf = 0; if (document.hidden) return; skip = !skip; if (!skip) draw(); raf = requestAnimationFrame(loop); }
    function start(){ if (!raf && !REDUCED && !document.hidden) raf = requestAnimationFrame(loop); }
    window.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", start);
    resize();
    canvas.classList.add("on");
    start();
    return {start};
  }


  // Leaving the page: cover the screen, then run go() (which changes location)
  function leave(go){
    if (REDUCED){ go(); return; }
    try { sessionStorage.setItem("akelny_wipe", "1"); } catch (e){}
    if (!T){ document.documentElement.classList.add("leaving"); setTimeout(go, 230); return; }
    try { if (!wipeCtl) wipeCtl = createWipe(); wipeCtl.cover(go); }
    catch (err){ console.warn(err); go(); }
  }
  // Arriving on a page that was covered by leave(): bubble reveal
  function arrive(){
    const root = document.documentElement;
    if (!root.classList.contains("arriving")) return;
    if (REDUCED || !T){ uncoverPage(); return; }
    try { if (!wipeCtl) wipeCtl = createWipe(); wipeCtl.reveal(() => root.classList.remove("arriving")); }
    catch (err){ console.warn(err); uncoverPage(); }
  }
  function resetTransition(){ document.documentElement.classList.remove("leaving", "arriving"); wipeCtl?.hide(); }

  return {
    init, remount, hydrate, leave, arrive, resetTransition,
    thumbIfReady: key => cache.get(key) || null,
    mountBuilder, updateBuilder, mountItem, updateItem, stopItem,
    mountMap, setMapProgress, onScroll,
    get ready(){ return !!T; }, get failed(){ return failed; }
  };
})();
