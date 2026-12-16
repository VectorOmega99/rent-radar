// Generates realistic-looking SAMPLE rental posts for the demo, as raw text, then runs them through the real parser.
// Nothing here is a real listing, phone number or person.
(function (root) {
  function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  const pick = (r, a) => a[Math.floor(r() * a.length)];
  const fmtK = (v) => (v % 1000 === 0 ? v / 1000 + "k" : (v / 1000).toFixed(1) + "k");
  const localISO = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const fmtR = (v) => "₹" + v.toLocaleString("en-IN");

  const T = [
    (d) => `${d.bhk}BHK available in ${d.area} for rent. Rent ${fmtK(d.rent)} + maintenance ${d.maint}. Deposit ${d.depL} lakh. ${d.furn}. ${d.tenantTxt}. Available from ${d.date}. ${d.owner}. Call 9${d.ph}`,
    (d) => `[Rent] ${d.bhk} BHK | ${d.area} | ${fmtR(d.rent)}/month | ${d.furn} | ${d.tenantTxt} | ${d.amen.join(" + ")}`,
    (d) => `${d.furn} ${d.bhk} bhk flat for rent at ${d.area}, rent ${d.rent}, deposit ${d.depM} months, ${d.amen.join(", ").toLowerCase()}, ${d.tenantTxt.toLowerCase()}, available ${d.date}. ${d.owner}.`,
    (d) => `Flatmate wanted! Private room in ${d.bhk + 1}BHK at ${d.area}. Rent ₹${Math.round(d.rent * 0.45 / 500) * 500}/month, deposit 2 months. ${d.furn}, wifi. ${pick(d.r, ["Male only", "Female only", "Anyone"])}. Move in immediately.`,
    (d) => `To let: ${d.bhk}BHK ${d.area}. ${d.rent.toLocaleString("en-IN")}/- pm, advance ${d.depL} lakh, ${d.furn.toLowerCase()}. ${d.amen[0] || "Lift"} available. ${d.owner}, message on 8${d.ph}`,
  ];

  function generate(cityName, city, count = 120, now = new Date()) {
    const r = rng(cityName.split("").reduce((a, c) => a * 31 + c.charCodeAt(0), 7));
    const out = [];
    for (let i = 0; i < count; i++) {
      const [area, , , mult] = pick(r, city.areas);
      const bhk = r() < 0.3 ? 1 : r() < 0.75 ? 2 : 3;
      const rent = Math.round((city.base[bhk - 1] * mult * (0.82 + r() * 0.4)) / 500) * 500;
      const d = { r, area, bhk, rent, maint: Math.round(rent * 0.08 / 100) * 100, depL: Math.max(1, Math.round((rent * (3 + Math.floor(r() * 4))) / 100000 * 2) / 2), depM: 2 + Math.floor(r() * 4),
        furn: pick(r, ["Semi furnished", "Fully furnished", "Unfurnished"]), tenantTxt: pick(r, ["Family preferred", "Bachelors ok", "Families only", "Working professionals", "Girls only"]),
        owner: pick(r, ["No brokerage", "Owner listing", "Brokerage 1 month"]), date: `${1 + Math.floor(r() * 27)} ${pick(r, ["Dec", "Jan", "Feb"])}`,
        amen: ["Parking", "Lift", "Gym", "Power backup", "Gated society", "Pets allowed", "Near metro"].filter(() => r() < 0.35).slice(0, 3), ph: String(Math.floor(1e8 + r() * 9e8)) };
      const text = pick(r, T)(d);
      const ago = Math.floor(r() * 14);
      const posted = localISO(new Date(now.getTime() - ago * 864e5));
      const src = r() < 0.55 ? `Reddit r/${pick(r, city.subreddits)}` : r() < 0.8 ? "Facebook group (pasted)" : "WhatsApp (pasted)";
      out.push({ text, posted, source: src });
      if (r() < 0.12) out.push({ text: text.replace(/\. /, "!! ") + " Still available.", posted: localISO(new Date(now.getTime() - Math.max(0, ago - 3) * 864e5)), source: "Facebook group (pasted)" });
    }
    return out;
  }
  const api = { generate };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.RentSample = api;
})(this);
