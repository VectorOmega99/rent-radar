#!/usr/bin/env python3
"""Fetch recent rental posts from city subreddits with Reddit's official API (read-only).

Writes rent-posts.json for Rent Radar's "Add posts" tab, which does the parsing,
de-duplication and phone-number masking. Runs on your own computer.

One-time setup:
  1. Go to https://www.reddit.com/prefs/apps, create an app of type "script".
  2. Set REDDIT_CLIENT_ID and REDDIT_CLIENT_SECRET in your environment, plus
     REDDIT_USER_AGENT like "rent-radar/0.1 by <your reddit username>".
  3. pip install requests
Usage:
  python3 fetch_reddit.py --city Bengaluru
  python3 fetch_reddit.py --city Pune --days 7 --out rent-posts.json
Respect Reddit's API terms: keep request volume low (this makes a handful of calls),
don't redistribute other people's posts, and link back to the original.
"""
import argparse
import json
import os
import sys
import time
from datetime import datetime, timezone

# Subreddits to search per city. Add the local flat-hunting communities you use.
SUBREDDITS = {
    "Bengaluru": ["bangalore", "bengaluru"],
    "Pune": ["pune"],
    "Gurugram": ["gurgaon"],
    "Hyderabad": ["hyderabad"],
    "Mumbai": ["mumbai"],
}
QUERY = '(rent OR "for rent" OR flatmate OR "to let" OR 1bhk OR 2bhk OR 3bhk OR "1 bhk" OR "2 bhk" OR "3 bhk")'


def token(cid: str, secret: str, ua: str) -> str:
    import requests
    r = requests.post("https://www.reddit.com/api/v1/access_token", auth=(cid, secret),
                      data={"grant_type": "client_credentials"}, headers={"User-Agent": ua}, timeout=20)
    r.raise_for_status()
    return r.json()["access_token"]


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--city", default="Bengaluru", choices=sorted(SUBREDDITS))
    ap.add_argument("--days", type=int, default=14)
    ap.add_argument("--limit", type=int, default=100, help="posts per subreddit (max 100)")
    ap.add_argument("--out", default="rent-posts.json")
    a = ap.parse_args()
    cid, secret = os.environ.get("REDDIT_CLIENT_ID"), os.environ.get("REDDIT_CLIENT_SECRET")
    ua = os.environ.get("REDDIT_USER_AGENT", "rent-radar/0.1")
    if not cid or not secret:
        print("Set REDDIT_CLIENT_ID and REDDIT_CLIENT_SECRET first (see the top of this file).")
        return 1
    import requests
    hdr = {"Authorization": f"bearer {token(cid, secret, ua)}", "User-Agent": ua}
    since = time.time() - a.days * 86400
    posts, seen = [], set()
    for sub in SUBREDDITS[a.city]:
        r = requests.get(f"https://oauth.reddit.com/r/{sub}/search", headers=hdr, timeout=20,
                         params={"q": QUERY, "restrict_sr": 1, "sort": "new", "t": "month", "limit": min(100, a.limit)})
        if r.status_code != 200:
            print(f"r/{sub}: HTTP {r.status_code}, skipped")
            continue
        for child in r.json().get("data", {}).get("children", []):
            d = child.get("data", {})
            if d.get("created_utc", 0) < since or d.get("id") in seen or d.get("over_18"):
                continue
            seen.add(d["id"])
            posts.append({
                "city": a.city, "source": f"Reddit r/{sub}", "url": "https://www.reddit.com" + d.get("permalink", ""),
                "created": datetime.fromtimestamp(d["created_utc"], tz=timezone.utc).astimezone().strftime("%Y-%m-%d"),
                "title": d.get("title", ""), "text": (d.get("selftext") or "")[:3000],
            })
        time.sleep(1.2)  # stay well under the rate limit
    with open(a.out, "w", encoding="utf-8") as f:
        json.dump({"generated": datetime.now().isoformat(timespec="seconds"), "posts": posts}, f, ensure_ascii=False, indent=1)
    print(f"{len(posts)} posts from the last {a.days} days -> {a.out}. Load it on Rent Radar's Add posts tab.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
