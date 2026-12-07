/* Nanas Flowers gallery: a rotating ring that cycles through every photo, a grid of all photos, and a full-size viewer.
   To add photos: name them gallery-63.jpg, gallery-64.jpg, ... upload them, and add their [width, height] to the end of DIMS. */
(function(){
  const DIMS = [[747,1000],[749,1000],[750,1000],[749,1000],[1000,1000],[1000,1000],[1000,1000],[1000,1000],[1000,1000],[1000,1000],[1000,1000],[1000,1000],[1000,1000],[1000,1000],[1000,1000],[1000,1000],[1000,1000],[1000,1000],[1000,1000],[1000,1000],[1000,1000],[1000,1000],[1000,1000],[1000,1000],[1000,1000],[1000,1000],[1000,1000],[1000,1000],[1000,1000],[1000,1000],[1000,1000],[1000,1000],[1000,1000],[1000,1000],[1000,1000],[1000,1000],[1000,1000],[1000,1000],[1000,1000],[1000,1000],[1000,1000],[1000,1000],[1000,1000],[512,512],[512,512],[512,512],[512,512],[512,512],[512,512],[512,512],[512,512],[512,512],[512,512],[1000,1000],[1000,1000],[1000,1000],[1000,1000],[1000,1000],[1000,1000],[1000,1000],[750,1000],[750,1000]];
  const PHOTOS = DIMS.map((d, i) => ({ src: `gallery-${String(i+1).padStart(2,"0")}.jpg`, w: d[0], h: d[1] }));
  const N = PHOTOS.length;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const capOf = i => ((window.PHOTOS || [])[i] || {}).cap || "Arrangement";
  const altFor = i => `${capOf(i)} by Nanas Flowers, photo ${i+1} of ${N}`;

  /* ---------- grid ---------- */
  const grid = document.getElementById("g-grid");
  if(!grid) return;
  document.getElementById("g-count").textContent = N;
  grid.innerHTML = PHOTOS.map((p, i) =>
    `<button type="button" class="g-item" data-i="${i}" aria-label="Open photo ${i+1} of ${N}"><img src="${p.src}" alt="${altFor(i)}" loading="lazy" width="${p.w}" height="${p.h}"></button>`).join("");
  grid.addEventListener("click", e => { const b = e.target.closest(".g-item"); if(b) openLB(Number(b.dataset.i)); });

  /* ---------- lightbox ---------- */
  const lb = document.getElementById("lightbox"), lbImg = document.getElementById("lb-img"), lbCount = document.getElementById("lb-count");
  let cur = 0, lastFocus = null;
  function show(i){
    cur = (i + N) % N;
    const p = PHOTOS[cur];
    lbImg.src = p.src; lbImg.width = p.w; lbImg.height = p.h; lbImg.alt = altFor(cur);
    lbCount.textContent = `${capOf(cur)} · ${cur+1} / ${N}`;
    [cur+1, cur-1].forEach(k => { const im = new Image(); im.src = PHOTOS[(k+N)%N].src; });
  }
  function openLB(i){ lastFocus = document.activeElement; show(i); lb.hidden = false; document.body.classList.add("lb-open"); document.getElementById("lb-close").focus(); setPaused(true, "viewer"); }
  function closeLB(){ lb.hidden = true; document.body.classList.remove("lb-open"); if(lastFocus) lastFocus.focus(); setPaused(false, "viewer"); }
  document.getElementById("lb-close").addEventListener("click", closeLB);
  document.getElementById("lb-prev").addEventListener("click", () => show(cur-1));
  document.getElementById("lb-next").addEventListener("click", () => show(cur+1));
  lb.addEventListener("click", e => { if(e.target === lb) closeLB(); });
  document.addEventListener("keydown", e => {
    if(lb.hidden) return;
    if(e.key === "Escape") closeLB();
    else if(e.key === "ArrowRight") show(cur+1);
    else if(e.key === "ArrowLeft") show(cur-1);
    else if(e.key === "Tab"){ const f = [...lb.querySelectorAll("button")]; const a = f.indexOf(document.activeElement); if(e.shiftKey && a <= 0){ e.preventDefault(); f.at(-1).focus(); } else if(!e.shiftKey && a === f.length-1){ e.preventDefault(); f[0].focus(); } }
  });
  let sx = null;
  lb.addEventListener("touchstart", e => { sx = e.touches[0].clientX; }, {passive:true});
  lb.addEventListener("touchend", e => { if(sx === null) return; const dx = e.changedTouches[0].clientX - sx; if(Math.abs(dx) > 50) show(cur + (dx < 0 ? 1 : -1)); sx = null; });

  /* ---------- rotating ring ---------- */
  const stage = document.getElementById("ring-stage"), ring = document.getElementById("ring");
  const P = Math.min(N, innerWidth < 640 ? 12 : 18);     // panels on the ring
  const STEP = 360 / P;
  const panels = [];
  let next = P;                                           // next photo to load onto a panel that turns away
  for(let k = 0; k < P; k++){
    const el = document.createElement("button");
    el.type = "button"; el.className = "ring-panel"; el.tabIndex = -1; el.setAttribute("aria-hidden","true");
    const im = document.createElement("img"); im.alt = ""; im.decoding = "async";
    el.appendChild(im); ring.appendChild(el);
    panels.push({ el, im, base: k * STEP, photo: k, prevAng: null });
    setPhoto(panels[k], k);
  }
  function setPhoto(pn, i){ pn.photo = i % N; pn.im.src = PHOTOS[pn.photo].src; }
  function layout(){
    const pw = panels[0].el.offsetWidth || 180;
    const r = Math.round((pw / 2) / Math.tan(Math.PI / P) + pw * 0.18);
    panels.forEach(pn => { pn.el.style.transform = `rotateY(${pn.base}deg) translateZ(${r}px)`; });
    ring.style.setProperty("--r", r + "px");
  }
  layout(); addEventListener("resize", layout);

  let rot = 0, target = null, paused = reduce, reasons = new Set(reduce ? ["motion"] : []), visible = true, last = performance.now();
  const SPEED = 9; // degrees per second
  function setPaused(on, why){
    if(on) reasons.add(why); else reasons.delete(why);
    paused = reasons.size > 0;
    const t = document.getElementById("ring-toggle");
    const user = reasons.has("user") || reasons.has("motion");
    t.textContent = user ? "Play" : "Pause"; t.setAttribute("aria-pressed", String(user));
  }
  function norm(a){ return ((a % 360) + 360) % 360; }
  function update(){
    ring.style.transform = `translateZ(calc(var(--r) * -1)) rotateX(-6deg) rotateY(${rot}deg)`;
    for(const pn of panels){
      const ang = norm(pn.base + rot);             // 0 = facing the viewer, 180 = directly behind
      if(pn.prevAng !== null){
        const crossed = (pn.prevAng < 180 && ang >= 180 && ang - pn.prevAng < 90) || (pn.prevAng >= 180 && ang < 180 && pn.prevAng - ang < 90);
        if(crossed){                                // swap in a new photo while the panel is out of sight
          if(ang < 180){ setPhoto(pn, next); next = (next + 1) % N; }      // spinning forward
          else { setPhoto(pn, (pn.photo - P + N * 4) % N); }             // spun backward by a drag
        }
      }
      pn.prevAng = ang;
      const facing = Math.cos(ang * Math.PI / 180);
      pn.el.style.opacity = (0.35 + 0.65 * Math.max(0, facing)).toFixed(3);
    }
  }
  function frame(now){
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if(visible){
      if(target !== null){ const d = target - rot; rot += d * Math.min(1, dt * 8); if(Math.abs(d) < 0.05){ rot = target; target = null; } }
      else if(!paused && !dragging) rot -= SPEED * dt;
      update();
    }
    requestAnimationFrame(frame);
  }
  update(); requestAnimationFrame(frame);
  if("IntersectionObserver" in window) new IntersectionObserver(es => { visible = es[0].isIntersecting; }).observe(stage);

  document.getElementById("ring-toggle").addEventListener("click", () => {
    if(reasons.has("user") || reasons.has("motion")){ reasons.delete("motion"); setPaused(false, "user"); }
    else setPaused(true, "user");
  });
  const stepTo = dir => { const base = target ?? rot; target = Math.round(base / STEP) * STEP - dir * STEP; };
  document.getElementById("ring-next").addEventListener("click", () => stepTo(1));
  document.getElementById("ring-prev").addEventListener("click", () => stepTo(-1));
  stage.addEventListener("mouseenter", () => setPaused(true, "hover"));
  stage.addEventListener("mouseleave", () => setPaused(false, "hover"));

  /* drag to spin; a tap without dragging opens the photo */
  let dragging = false, startX = 0, startRot = 0, moved = 0;
  stage.addEventListener("pointerdown", e => { dragging = true; moved = 0; startX = e.clientX; startRot = rot; target = null; stage.setPointerCapture(e.pointerId); });
  stage.addEventListener("pointermove", e => { if(!dragging) return; const dx = e.clientX - startX; moved = Math.max(moved, Math.abs(dx)); rot = startRot + dx * 0.25; });
  stage.addEventListener("pointerup", e => {
    if(!dragging) return; dragging = false;
    if(moved < 6){
      const hit = document.elementsFromPoint(e.clientX, e.clientY).find(n => n.classList && n.classList.contains("ring-panel"));
      const pn = panels.find(p => p.el === hit);
      if(pn) openLB(pn.photo);
    }
  });
  stage.addEventListener("pointercancel", () => { dragging = false; });
})();
