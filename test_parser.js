// node test_parser.js — checks the parser against hand-labelled posts.
const assert = require("assert"), P = require("./postparser.js"), { CITIES } = require("./cities.js");
const c = CITIES.Bengaluru, posts = require("fs").readFileSync(__dirname + "/samples/posts.sample.txt", "utf8").split(/\n\s*\n/).map((s) => s.trim()).filter(Boolean);
const want = [["Flat", 2, 32000, 200000, "HSR Layout"], ["Room", 3, 18500, 37000, "Koramangala"], ["Flat", 1, 26000, null, "Indiranagar"], ["Flat", 3, 52000, 300000, "Whitefield"], null, ["PG", null, 9000, null, "BTM Layout"], ["Flat", 0.5, 9500, 30000, "Electronic City"]];
posts.forEach((p, i) => {
  const r = P.parse(p, { city: c });
  if (want[i] === null) return assert.strictEqual(r, null, `post ${i + 1} should be skipped`);
  assert.deepStrictEqual([r.type, r.bhk, r.rent, r.deposit, r.area], want[i], `post ${i + 1}`);
});
assert.ok(!/9876543212/.test(P.parse(posts[0], { city: c }).text), "phone number must be masked");
console.log(`ok: ${posts.length} posts`);
