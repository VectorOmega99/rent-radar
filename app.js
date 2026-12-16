// Rent Radar app: sample + user-added posts -> parsed, de-duplicated listings with filters, map, area medians, shortlist.
(function () {
  "use strict";
  const { CITIES, cityNames } = window.RentCities, P = window.RentParser, S = window.RentSample;
  const KEY = "rentradar.v1";
  const $ = (id) => document.getElementById(id);
  const el = (tag, attrs = {}, ...kids) => {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (k === "class") e.className = v; else if (k === "style") e.style.cssText = v;
      else if (k.startsWith("on")) e.addEventListener(k.slice(2), v); else if (v !== false && v != null) e.setAttribute(k, v === true ? "" : v);
    }
    for (const k of kids.flat()) if (k != null && k !== false) e.append(k.nodeType ? k : document.createTextNode(String(k)));
    return e;
  };
  const localISO = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const inr = (n) => "₹" + Math.round(n).toLocaleString("en-IN");
  const bhkTxt = (b) => (b == null ? "" : b === 0.5 ? "1 RK" : `${b} BHK`);
  const ago = (d) => { const n = Math.round((Date.now() - new Date(d + "T12:00:00")) / 864e5); return n <= 0 ? "today" : n === 1 ? "yesterday" : `${n} days ago`; };
  const median = (a) => { if (!a.length) return null; const s = a.slice().sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };

  let store = { city: "Bengaluru", mine: {}, starred: [], compare: [], alerts: {} };
  try { const raw = localStorage.getItem(KEY); if (raw) store = Object.assign(store, JSON.parse(raw)); } catch (e) {}
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) {} };

  const F = { maxRent: 200000, type: new Set(), bhk: new Set(), furn: new Set(), tenant: new Set(), area: "", days: 14, owner: false, sort: "new" };
  let listings = [], rawCount = 0, map = null, layer = null, markers = {};

  function keyOf(l) { return `${l.city}|${l.area}|${l.type}|${l.bhk}|${l.rent}|${l.text.slice(0, 40)}`; }
  function build() {
    const name = store.city, city = CITIES[name];
    const raw = S.generate(name, city).map((x) => ({ ...x, sample: true })).concat((store.mine[name] || []).map((x) => ({ ...x, sample: false })));
    rawCount = raw.length;
    const parsed = raw.map((x) => { const l = P.parse(x.text, { city, cityName: name, posted: x.posted, source: x.source, url: x.url }); return l ? { ...l, sample: x.sample } : null; }).filter(Boolean);
    listings = P.dedupe(parsed).map((l) => ({ ...l, key: keyOf(l) }));
    const groups = {};
    for (const l of listings) { const k = `${l.area}|${l.type}|${l.bhk}`; (groups[k] = groups[k] || []).push(l.rent); }
    for (const l of listings) {
      const arr = groups[`${l.area}|${l.type}|${l.bhk}`], med = arr.length >= 3 ? median(arr) : null;
      l.median = med; l.vs = med ? (l.rent - med) / med : null;
    }
    $("sampleNote").hidden = !listings.some((l) => l.sample);
  }

  function filtered() {
    const cutoff = Date.now() - F.days * 864e5;
    let out = listings.filter((l) => l.rent <= F.maxRent && (!F.type.size || F.type.has(l.type)) && (!F.bhk.size || F.bhk.has(String(l.type === "Flat" ? Math.min(3, Math.ceil(l.bhk || 1)) : "room")))
      && (!F.furn.size || F.furn.has(l.furnishing)) && (!F.tenant.size || F.tenant.has(l.tenant) || l.tenant === "Anyone") && (!F.area || l.area === F.area)
      && new Date(l.posted + "T12:00:00").getTime() >= cutoff && (!F.owner || l.owner === "Owner"));
    if (F.sort === "cheap") out.sort((a, b) => a.rent - b.rent);
    else if (F.sort === "value") out.sort((a, b) => (a.vs ?? 0) - (b.vs ?? 0));
    else out.sort((a, b) => b.posted.localeCompare(a.posted));
    return out;
  }

  function fairPill(l) {
    if (l.vs == null) return null;
    const pct = Math.round(l.vs * 100);
    return pct <= -10 ? el("span", { class: "pill ok" }, `${-pct}% below area median`) : pct >= 15 ? el("span", { class: "pill warn" }, `${pct}% above area median`) : el("span", { class: "pill acc" }, "Typical for the area");
  }

  function card(l) {
    const starred = store.starred.includes(l.key);
    return el("article", { class: "listing", id: "L" + btoa(unescape(encodeURIComponent(l.key))).replace(/[^a-z0-9]/gi, "").slice(0, 24) },
      el("div", { class: "top" }, el("div", {}, el("span", { class: "rent" }, inr(l.rent)), el("span", { class: "small muted" }, " / month")),
        el("button", { class: "star", "aria-pressed": starred, "aria-label": starred ? "Remove from shortlist" : "Add to shortlist", onclick: () => toggleStar(l.key) }, starred ? "★" : "☆")),
      el("div", {}, el("b", {}, `${bhkTxt(l.bhk)} ${l.type === "Flat" ? "flat" : l.type === "Room" ? "room in a shared flat" : "PG"} · ${l.area}`)),
      el("div", { class: "meta" }, fairPill(l), el("span", { class: "pill" }, l.furnishing), el("span", { class: "pill" }, l.tenant), l.owner !== "Not stated" ? el("span", { class: "pill " + (l.owner === "Owner" ? "ok" : "amber") }, l.owner === "Owner" ? "No broker" : "Broker") : null,
        l.deposit ? el("span", { class: "pill" }, `Deposit ${inr(l.deposit)}`) : null, l.available ? el("span", { class: "pill" }, `From ${l.available}`) : null, ...l.amenities.slice(0, 3).map((a) => el("span", { class: "pill" }, a))),
      el("div", { class: "small muted" }, `${l.sources.join(", ")} · ${ago(l.posted)}${l.reposts > 1 ? ` · posted ${l.reposts} times` : ""}${l.sample ? " · sample" : ""}`),
      el("details", {}, el("summary", {}, "Original post"), el("p", {}, l.text), l.url ? el("a", { href: l.url, target: "_blank", rel: "noopener" }, "Open the source") : null));
  }

  function toggleStar(k) { const i = store.starred.indexOf(k); if (i >= 0) { store.starred.splice(i, 1); store.compare = store.compare.filter((x) => x !== k); } else store.starred.push(k); save(); renderList(); renderShort(); }

  function renderList() {
    const out = filtered();
    $("countTitle").textContent = `${out.length} home${out.length === 1 ? "" : "s"} in ${store.city}`;
    const merged = rawCount - listings.length;
    $("dupNote").textContent = merged > 0 ? `${merged} reposts merged` : "";
    $("list").replaceChildren(...(out.length ? out.slice(0, 120).map(card) : [el("p", { class: "empty" }, "Nothing matches. Try a higher rent or fewer filters.")]));
    $("maxRentOut").textContent = F.maxRent >= 200000 ? "any" : inr(F.maxRent);
    drawMap(out);
    $("shortCount").textContent = store.starred.length ? `(${store.starred.length})` : "";
  }

  function drawMap(out) {
    if (!window.L) { $("map").replaceChildren(el("p", { class: "empty", style: "padding:16px" }, "The map couldn't load (offline?). Everything else works.")); return; }
    const c = CITIES[store.city];
    if (!map) { map = L.map("map", { scrollWheelZoom: false }); L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 18, attribution: "© OpenStreetMap contributors" }).addTo(map); }
    if (map._city !== store.city) { map.setView(c.center, c.zoom); map._city = store.city; }
    if (layer) layer.remove();
    layer = L.layerGroup().addTo(map);
    const byArea = {};
    for (const l of out) if (l.lat) (byArea[l.area] = byArea[l.area] || []).push(l);
    for (const [area, ls] of Object.entries(byArea)) {
      const med = median(ls.map((l) => l.rent));
      const m = L.circleMarker([ls[0].lat, ls[0].lon], { radius: 7 + Math.min(14, ls.length * 1.2), color: "#0f6e6e", weight: 2, fillColor: "#0f6e6e", fillOpacity: 0.35 }).addTo(layer);
      m.bindPopup(`<b>${area.replace(/[<&]/g, "")}</b><br>${ls.length} home${ls.length === 1 ? "" : "s"} · median ${inr(med)}`);
      m.on("click", () => { $("fArea").value = area; F.area = area; renderList(); });
    }
  }

  function renderAreas() {
    const city = CITIES[store.city], rows = [];
    for (const [area] of city.areas) {
      const ls = listings.filter((l) => l.area === area);
      const m = (b) => median(ls.filter((l) => l.type === "Flat" && Math.ceil(l.bhk || 1) === b).map((l) => l.rent));
      const room = median(ls.filter((l) => l.type !== "Flat").map((l) => l.rent));
      rows.push([area, ls.length, m(1), m(2), m(3), room]);
    }
    rows.sort((a, b) => (b[3] || 0) - (a[3] || 0));
    const cell = (v) => el("td", { class: "num" }, v ? inr(v) : "–");
    $("areaTable").replaceChildren(el("tr", {}, el("th", {}, "Area"), el("th", { class: "num" }, "Posts"), el("th", { class: "num" }, "1 BHK"), el("th", { class: "num" }, "2 BHK"), el("th", { class: "num" }, "3 BHK"), el("th", { class: "num" }, "Room / PG")),
      ...rows.map((r) => el("tr", {}, el("td", {}, r[0]), el("td", { class: "num" }, r[1]), cell(r[2]), cell(r[3]), cell(r[4]), cell(r[5]))));
    $("fcArea").replaceChildren(...city.areas.map(([a]) => el("option", {}, a)));
  }

  function fairCheck() {
    const area = $("fcArea").value, b = +$("fcBhk").value, rent = +$("fcRent").value;
    const arr = listings.filter((l) => l.area === area && l.type === "Flat" && Math.ceil(l.bhk || 1) === b).map((l) => l.rent);
    if (arr.length < 3) { $("fcOut").textContent = `Not enough ${b} BHK posts in ${area} to judge (${arr.length} so far). Add more posts or widen the area.`; return; }
    const med = median(arr), lo = Math.min(...arr), hi = Math.max(...arr), pct = Math.round(((rent - med) / med) * 100);
    const verdict = pct <= -10 ? "a good deal" : pct >= 15 ? "on the high side: worth negotiating" : "about typical";
    $("fcOut").replaceChildren(el("b", {}, `${inr(rent)} is ${verdict}. `), `The median for a ${b} BHK in ${area} is ${inr(med)} across ${arr.length} posts (range ${inr(lo)}–${inr(hi)}), so this is ${Math.abs(pct)}% ${pct >= 0 ? "above" : "below"} it.`);
  }

  function renderShort() {
    const ls = listings.filter((l) => store.starred.includes(l.key));
    $("shortList").replaceChildren(...(ls.length ? ls.map((l) => el("div", { class: "row", style: "justify-content:space-between;border-bottom:1px solid var(--line);padding:8px 0" },
      el("span", {}, `${inr(l.rent)} · ${bhkTxt(l.bhk)} ${l.type.toLowerCase()} · ${l.area}`),
      el("label", { class: "row small" }, el("input", { type: "checkbox", checked: store.compare.includes(l.key) || null, onchange: (e) => { if (e.target.checked) { store.compare.push(l.key); if (store.compare.length > 3) store.compare.shift(); } else store.compare = store.compare.filter((x) => x !== l.key); save(); renderShort(); } }), "Compare"))) : [el("p", { class: "empty" }, "Nothing starred yet.")]));
    const cmp = listings.filter((l) => store.compare.includes(l.key));
    const rows = [["Rent", (l) => inr(l.rent)], ["vs area median", (l) => (l.vs == null ? "–" : `${l.vs > 0 ? "+" : ""}${Math.round(l.vs * 100)}%`)], ["Home", (l) => `${bhkTxt(l.bhk)} ${l.type.toLowerCase()}`], ["Area", (l) => l.area], ["Deposit", (l) => (l.deposit ? inr(l.deposit) : "–")],
      ["Maintenance", (l) => (l.maintenance ? inr(l.maintenance) : "–")], ["Move-in cost (rent + deposit)", (l) => inr(l.rent + (l.deposit || 0))], ["Furnishing", (l) => l.furnishing], ["Who can rent", (l) => l.tenant], ["Broker", (l) => l.owner], ["Available", (l) => l.available || "–"], ["Amenities", (l) => l.amenities.join(", ") || "–"]];
    $("cmp").replaceChildren(...(cmp.length ? [el("tr", {}, el("th", {}), ...cmp.map((l, i) => el("th", {}, `Option ${i + 1}`))), ...rows.map(([n, f]) => el("tr", {}, el("th", {}, n), ...cmp.map((l) => el("td", {}, f(l)))))] : [el("tr", {}, el("td", { class: "empty" }, "Tick Compare on up to three starred homes."))]));
  }

  function checkAlerts() {
    const a = store.alerts[store.city];
    if (!a) { $("alertNote").textContent = ""; return; }
    const saved = Object.assign({}, F); Object.assign(F, a.f, { type: new Set(a.f.type), bhk: new Set(a.f.bhk), furn: new Set(a.f.furn), tenant: new Set(a.f.tenant) });
    const fresh = filtered().filter((l) => l.posted > a.seen).length;
    Object.assign(F, saved);
    $("alertNote").textContent = fresh ? `${fresh} new match${fresh === 1 ? "" : "es"} for your saved search since ${a.seen}.` : `Saved search on. No new matches since ${a.seen}.`;
  }

  function chips(id, values, set, labels) {
    $(id).replaceChildren(...values.map((v, i) => el("button", { class: "chip", "aria-pressed": set.has(v), onclick: (e) => { set.has(v) ? set.delete(v) : set.add(v); e.target.setAttribute("aria-pressed", set.has(v)); renderList(); } }, labels ? labels[i] : v)));
  }

  function setCity(name) {
    store.city = name; save(); build();
    const city = CITIES[name], maxR = Math.max(...listings.map((l) => l.rent), 20000);
    $("maxRent").max = Math.ceil(maxR / 5000) * 5000; F.maxRent = +$("maxRent").max; $("maxRent").value = F.maxRent; F.area = "";
    $("fArea").replaceChildren(el("option", { value: "" }, "All areas"), ...city.areas.map(([a]) => el("option", {}, a)));
    renderList(); renderAreas(); renderShort(); checkAlerts();
  }

  // ---------- wiring ----------
  $("city").replaceChildren(...cityNames.map((n) => el("option", { selected: n === store.city || null }, n)));
  $("city").addEventListener("change", (e) => setCity(e.target.value));
  chips("fType", ["Flat", "Room", "PG"], F.type, ["Whole flat", "Room / flatmate", "PG"]);
  chips("fBhk", ["1", "2", "3"], F.bhk, ["1 BHK / RK", "2 BHK", "3+ BHK"]);
  chips("fFurn", ["Fully furnished", "Semi furnished", "Unfurnished"], F.furn, ["Furnished", "Semi", "Unfurnished"]);
  chips("fTenant", ["Family", "Bachelors OK", "Women", "Men"], F.tenant, ["Family", "Bachelors", "Women", "Men"]);
  $("maxRent").addEventListener("input", (e) => { F.maxRent = +e.target.value; renderList(); });
  $("fArea").addEventListener("change", (e) => { F.area = e.target.value; renderList(); });
  $("fDays").addEventListener("change", (e) => { F.days = +e.target.value; renderList(); });
  $("fOwner").addEventListener("change", (e) => { F.owner = e.target.checked; renderList(); });
  $("sort").addEventListener("change", (e) => { F.sort = e.target.value; renderList(); });
  $("saveSearch").addEventListener("click", () => { store.alerts[store.city] = { f: { ...F, type: [...F.type], bhk: [...F.bhk], furn: [...F.furn], tenant: [...F.tenant] }, seen: localISO() }; save(); checkAlerts(); });
  $("fcGo").addEventListener("click", fairCheck);
  document.querySelectorAll(".tabbtn").forEach((b) => b.addEventListener("click", () => {
    document.querySelectorAll(".tabbtn").forEach((x) => x.setAttribute("aria-selected", x === b));
    document.querySelectorAll("main > section").forEach((s) => (s.hidden = s.id !== "v-" + b.dataset.v));
    if (b.dataset.v === "search" && map) setTimeout(() => map.invalidateSize(), 50);
  }));
  let pending = [];
  $("preview").addEventListener("click", () => {
    const city = CITIES[store.city], today = localISO();
    const blocks = $("pasteBox").value.split(/\n\s*\n/).map((s) => s.trim()).filter(Boolean);
    pending = blocks.map((t) => ({ text: t, posted: today, source: "Pasted by you" })).filter((x) => P.parse(x.text, { city }));
    const skipped = blocks.length - pending.length;
    $("addBtn").disabled = !pending.length;
    $("previewOut").replaceChildren(el("p", { class: "small muted" }, `${pending.length} listing${pending.length === 1 ? "" : "s"} found${skipped ? `, ${skipped} skipped (no rent found, or someone looking for a home)` : ""}.`),
      ...pending.map((x) => card({ ...P.parse(x.text, { city, cityName: store.city, posted: x.posted, source: x.source }), reposts: 1, sources: ["Pasted by you"], key: "preview" + Math.random() })));
  });
  $("addBtn").addEventListener("click", () => { (store.mine[store.city] = store.mine[store.city] || []).push(...pending); save(); $("pasteBox").value = ""; $("addBtn").disabled = true; $("previewOut").replaceChildren(el("p", { class: "note" }, `Added ${pending.length}. They're in Search now, merged with any reposts.`)); setCity(store.city); });
  $("fileIn").addEventListener("change", async (e) => {
    const f = e.target.files[0]; if (!f) return;
    try {
      const d = JSON.parse(await f.text()); let n = 0;
      for (const p of d.posts || []) { const c = cityNames.find((x) => x.toLowerCase() === String(p.city || "").toLowerCase()) || store.city; (store.mine[c] = store.mine[c] || []).push({ text: `${p.title || ""}. ${p.text || ""}`, posted: (p.created || "").slice(0, 10) || localISO(), source: p.source || "Reddit", url: p.url || "" }); n++; }
      save(); setCity(store.city); $("fileNote").textContent = `Loaded ${n} posts. Those that read as listings now appear in Search.`;
    } catch (err) { $("fileNote").textContent = "That isn't a rent-posts.json file."; }
  });
  $("clearMine").addEventListener("click", () => { store.mine = {}; save(); setCity(store.city); });
  setCity(store.city);
})();
