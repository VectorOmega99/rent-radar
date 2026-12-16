// Rent Radar post parser: turns a free-text rental post (Reddit, a Facebook group, WhatsApp) into a listing.
// Browser: window.RentParser. Node: module.exports. No network, no dependencies.
(function (root) {
  const NUM = /(?:₹|rs\.?|inr)?\s*(\d{1,3}(?:,\d{2,3})+|\d+(?:\.\d+)?)\s*(k\b|thousand|lakhs?\b|lacs?\b|l\b|\/-)?/gi;
  const KEYS = [["rent", /\b(rent|rental|pm|p\.m\.|per month|\/month|\/mo|monthly|budget|price|asking)\b/i], ["deposit", /\b(deposit|advance|security)\b/i], ["maint", /\b(maintenance|maint\.?)\b/i]];
  const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
  const AMEN = [["Parking", /\bparking|car park\b/i], ["Gym", /\bgym\b/i], ["Pool", /\b(swimming )?pool\b/i], ["Lift", /\blift|elevator\b/i], ["Power backup", /\bpower back ?up|dg backup\b/i],
    ["Wi-Fi", /\bwi-?fi|internet\b/i], ["Gated", /\bgated\b/i], ["Pets OK", /\bpets? (allowed|friendly|ok)\b/i], ["Balcony", /\bbalcon(y|ies)\b/i], ["Near metro", /\bmetro\b/i], ["Cook", /\bcook\b/i]];

  function money(raw, unit) {
    let v = parseFloat(raw.replace(/,/g, ""));
    const u = (unit || "").toLowerCase();
    if (u === "k" || u === "thousand") v *= 1000; else if (/^l|lakh|lac/.test(u)) v *= 100000;
    return v;
  }

  function amounts(t) {
    const out = []; let m; NUM.lastIndex = 0;
    while ((m = NUM.exec(t))) {
      const v = money(m[1], m[2]);
      if (!(v >= 2000 && v <= 3000000)) continue;
      const before = t.slice(Math.max(0, m.index - 28), m.index), after = t.slice(m.index, m.index + m[0].length + 16);
      if (/\b(sq\.? ?ft|sqft|sft|floor|km|mins?)\b/i.test(after)) continue;
      if (/\b(9\d{9}|[6-8]\d{9})\b/.test(m[1])) continue;
      let kind = null, best = -1;
      for (const [k, re] of KEYS) {
        const g = new RegExp(re.source, "gi"); let mm;
        while ((mm = g.exec(before))) if (mm.index > best) { best = mm.index; kind = k; }
      }
      if (!kind && /^\S*\s*(?:\/-)?\s*(pm|p\.m\.|per month|\/month|monthly)\b/i.test(t.slice(m.index + m[0].length, m.index + m[0].length + 14))) kind = "rent";
      if (/months?\b/i.test(after) && /deposit|advance/i.test(before)) kind = "deposit";
      out.push({ v, kind, at: m.index });
    }
    return out;
  }

  function areaOf(t, city) {
    if (!city) return null;
    const cands = [];
    for (const [name, lat, lon, , aliases] of city.areas) for (const n of [name, ...aliases]) cands.push([n, name, lat, lon]);
    cands.sort((a, b) => b[0].length - a[0].length);
    for (const [n, name, lat, lon] of cands) if (new RegExp("\\b" + n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\b", "i").test(t)) return { name, lat, lon };
    return null;
  }

  function available(t, now) {
    if (/\b(immediate(ly)?|asap|ready to move|available now)\b/i.test(t)) return "Now";
    const m = t.match(/\b(\d{1,2})(?:st|nd|rd|th)?\s*(?:of\s*)?(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\b/i) || t.match(/\bfrom\s+(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\b/i);
    if (!m) return null;
    const mo = MONTHS.indexOf((m[2] || m[1]).slice(0, 3).toLowerCase()), day = m[2] ? +m[1] : 1;
    const d = new Date(now.getFullYear(), mo, day);
    if (d < new Date(now.getFullYear(), now.getMonth(), now.getDate() - 20)) d.setFullYear(d.getFullYear() + 1);
    return d.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
  }

  function shingles(t) {
    const w = t.toLowerCase().replace(/[^a-z0-9 ]/g, " ").split(/\s+/).filter(Boolean);
    const s = new Set(); for (let i = 0; i + 2 < w.length; i++) s.add(w.slice(i, i + 3).join(" "));
    return s;
  }
  function similarity(a, b) {
    if (!a.size || !b.size) return 0; let n = 0; for (const x of a) if (b.has(x)) n++;
    return n / (a.size + b.size - n);
  }

  function parse(text, opts = {}) {
    const t = String(text || "").replace(/\s+/g, " ").trim();
    if (t.length < 20) return null;
    const city = opts.city || null, now = opts.now || new Date();
    if (/\b(looking for|need|want|searching for|require)\b.{0,30}\b(flat|room|house|1\s?bhk|2\s?bhk|3\s?bhk|pg)\b(?!mate)/i.test(t) && !/\b(available|for rent|vacant|to let|flat ?mates? wanted|replacement|private room)\b/i.test(t)) return null; // a seeker, not a listing
    let type = /\b(pg|paying guest|co-?living)\b/i.test(t) ? "PG" : /\b(flatmate|roommate|room ?mate|private room|room in|sharing|replacement)\b/i.test(t) ? "Room" : "Flat";
    let bhk = null; const b = t.match(/\b(\d)\s*-?\s*bhk\b/i) || t.match(/\b(\d)\s*bed ?rooms?\b/i);
    if (b) bhk = +b[1]; else if (/\b1\s*rk\b/i.test(t)) bhk = 0.5;
    const am = amounts(t);
    let rent = (am.find((a) => a.kind === "rent") || {}).v ?? null;
    if (rent == null) { const plain = am.filter((a) => !a.kind && a.v <= 500000); if (plain.length) rent = plain[0].v; }
    const dep = am.find((a) => a.kind === "deposit"), mt = am.find((a) => a.kind === "maint");
    let deposit = dep ? dep.v : null;
    const dm = t.match(/\b(\d{1,2})\s*months?\s*(?:rent\s*)?(?:as\s*)?(deposit|advance|security)\b/i) || t.match(/\b(deposit|advance|security)\s*(?:of\s*)?(\d{1,2})\s*months?\b/i);
    if (dm && rent) deposit = rent * +(dm[1].match(/\d/) ? dm[1] : dm[2]);
    if (!rent) return null;
    const furnishing = /\b(fully|full)[ -]?furnished\b/i.test(t) ? "Fully furnished" : /\bsemi[ -]?furnished\b/i.test(t) ? "Semi furnished" : /\bun-?furnished\b/i.test(t) ? "Unfurnished" : /\bfurnished\b/i.test(t) ? "Furnished" : "Not stated";
    const tenant = /\b(famil(y|ies)( only| preferred)?)\b/i.test(t) && !/\bbachelor/i.test(t) ? "Family" : /\b(girls?|female|women|ladies)\b/i.test(t) ? "Women" : /\b(boys?|male|men|gents)\b/i.test(t) ? "Men" : /\bbachelor/i.test(t) ? "Bachelors OK" : "Anyone";
    const owner = /\b(no broker(age)?|zero brokerage|owner|direct)\b/i.test(t) ? "Owner" : /\b(broker(age)?|agent|commission)\b/i.test(t) ? "Broker" : "Not stated";
    const area = areaOf(t, city);
    const amenities = AMEN.filter(([, re]) => re.test(t)).map(([n]) => n);
    const masked = t.replace(/(\+?91[\s-]?)?([6-9]\d{2})[\s-]?(\d{3})[\s-]?(\d{2})(\d{2})\b/g, "$2•••••$5").replace(/[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/gi, "[email hidden]");
    return { type, bhk, rent: Math.round(rent), deposit: deposit ? Math.round(deposit) : null, maintenance: mt ? Math.round(mt.v) : null, furnishing, tenant, owner,
      area: area ? area.name : "Area not stated", lat: area ? area.lat : null, lon: area ? area.lon : null, available: available(t, now), amenities, text: masked,
      source: opts.source || "paste", url: opts.url || "", posted: opts.posted || `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`, city: opts.cityName || "" };
  }

  // Group listings that are the same home reposted (same area, type, BHK and rent within ₹500, or near-identical text).
  function dedupe(list) {
    const groups = [];
    for (const l of list) {
      const sh = shingles(l.text);
      const g = groups.find((g) => { const sim = similarity(g.sh, sh); return (sim > 0.55 && Math.abs(g.head.rent - l.rent) <= g.head.rent * 0.1) || (sim > 0.4 && g.head.area === l.area && g.head.type === l.type && g.head.bhk === l.bhk && Math.abs(g.head.rent - l.rent) <= 500); });
      if (g) { g.count++; g.sources.add(l.source); if (l.posted > g.head.posted) { g.head = { ...l }; } }
      else groups.push({ head: { ...l }, sh, count: 1, sources: new Set([l.source]) });
    }
    return groups.map((g) => ({ ...g.head, reposts: g.count, sources: [...g.sources] }));
  }

  const api = { parse, dedupe, similarity: (a, b) => similarity(shingles(a), shingles(b)) };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.RentParser = api;
})(this);
