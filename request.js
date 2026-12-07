/* Nanas Flowers request form. Uses CATS, SITE, sendForm, esc, slug and toast from main.js. */
(function(){
  const form = $("#rq-form"); if(!form) return;

  const TYPES = ["Wraps","Vase Arrangements","Gift Bags","Novelties","Holidays","Funerals"];
  const TYPE_LABEL = { "Wraps":"Wrapped bouquet", "Vase Arrangements":"Vase arrangement", "Gift Bags":"Gift bag", "Novelties":"Novelty piece", "Holidays":"Holiday arrangement", "Funerals":"Sympathy & funeral" };
  const OCCASIONS = ["Birthday","Anniversary","Love & romance","Thank you","Congratulations","Get well","New baby","Sympathy","Just because","Holiday","Other"];
  const COLORS = [
    ["Bright & mixed","linear-gradient(135deg,#E8962E,#C8325A 50%,#3A7BC8)"],
    ["Soft pastels","linear-gradient(135deg,#F6D3CB,#E7E2F6 50%,#DDEFD8)"],
    ["Whites & greens","linear-gradient(135deg,#FFFFFF,#E9F0E2 55%,#7C9A6A)"],
    ["Pinks","linear-gradient(135deg,#F8C6D2,#E0567E)"],
    ["Reds & burgundy","linear-gradient(135deg,#C8202E,#5A1420)"],
    ["Warm sunset","linear-gradient(135deg,#F2C14E,#E8742E 55%,#C0392B)"],
    ["Blues & purples","linear-gradient(135deg,#A9C4F0,#6A5ACD 60%,#3B2F7A)"],
    ["Florist's choice","conic-gradient(#E8962E,#C8325A,#6A5ACD,#3A7BC8,#7C9A6A,#E8962E)"],
  ];
  const STYLES = ["Garden & loose","Classic & rounded","Modern & minimal","Wild & rustic","Florist's choice"];
  const STEP_NAMES = ["","The arrangement","Your style","Pickup or delivery","Card & contact","Review & send"];
  const N = 5;
  let step = 1;
  const err = $("#rq-err");

  const money = n => "$" + (Math.round(n*100)/100).toLocaleString(undefined,{minimumFractionDigits: n%1 ? 2 : 0});
  const priceOf = s => { const m = String(s||"").match(/\$(\d+(?:\.\d+)?)/); return m ? Number(m[1]) : (/free/i.test(s) ? 0 : null); };
  const cat = id => CATS.find(c => c.id === id);
  const fromPrice = c => Math.min(...c.items.map(i => priceOf(i[2])).filter(n => n !== null));

  /* ---------- build options ---------- */
  $("#rq-types").innerHTML = TYPES.map((id,i) => { const c = cat(id); return `<label class="opt"><input type="radio" name="rq-type" value="${esc(id)}" id="rqt-${i}"><span><img src="${THUMBS[id]}" alt="" loading="lazy" width="400" height="400"><b>${esc(TYPE_LABEL[id])}</b><small>from ${money(fromPrice(c))}</small></span></label>`; }).join("");
  $("#rq-occasion").innerHTML = OCCASIONS.map((o,i) => `<label><input type="radio" name="rq-occ" value="${esc(o)}" id="rqo-${i}"> ${esc(o)}</label>`).join("");
  $("#rq-colors").innerHTML = COLORS.map(([n,g],i) => `<label class="sw"><input type="checkbox" value="${esc(n)}" id="rqc-${i}"><span class="dot" style="background:${g}"></span><span>${esc(n)}</span></label>`).join("");
  $("#rq-style").innerHTML = STYLES.map((s,i) => `<label><input type="radio" name="rq-style" value="${esc(s)}" id="rqs-${i}"${i===STYLES.length-1?" checked":""}> ${esc(s)}</label>`).join("");
  $("#rq-addons").innerHTML = cat("Add-ons").items.map(([n,,p],i) => `<label><input type="checkbox" value="${esc(n)}" data-price="${priceOf(p)||0}" id="rqa-${i}"> ${esc(n)} <span class="hint">${esc(p)}</span></label>`).join("");

  const typeVal = () => (form.querySelector('input[name="rq-type"]:checked')||{}).value || "";
  const radio = name => (form.querySelector(`input[name="${name}"]:checked`)||{}).value || "";
  const checked = sel => [...document.querySelectorAll(sel+" input:checked")].map(i => i.value);

  function fillItems(){
    const c = cat(typeVal());
    const sel = $("#rq-item");
    if(!c){ sel.innerHTML = `<option value="">Choose an arrangement type first</option>`; sel.disabled = true; return; }
    sel.disabled = false;
    sel.innerHTML = c.items.map(([n,d,p]) => `<option value="${esc(n)}" data-price="${esc(p)}">${esc(n)} · ${esc(p)}${d ? " · "+esc(d) : ""}</option>`).join("") + `<option value="Custom / not sure" data-price="">Custom or not sure</option>`;
    if(c.id === "Funerals"){ const s = form.querySelector('input[name="rq-occ"][value="Sympathy"]'); if(s) s.checked = true; }
    if(c.id === "Holidays"){ const s = form.querySelector('input[name="rq-occ"][value="Holiday"]'); if(s && !radio("rq-occ")) s.checked = true; }
  }
  $("#rq-types").addEventListener("change", () => { fillItems(); updateEstimate(); clearErr(); });

  /* preselect from the link, e.g. request.html#gift-bags */
  const pre = TYPES.find(id => slug(id) === location.hash.slice(1));
  if(pre){ form.querySelector(`input[name="rq-type"][value="${pre}"]`).checked = true; }
  fillItems();

  /* ---------- conditional fields ---------- */
  function syncDelivery(){
    const del = radio("rq-ful") === "Delivery";
    $("#rq-delivery").hidden = !del;
    $("#rq-service-wrap").hidden = !(del && ($("#rq-loc").value === "Funeral home or church" || typeVal() === "Funerals"));
  }
  form.addEventListener("change", e => {
    if(e.target.name === "rq-ful" || e.target.id === "rq-loc") syncDelivery();
    if(e.target.id === "rq-nocard"){ $("#rq-card").disabled = $("#rq-from").disabled = e.target.checked; }
    updateEstimate();
  });
  $("#rq-qty").addEventListener("input", updateEstimate);
  form.addEventListener("input", e => { const f = e.target.closest(".bad") || (e.target.classList.contains("bad") && e.target); if(f){ f.classList.remove("bad"); err.hidden = true; } });
  form.addEventListener("change", e => { const g = e.target.closest(".opt-grid.bad, .chips.bad"); if(g){ g.classList.remove("bad"); err.hidden = true; } });
  $("#rq-card").addEventListener("input", () => { $("#rq-card-n").textContent = $("#rq-card").value.length; });
  const today = new Date(); $("#rq-date").min = new Date(today.getTime() - today.getTimezoneOffset()*6e4).toISOString().slice(0,10);
  syncDelivery();

  /* ---------- estimate ---------- */
  function estimate(){
    const lines = []; let total = 0, quoted = false;
    const c = cat(typeVal()), opt = $("#rq-item").selectedOptions[0];
    const qty = Math.max(1, Math.min(50, parseInt($("#rq-qty").value,10) || 1));
    if(c && opt){
      const p = priceOf(opt.dataset.price);
      if(p === null){ quoted = true; lines.push([opt.value, "quoted"]); }
      else { total += p*qty; lines.push([`${opt.value}${qty>1 ? " × "+qty : ""}`, money(p*qty)]); }
    }
    document.querySelectorAll("#rq-addons input:checked").forEach(i => { const p = Number(i.dataset.price)||0; total += p; lines.push([i.value, "+"+money(p)]); });
    if(radio("rq-ful") === "Delivery"){ const d = Number($("#rq-dist").value); if(d){ total += d; lines.push(["Delivery", "+"+money(d)]); } else { lines.push(["Delivery", "quoted"]); quoted = true; } }
    return { lines, total, quoted, hasItem: !!(c && opt) };
  }
  function updateEstimate(){
    const e = estimate();
    $("#est-total").textContent = !e.hasItem ? "—" : (e.total ? money(e.total) + (e.quoted ? "+" : "") : "Quoted for you");
    $("#est-lines").innerHTML = e.lines.map(([a,b]) => `<li><span>${esc(a)}</span><span>${esc(b)}</span></li>`).join("");
  }
  updateEstimate();

  /* ---------- steps ---------- */
  function clearErr(){ err.hidden = true; form.querySelectorAll(".bad").forEach(el => el.classList.remove("bad")); }
  function fail(msg, el){ err.textContent = msg; err.hidden = false; if(el){ el.classList.add("bad"); el.focus({preventScroll:true}); } return false; }
  const emailOk = v => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);

  function validStep(n){
    clearErr();
    if(n === 1){
      if(!typeVal()) return fail("Please choose an arrangement type.", $("#rq-types"));
      if(!radio("rq-occ")) return fail("Please choose the occasion. Pick “Just because” or “Other” if none fit.", $("#rq-occasion"));
    }
    if(n === 3){
      if(!$("#rq-date").value) return fail("Please choose the date you need it.", $("#rq-date"));
      if($("#rq-date").value < $("#rq-date").min) return fail("That date has passed. Please choose today or later.", $("#rq-date"));
      if(radio("rq-ful") === "Delivery"){
        if(!$("#rq-rname").value.trim()) return fail("Please add the recipient's name.", $("#rq-rname"));
        if(!$("#rq-addr").value.trim()) return fail("Please add the delivery address.", $("#rq-addr"));
      }
    }
    if(n === 4){
      if(!$("#rq-name").value.trim()) return fail("Please add your name.", $("#rq-name"));
      const em = $("#rq-email").value.trim(), ph = $("#rq-phone").value.trim();
      if(!em && !ph) return fail("Please add a phone number or email so we can confirm your order.", $("#rq-phone"));
      if(em && !emailOk(em)) return fail("That email address doesn't look right. Please check it.", $("#rq-email"));
    }
    return true;
  }

  function show(n){
    step = n;
    form.querySelectorAll(".step").forEach(s => s.hidden = Number(s.dataset.step) !== n);
    $("#rq-back").hidden = n === 1;
    $("#rq-next").hidden = n === N;
    $("#rq-send").hidden = n !== N;
    if(n < N) $("#rq-next").textContent = "Next: " + STEP_NAMES[n+1];
    $("#wiz-count").textContent = `Step ${n} of ${N} · ${STEP_NAMES[n]}`;
    $("#wiz-fill").style.width = (n/N*100) + "%";
    document.querySelectorAll("#wiz-steps li").forEach(li => { const k = Number(li.dataset.go); li.className = k < n ? "done" : k === n ? "now" : ""; li.setAttribute("aria-current", k === n ? "step" : "false"); });
    if(n === N) renderReview();
    clearErr();
    const top = $("#rq-slot").getBoundingClientRect().top + scrollY - (parseInt(getComputedStyle(document.documentElement).getPropertyValue("--hdr"))||72) - 12;
    if(scrollY > top) scrollTo({top, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth"});
  }
  $("#rq-next").addEventListener("click", () => { if(validStep(step)) show(step+1); });
  $("#rq-back").addEventListener("click", () => show(step-1));
  document.querySelectorAll("#wiz-steps li").forEach(li => {
    li.tabIndex = 0;
    const go = () => { const k = Number(li.dataset.go); if(k < step) show(k); else { for(let s = step; s < k; s++){ if(!validStep(s)) { show(s); validStep(s); return; } } show(k); } };
    li.addEventListener("click", go);
    li.addEventListener("keydown", e => { if(e.key === "Enter" || e.key === " "){ e.preventDefault(); go(); } });
  });
  form.addEventListener("keydown", e => { if(e.key === "Enter" && e.target.tagName === "INPUT" && step < N){ e.preventDefault(); $("#rq-next").click(); } });

  /* ---------- collect + review ---------- */
  function collect(){
    const del = radio("rq-ful") === "Delivery", noCard = $("#rq-nocard").checked;
    return {
      type: typeVal(), item: $("#rq-item").value, quantity: $("#rq-qty").value || "1", occasion: radio("rq-occ"), budget: $("#rq-budget").value,
      colors: checked("#rq-colors"), style: radio("rq-style"), love: $("#rq-love").value.trim(), avoid: $("#rq-avoid").value.trim(),
      lowScent: $("#rq-lowscent").checked, inspiration: $("#rq-inspo").value.trim(), substitutions: radio("rq-sub"), addons: checked("#rq-addons"),
      date: $("#rq-date").value, time: $("#rq-time").value, fulfillment: del ? "Delivery" : "Pickup",
      recipient: del ? $("#rq-rname").value.trim() : "", recipientPhone: del ? $("#rq-rphone").value.trim() : "", address: del ? $("#rq-addr").value.trim() : "",
      locationType: del ? $("#rq-loc").value : "", distance: del ? $("#rq-dist").selectedOptions[0].textContent : "", service: !$("#rq-service-wrap").hidden ? $("#rq-service").value.trim() : "",
      deliveryNotes: del ? $("#rq-dnotes").value.trim() : "", surprise: del && $("#rq-surprise").checked,
      card: noCard ? "" : $("#rq-card").value.trim(), cardFrom: noCard ? "" : $("#rq-from").value.trim(), noCard,
      name: $("#rq-name").value.trim(), phone: $("#rq-phone").value.trim(), email: $("#rq-email").value.trim(), prefContact: $("#rq-pref").value,
      heard: $("#rq-heard").value, notes: $("#rq-notes").value.trim(),
    };
  }
  function sections(r){
    const e = estimate();
    return [
      [1, "The arrangement", [["Type", TYPE_LABEL[r.type]||r.type], ["Item", r.item + (r.quantity > 1 ? " × "+r.quantity : "")], ["Occasion", r.occasion], ["Budget", r.budget]]],
      [2, "Style", [["Colors", r.colors.join(", ") || "Florist's choice"], ["Look", r.style], ["Loves", r.love], ["Avoid", r.avoid], ["Low-scent", r.lowScent ? "Yes" : ""], ["Inspiration", r.inspiration], ["Substitutions", r.substitutions], ["Add-ons", r.addons.join(", ") || "None"]]],
      [3, r.fulfillment === "Delivery" ? "Delivery" : "Pickup", [["Date", fmtDate(r.date)], ["Time", r.time], ["How", r.fulfillment], ["Recipient", r.recipient], ["Recipient phone", r.recipientPhone], ["Address", r.address], ["Location", r.locationType], ["Distance", r.distance], ["Service", r.service], ["Notes", r.deliveryNotes], ["Surprise", r.surprise ? "Yes, don't call ahead" : ""]]],
      [4, "Card & contact", [["Card", r.noCard ? "No card" : (r.card || "Blank card")], ["From", r.cardFrom], ["Your name", r.name], ["Phone", r.phone], ["Email", r.email], ["Prefers", r.prefContact], ["Heard via", r.heard], ["Notes", r.notes]]],
      [0, "Estimate", [["Starting total", e.total ? money(e.total) + (e.quoted ? " plus quoted items" : "") : "Quoted for you"]]],
    ];
  }
  function renderReview(){
    const r = collect();
    $("#rq-review").innerHTML = sections(r).map(([k, title, rows]) => `
      <div class="rv-block">
        <div class="rv-head"><h3>${esc(title)}</h3>${k ? `<button type="button" class="link-btn" data-edit="${k}">Edit</button>` : ""}</div>
        <dl class="kv">${rows.filter(([,v]) => v).map(([a,b]) => `<dt>${esc(a)}</dt><dd>${esc(b)}</dd>`).join("")}</dl>
      </div>`).join("");
  }
  $("#rq-review").addEventListener("click", e => { const b = e.target.closest("[data-edit]"); if(b) show(Number(b.dataset.edit)); });

  function message(r){
    return sections(r).map(([, title, rows]) => title.toUpperCase() + "\n" + rows.filter(([,v]) => v).map(([a,b]) => `${a}: ${b}`).join("\n")).join("\n\n");
  }

  /* ---------- send ---------- */
  form.addEventListener("submit", async e => {
    e.preventDefault();
    for(let s = 1; s < N; s++){ if(!validStep(s)){ show(s); validStep(s); return; } }
    const r = collect();
    const d = new Date(), ticket = "ORD-" + String(d.getMonth()+1).padStart(2,"0") + String(d.getDate()).padStart(2,"0") + "-" + Math.random().toString(36).slice(2,5).toUpperCase();
    const subj = `[ORDER · ${r.type}] ${fmtDate(r.date)} · ${r.name} · ${ticket}`;
    const body = message(r);
    const btn = $("#rq-send"); btn.disabled = true; btn.textContent = "Sending…";
    const ok = await sendForm({ _subject: subj, type: "Order request", ticket, email: r.email || undefined, ...r, colors: r.colors.join(", "), addons: r.addons.join(", "), summary: body });
    btn.disabled = false; btn.textContent = "Send request";
    const box = document.createElement("div"); box.className = "confirm";
    box.innerHTML = ok
      ? `<span class="ticket">${esc(ticket)}</span><h3>Request sent. Thank you!</h3>
         <p>We'll reach out by ${esc(r.prefContact.toLowerCase())} within 2 business days to confirm your flowers, the date and your final quote. Your reference number is <b>${esc(ticket)}</b>.</p>
         <div class="acts"><a class="btn btn-primary btn-small" href="index.html">Back to the flowers</a><button class="btn btn-ghost btn-small" type="button" data-again>Start another request</button></div>`
      : `<span class="ticket">${esc(ticket)}</span><h3>One last step: send it to us</h3>
         <p>Copy your request and email it to <b>${esc(SITE.email)}</b> or text it to <b>${esc(SITE.phone)}</b>. The subject line keeps it sorted on our end.</p>
         <div class="field"><span class="label">Subject</span><div class="msgbox">${esc(subj)}</div></div>
         <div class="field"><span class="label">Message</span><div class="msgbox" id="rq-body">${esc(body)}</div></div>
         <div class="acts"><button class="btn btn-primary btn-small" type="button" data-copy>Copy request</button>
         <a class="btn btn-ghost btn-small" href="mailto:${esc(SITE.email)}?subject=${encodeURIComponent(subj)}&body=${encodeURIComponent(body)}">Open in email app</a>
         <button class="btn btn-ghost btn-small" type="button" data-again>Start over</button></div>`;
    form.hidden = true; $("#rq-slot").appendChild(box);
    box.querySelector("[data-again]").onclick = () => { box.remove(); form.reset(); form.hidden = false; fillItems(); syncDelivery(); updateEstimate(); $("#rq-card-n").textContent = "0"; $("#rq-card").disabled = $("#rq-from").disabled = false; show(1); };
    const cp = box.querySelector("[data-copy]");
    if(cp) cp.onclick = async () => {
      try{ await navigator.clipboard.writeText("Subject: " + subj + "\n\n" + body); toast("Copied. Paste it into an email or text."); }
      catch{ const sel = getSelection(), rg = document.createRange(); rg.selectNodeContents(box.querySelector("#rq-body")); sel.removeAllRanges(); sel.addRange(rg); toast("Selected. Press copy on your keyboard."); }
    };
    box.scrollIntoView({block: "start"});
  });

  show(1);
})();
