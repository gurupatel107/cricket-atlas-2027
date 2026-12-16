"""Build the browser's hotel directory from Geofabrik's South Africa PBF."""
import json
import math
import re
import subprocess
import sys
from pathlib import Path
from urllib.parse import urlsplit

import osmium

ROOT = Path(__file__).resolve().parents[1]
venues = json.loads(subprocess.check_output([
    "node", "--input-type=module", "-e",
    "import {venues} from './data.js';console.log(JSON.stringify(venues))"
], cwd=ROOT))
source = sys.argv[1]
tags = (("tourism", "hotel"), ("building", "hotel"))
reader = (osmium.FileProcessor(source).with_locations("sparse_mem_array")
          .with_areas(osmium.filter.TagFilter(*tags)).with_filter(osmium.filter.TagFilter(*tags)))
timestamp = reader.header.get("osmosis_replication_timestamp")


def distance(a, b):
    x, y, u, v = map(math.radians, (*a, *b))
    h = math.sin((y-v)/2)**2 + math.cos(y)*math.cos(v)*math.sin((x-u)/2)**2
    return 12742 * math.asin(math.sqrt(h))


def location(obj):
    if obj.is_node():
        return [obj.lon, obj.lat], "node/" + str(obj.id)
    if obj.is_way():
        points = obj.nodes
        key = "way/" + str(obj.id)
    elif obj.is_area() and not obj.from_way():
        points = (n for ring in obj.outer_rings() for n in ring)
        key = "relation/" + str(obj.orig_id())
    else:
        return None, None
    coords = [(n.lon, n.lat) for n in points if n.location.valid()]
    if not coords:
        return None, None
    return [(min(axis)+max(axis))/2 for axis in zip(*coords)], key


def website(value):
    if not value:
        return None
    if "://" not in value:
        value = "https://" + value
    url = urlsplit(value)
    if url.scheme in ("http", "https") and url.hostname and "." in url.hostname and not url.username:
        return value


def duplicate(a, b):
    km = distance(a["point"], b["point"])
    if km >= .1:
        return False
    left, right = (h["name"].casefold().removeprefix("the ") for h in (a, b))
    if left and left == right:
        return True
    # A point and an outline may use a short and a full hotel name.
    if a["id"].startswith("node/") == b["id"].startswith("node/"):
        return False
    if not left or not right:
        return km < .02 and bool(left or right)
    short, long = sorted((re.sub(r" hotel( & spa)?$", "", n) for n in (left, right)), key=len)
    return km < .035 and len(short.split()) >= 2 and short in long


hotels = []
for obj in reader:
    t = dict(obj.tags)
    name = (t.get("name:en") or t.get("name") or t.get("brand") or "").strip()
    # Include named hotel buildings when the more specific tourism tag is absent.
    if t.get("tourism") != "hotel" and ("tourism" in t or not name):
        continue
    if t.get("disused") == "yes" or t.get("abandoned") == "yes" or t.get("construction"):
        continue
    point, key = location(obj)
    if not point or min(distance(point, v[2:4]) for v in venues) > 10:
        continue
    street = " ".join(t.get(k, "") for k in ("addr:housenumber", "addr:street")).strip()
    address = ", ".join(filter(None, (street, t.get("addr:suburb"), t.get("addr:city"))))
    hotel = dict(id=key, name=name, point=[round(c, 7) for c in point])
    if address:
        hotel["address"] = address
    phone = (t.get("phone") or t.get("contact:phone") or "").split(";")[0].strip()
    if re.fullmatch(r"[+0-9() .-]{7,30}", phone):
        hotel["phone"] = phone
    url = website(t.get("website") or t.get("contact:website"))
    if url:
        hotel["website"] = url
    # Many hotels have both a labelled POI and an outline. Keep contact details from both.
    existing = next((h for h in hotels if duplicate(h, hotel)), None)
    if existing:
        if len(name) > len(existing["name"]):
            existing["name"] = name
        for k in ("address", "phone", "website"):
            if k in hotel:
                existing.setdefault(k, hotel[k])
    else:
        hotels.append(hotel)

if not hotels or not timestamp:
    raise ValueError("Missing hotels or OSM timestamp")
data = {"source": "© OpenStreetMap contributors via Geofabrik", "date": timestamp[:10],
        "license": "https://opendatacommons.org/licenses/odbl/1-0/", "hotels": hotels}
(ROOT / "public" / "hotels.json").write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":"))+"\n")
print(timestamp, len(hotels), "hotels")
