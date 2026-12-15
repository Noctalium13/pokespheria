"""Run from repository root with a local copy of Vociferix/ptcgp-data/data/pull_rates as the argument."""
import json
import math
import sys
from fractions import Fraction
from pathlib import Path

REVISION = "eb6ce58efd9495c534fc6727a121ac23689f90be"

def rate(value):
    if value is None:
        return Fraction(0)
    p = Fraction(value["numerator"], value["denominator"])
    if not 0 <= p <= 1:
        raise ValueError(value)
    return p

def build(root):
    packs = []
    for path in sorted(root.glob("*/*.json")):
        data = json.loads(path.read_text(encoding="utf-8"))
        variants = data["variants"].values()
        if not variants or sum(rate(v["rate"]) for v in variants) != 1:
            raise ValueError(path)
        probabilities = {}
        for variant in variants:
            cards = variant["card_rates"]
            if not cards or any(len(slots) != variant["slot_count"] for slots in cards.values()):
                raise ValueError(path)
            for slot in zip(*cards.values()):
                if abs(sum(map(rate, slot)) - 1) > Fraction(1, 1000):
                    raise ValueError(path)
            for number, slots in cards.items():
                key = str(int(number))
                # Conditional independence within this variant. Mix variants only afterwards.
                hit = 1 - math.prod(1 - rate(p) for p in slots)
                probabilities[key] = probabilities.get(key, 0) + rate(variant["rate"]) * hit
        packs.append({"set": data["set"].replace("P-", "PROMO-"),
                      "name": data["subtitle"], "file": path.relative_to(root).as_posix(),
                      "cards": {key: round(float(p), 12) for key, p in probabilities.items() if p}})
    if len(packs) != 58 or len({(p["set"], p["name"]) for p in packs}) != 58:
        raise ValueError("Check snapshot coverage before replacing data")
    return {"revision": REVISION, "packs": packs}

if __name__ == "__main__":
    result = build(Path(sys.argv[1]))
    Path("data/pocket-odds.json").write_text(json.dumps(result, ensure_ascii=False, separators=(",", ":"))+"\n", encoding="utf-8")
