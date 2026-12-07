/* Nanas Flowers rotating carousels. Each <div class="carousel" data-set="..."> fills itself from window.PHOTOS (photos.js).
   data-set: "all" or a section name (bouquets, vases, weddings, special, sympathy)
   data-interval: milliseconds between slides */
(function(){
  const ALL = window.PHOTOS || [];
  if(!ALL.length) return;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const src = p => `gallery-${String(p.n).padStart(2,"0")}.jpg`;
  const escTxt = s => String(s).replace(/[&<>"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));

  /* spread repeat shots of the same arrangement apart: first one of each, then second of each, ... */
  function spread(list){
    const groups = new Map();
    list.forEach(p => { if(!groups.has(p.cap)) groups.set(p.cap, []); groups.get(p.cap).push(p); });
    const out = [], gs = [...groups.values()];
    for(let round = 0; out.length < list.length; round++) gs.forEach(g => { if(g[round]) out.push(g[round]); });
    return out;
  }

  document.querySelectorAll(".carousel").forEach((root, ci) => {
    const set = root.dataset.set || "all";
    const pool = set === "all" ? ALL : ALL.filter(p => p.secs.includes(set));
    // lead with arrangements that belong mainly to this section
    const items = spread(set === "all" ? pool : [...pool.filter(p => p.secs[0] === set), ...pool.filter(p => p.secs[0] !== set)]);
    const N = items.length; if(!N) return;
    const viewport = root.querySelector(".car-viewport"), track = root.querySelector(".car-track");
    const countEl = root.querySelector(".car-count");
    const CLONES = Math.min(N, 4);
    const slideHTML = (p, k, clone) => `<figure class="car-slide"${clone ? ' aria-hidden="true"' : ""} data-k="${k}">
        <div class="car-img fit-${p.fit}"><img data-src="${src(p)}" alt="${clone ? "" : escTxt(p.cap) + " arrangement by Nanas Flowers"}" width="${p.w}" height="${p.h}" decoding="async"></div>
        <figcaption>${escTxt(p.cap)}</figcaption></figure>`;
    track.innerHTML = items.map((p, k) => slideHTML(p, k, false)).join("") + items.slice(0, CLONES).map((p, k) => slideHTML(p, k, true)).join("");
    const slides = [...track.children];
    let idx = 0, per = 1, step = 0, seen = !("IntersectionObserver" in window);

    function measure(){
      per = Math.max(1, Math.round(parseFloat(getComputedStyle(root).getPropertyValue("--per")) || 1));
      const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
      step = slides[0].getBoundingClientRect().width + gap;
      place(false);
    }
    function load(){
      for(let k = idx - 1; k <= idx + per + 1; k++){
        const s = slides[(k + slides.length) % slides.length], im = s && s.querySelector("img");
        if(im && !im.src) im.src = im.dataset.src;
      }
    }
    function place(animate){
      track.style.transition = animate && !reduce ? "" : "none";
      track.style.transform = `translateX(${-idx * step}px)`;
      if(!animate) track.offsetHeight;          // apply the jump before the next animated move
      track.style.transition = "";
      if(seen) load();
      if(countEl) countEl.textContent = `${(idx % N) + 1} / ${N}`;
      slides.forEach((s, k) => { const vis = k >= idx && k < idx + per; s.classList.toggle("is-on", vis); });
    }
    function go(dir){
      if(dir < 0 && idx === 0){ idx = N; place(false); }      // jump to the matching clone, then slide back
      idx += dir; place(true);
    }
    track.addEventListener("transitionend", e => { if(e.target === track && idx >= N){ idx -= N; place(false); } });

    root.querySelectorAll(".car-btn").forEach(b => b.addEventListener("click", () => { go(Number(b.dataset.dir)); restart(); }));

    /* swipe */
    let x0 = null;
    viewport.addEventListener("pointerdown", e => { x0 = e.clientX; });
    viewport.addEventListener("pointerup", e => { if(x0 === null) return; const dx = e.clientX - x0; x0 = null; if(Math.abs(dx) > 40){ go(dx < 0 ? 1 : -1); restart(); } });
    viewport.addEventListener("pointercancel", () => { x0 = null; });

    /* autoplay: pauses on hover, keyboard focus, when scrolled away, and for reduced motion */
    const interval = Number(root.dataset.interval) || 4000;
    let timer = null, hold = new Set(reduce ? ["motion"] : []);
    const tick = () => { if(!hold.size && !document.hidden) go(1); };
    function restart(){ clearInterval(timer); timer = setInterval(tick, interval); }
    const setHold = (k, on) => on ? hold.add(k) : hold.delete(k);
    root.addEventListener("mouseenter", () => setHold("hover", true));
    root.addEventListener("mouseleave", () => setHold("hover", false));
    root.addEventListener("focusin", () => setHold("focus", true));
    root.addEventListener("focusout", () => setHold("focus", false));
    if("IntersectionObserver" in window){
      setHold("away", true);
      new IntersectionObserver(es => { const on = es[0].isIntersecting; setHold("away", !on); if(on && !seen){ seen = true; load(); } }).observe(root);
    }
    measure(); addEventListener("resize", measure);
    setTimeout(restart, (ci % 3) * 700);    // stagger so carousels don't all move at once
  });
})();
