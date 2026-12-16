# Rent Radar

**Broker-free rental posts from Reddit, Facebook groups and WhatsApp, turned into clean listings with a map, area rent medians and a fair-price check.**

[Open the live demo](https://vectoromega99.github.io/rent-radar/) · five cities (Bengaluru, Pune, Gurugram, Hyderabad, Mumbai) with **sample** posts.

Flat-hunting posts in India are free text: "2bhk hsr 32k+maint dep 2L semi furn family pref no brokers". Hundreds a day, reposted every few days, mixed with people *looking* for flats. Rent Radar reads them the way you would, keeps only real listings, merges reposts, and tells you whether the rent is fair for the area.

## What it does

| | |
| --- | --- |
| **Parse** | Rent (`32k`, `₹32,000`, `32,000/-`), deposit (`2 lakh`, `3 months`), maintenance, bedrooms (incl. 1 RK), area (with local aliases like "e city", "kora", "gcr"), furnishing, who can rent, broker or owner, move-in date and amenities. |
| **Filter out noise** | "Looking for a 2bhk…" posts are skipped. Phone numbers and emails are masked. |
| **De-duplicate** | Reposts of the same home are merged (similar text, same area, type, bedrooms and rent within ₹500), with a "posted 3 times" note. |
| **Fair price** | Every listing is compared with the median for its area, type and bedrooms: below median, typical, or above. A separate checker tells you whether a rent you were quoted is fair. |
| **Map** | Areas as pins sized by how many homes are listed (OpenStreetMap via Leaflet). Click a pin to filter. |
| **Shortlist and compare** | Star homes, then compare up to three: rent vs median, deposit, move-in cost, furnishing, rules. |
| **Saved search** | Save filters per city; next visit shows how many new matches arrived. |

## Where posts come from, and what it never does

| Source | How |
| --- | --- |
| Reddit | [`tools/fetch_reddit.py`](tools/fetch_reddit.py) uses Reddit's official API (application-only OAuth, read-only) to search city subreddits, then you load `rent-posts.json` in the app. |
| Facebook groups, WhatsApp | Copy and paste. Facebook's terms forbid automated collection, so Rent Radar never scrapes it. |

No server, no accounts. Everything you add stays in your browser.

## Product decisions

1. **Parse the post, don't ask the poster.** Landlords won't fill forms; the value is in reading the messy text people already write.
2. **Merge reposts before counting.** Otherwise one eager broker skews every area's median.
3. **Medians, not averages,** and only once there are at least three comparable posts.
4. **Map by area, not address.** Posts rarely include addresses; a precise-looking pin would be false precision.
5. **Respect the platforms.** Official APIs and user-pasted text only.

## Run it

Open `index.html`, or the live demo. No build step.

```bash
node test_parser.js                         # parser checks against hand-labelled posts
python3 tools/fetch_reddit.py --city Pune   # needs your own Reddit API app (see the script)
```

Area coordinates in [`cities.js`](cities.js) are approximate area centres. Add a city by adding its areas there.

## What I'd build next

- Commute filter: travel time to your office from each area.
- Price history per area, from the posts you collect over time.
- A WhatsApp-share card for a shortlisted home.

Built by [Supratim Pal](https://vectoromega99.github.io) with Claude. Inspired by broker-free aggregators such as FlatDhundo; not affiliated with any of them. MIT licence.
