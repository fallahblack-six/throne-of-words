#!/usr/bin/env python3
"""Semantic audit of vocabulary/en.json.

No entry is ever deleted. Problem entries get a non-default `status` and a
`note`; the game only accepts VALID_STATUSES. Persian data is never touched.
Run: python3 tools/en_semantic_audit.py   (idempotent, reads the unaudited backup)
"""
import json, collections, sys
SRC = "vocabulary/legacy/en_FINAL_original_unaudited.json"
OUT = "vocabulary/en.json"
AUDIT = "vocabulary/en_semantic_audit.json"

FRAG = "rejected_fragment"          # partial token of a multi-word item (e.g. "hot" of "hot dog")
WCAT = "rejected_wrong_category"    # not a member of the main category at all
WSUB = "rejected_wrong_subcategory" # valid in the category, belongs elsewhere in it (and exists there)
REV  = "needs_subcategory_review"   # valid in the category, but no fitting subcategory exists
REAS = "reassigned"                 # moved to the correct subcategory

RULES = {
 "ANIMAL.AQUATIC": {WSUB: ["lion"], FRAG: ["sea"]},
 "ANIMAL.DOMESTIC": {FRAG: ["guinea"]},
 "ANIMAL.REPTILES_AMPHIBIANS": {FRAG: ["sea","tree","komodo","dragon","monitor"]},
 "ANIMAL.WILD": {FRAG: ["wild"]},
 "COLOR.LIGHT": {FRAG: ["light","pale","sky","baby","powder","off","lemon"], WSUB: ["blue","green","pink","yellow","white"]},
 "COLOR.DARK": {FRAG: ["dark","forest","midnight"], WSUB: ["blue","green","red","brown","black"]},
 "FOOD.APPETIZER_SOUP": {FRAG: ["spring","stuffed","rings","sticks","wings"], WSUB: ["roll","bread","mozzarella","chicken"], REV: ["garlic","onion","mushroom","potato"]},
 "FOOD.DAIRY": {FRAG: ["sour","cottage","ice","condensed","whipped","blue","goat"]},
 "FOOD.DESSERT_SWEETS": {FRAG: ["ice"], WSUB: ["cream"]},
 "FOOD.FAST_FOOD": {FRAG: ["hot","dog","french","fried","and","rings"], WSUB: ["pita"], REV: ["chicken","fish","onion","corn"]},
 "FOOD.INTERNATIONAL": {FRAG: ["pad","thai","spring"], WSUB: ["roll"]},
 "FOOD.IRANIAN": {FRAG: ["ghormeh","mirza","ghasemi"]},
 "FOOD.SNACKS": {FRAG: ["bar","energy","trail","mix","kernel","seed","puff","sunflower"], WSUB: ["rice","cake","tortilla","cheese"], REV: ["potato","pumpkin","beef"]},
 "SPACE.SOLAR_SYSTEM": {FRAG: ["dwarf","ring","solar","system"]},
 "SPACE.STARS_CONSTELLATIONS": {FRAG: ["milky","way","north","big","dipper","little"], WSUB: ["galaxy","nebula"]},
 "SPACE.GALAXIES_NEBULAE": {FRAG: ["milky","way","whirlpool","sombrero","pinwheel","crab","eagle","horsehead","ring","carina","black","hole"], WSUB: ["orion"], REAS: {"supernova":"STARS_CONSTELLATIONS","pulsar":"STARS_CONSTELLATIONS"}},
 "SPACE.SPACECRAFT_EQUIPMENT": {FRAG: ["space","station","suit","launch","pad","lunar","solar","panel"], WSUB: ["mars"]},
 "JOB.MEDICAL_HEALTH": {FRAG: ["medical","assistant"]},
 "JOB.ENGINEERING_TECH": {FRAG: ["software","web","data","cybersecurity","network","civil","systems"], WCAT: ["robot"]},
 "JOB.EDUCATION_SCIENCE": {FRAG: ["laboratory"], WCAT: ["school"], WSUB: ["technician"]},
 "JOB.PUBLIC_SERVICES": {FRAG: ["postal","worker","social","customs","security","prison"], WCAT: ["bus"], REV: ["pilot"]},
 "JOB.INDUSTRY_PRODUCTION": {FRAG: ["worker","assembly"], WCAT: ["factory","warehouse"]},
 "JOB.ARTS_SPORTS_ENTERTAINMENT": {WCAT: ["soccer","basketball","tennis"]},
 "OBJECT.HOUSEHOLD": {FRAG: ["cleaner","washing","machine","air","conditioner"]},
 "OBJECT.TOOLS_EQUIPMENT": {FRAG: ["measure","roller"], WSUB: ["tape"]},
 "OBJECT.ELECTRONICS": {FRAG: ["mobile","game"]},
 "OBJECT.STATIONERY_MISC": {WCAT: ["water"]},
 "BODY_PART.EXTERNAL": {WSUB: ["stomach"]},
 "BODY_PART.INTERNAL": {FRAG: ["spinal","cord"]},
 "PLACE.URBAN_PLACES": {FRAG: ["bus","stop","parking","lot"]},
 "PLACE.BUILDINGS_FACILITIES": {FRAG: ["fire","police"]},
 "PLACE.HISTORICAL_PLACES": {FRAG: ["ancient","archaeological","site","old"], WSUB: ["city","town"]},
 "PLACE.RELIGIOUS_PLACES": {FRAG: ["prayer","hall"]},
 "PLACE.COMMERCIAL_PLACES": {FRAG: ["department","gas","petrol","shopping","center"], WSUB: ["station"]},
 "PLANT.TREES": {FRAG: ["tree"]},
 "PLANT.MEDICINAL": {FRAG: ["vera","lemon","balm"]},
 "PLANT.ORNAMENTAL": {FRAG: ["snake","plant","peace","spider","rubber"]},
 "VEHICLE.LAND": {FRAG: ["fire","police","engine","go"]},
 "VEHICLE.SEA": {FRAG: ["fishing","cruise","ski"], WSUB: ["jet"]},
 "VEHICLE.AIR": {FRAG: ["hot","air","balloon","fighter","passenger","cargo"]},
}
NOTES = {FRAG: "partial token of a multi-word item; not a valid answer on its own",
         WCAT: "word does not belong to this main category",
         WSUB: "valid in the category but belongs to another subcategory where it already exists",
         REV:  "valid in the main category; no existing subcategory fits it well",
         REAS: "moved to the correct subcategory"}
VALID = {"curated_candidate", "reassigned", "needs_subcategory_review"}

d = json.load(open(SRC, encoding="utf-8"))
idx = {(e["category_id"], e["subcategory_id"], e["word"]): e for e in d["entries"]}
log = []
for key, acts in RULES.items():
    cat, sub = key.split(".")
    for status, words in acts.items():
        items = words.items() if isinstance(words, dict) else [(w, None) for w in words]
        for w, target in items:
            e = idx.get((cat, sub, w))
            if e is None:
                sys.exit(f"RULE ERROR: {key} has no entry '{w}'")
            e["status"] = status; e["note"] = NOTES[status]
            if status == REAS:
                e["subcategory_id"] = target
                e["previous_subcategory_id"] = sub
                if any(x is not e and x["category_id"] == cat and x["subcategory_id"] == target and x["normalized"] == e["normalized"] for x in d["entries"]):
                    sys.exit(f"reassign duplicate: {w}")
            log.append({"word": w, "from": key, "status": status, "to": f"{cat}.{target}" if target else None})

# every WSUB entry must exist validly elsewhere in the same category
for e in d["entries"]:
    if e["status"] == WSUB:
        if not any(x is not e and x["category_id"] == e["category_id"] and x["normalized"] == e["normalized"] and x["status"] in VALID for x in d["entries"]):
            sys.exit(f"WSUB without valid home: {e['word']} {e['category_id']}.{e['subcategory_id']}")

valid = [e for e in d["entries"] if e["status"] in VALID]
d["statistics"] = {
    "total_memberships": len(d["entries"]),
    "valid_memberships": len(valid),
    "unique_words": len({e["normalized"] for e in d["entries"]}),
    "unique_valid_words": len({e["normalized"] for e in valid}),
    "by_status": dict(collections.Counter(e["status"] for e in d["entries"])),
    "by_category_valid": dict(collections.Counter(e["category_id"] for e in valid)),
}
d["schema_version"] = d.get("schema_version", "3")
json.dump(d, open(OUT, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
json.dump({"changes": log, "summary": d["statistics"]["by_status"]}, open(AUDIT, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print(json.dumps(d["statistics"]["by_status"], indent=1)); print("valid", len(valid), "unique valid", d["statistics"]["unique_valid_words"])
