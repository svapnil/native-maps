import json
from pathlib import Path

records = json.loads(
    Path("research/cache/matched-research-v3.json").read_text()
)

pilot = {
    "Šəwanháki": {
        "pronunciation": (
            "shoe-an-HUCK-ee\n"
            "Approximate American English pronunciation."
        ),
        "etymology": (
            "Ləná:p:e: li:xsəwák:ən (Lenape language)\n\n"
            "Šəwanháki (Shëwànhaki)\n"
            "‘Salty place’\n"
            "Dialect: Wənā́mi (Unami)\n"
            "Source: Talking Lenape Dictionary.\n\n"
            "Sēwanháki (Sḗwan-háki)\n"
            "‘Place of shells’\n"
            "Dialect: Munsee or Unami, uncertain.\n"
            "Alternative source attribution pending."
        ),
        "notes": (
            "Indigenous names for Long Island include "
            "Šəwanháki, Paumanok, Metouac and "
            "Kawehnohkwésne.\n\n"
            "The Dutch name Lange Eylandt is recorded "
            "by 1616 according to the research notes."
        )
    },
    "Mparntwe": {
        "etymology": "Language: Eastern Arrernte.",
        "notes": (
            "Indigenous name for Alice Springs, "
            "Northern Territory, Australia."
        )
    }
}

output = []

for name, fields in pilot.items():
    hits = [
        r for r in records
        if name in r["place"]["name"].splitlines()
    ]

    if len(hits) != 1:
        raise SystemExit(
            f"Expected one record for {name}, found {len(hits)}"
        )

    r = hits[0]
    p = r["place"]

    evidence = [
        e for e in r["research_candidates"]
        if name in e.get("map_name_variants", [])
    ]

    if not evidence:
        raise SystemExit(f"No name-specific evidence for {name}")

    output.append({
        "name": p["name"],
        "kind": p["kind"],
        "lat": p["lat"],
        "lon": p["lon"],
        **fields,
        "sources": "\n".join(sorted({
            e["document"] for e in evidence
        })),
        "status": "pilot"
    })

    print("ENHANCED:", repr(p["name"]))

Path("data/enhancements/pilot.json").write_text(
    json.dumps(output, ensure_ascii=False, indent=2) + "\n"
)

print(f"SUCCESS: {len(output)} enhanced places saved.")
