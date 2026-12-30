"""Extract the freshwater subset of the Hi Knowledge enemy-release sheet.

Usage:
    python scripts/extract_hik.py Hi-K_Enemy_release.xlsx data/

Source sheet: https://v2020.hi-knowledge.org/invasion-biology/excel/Hi-K_Enemy_release.xlsx
(Jeschke & Heger, eds., 2018, Invasion Biology: Hypotheses and Evidence, CABI).
Writes data/hi-knowledge-freshwater.csv and data/hi-knowledge-summary.json.
"""
import collections
import sys
import json
import csv


from pathlib import Path

import openpyxl

COLS = {
    "authors": 0, "year": 1, "title": 2, "journal": 3, "code": 4, "verdict": 5,
    "compared": 6, "indicator": 7, "enemies": 8, "species": 25,
    "habitat": 33, "design": 34, "realism": 35, "replicates": 36,
}


def main(xlsx: str, out_dir: str) -> None:
    wb = openpyxl.load_workbook(xlsx, read_only=True, data_only=True)
    rows = [r for r in list(wb["Relevant papers"].iter_rows(values_only=True))[11:] if r[0]]
    clean = []
    for r in rows:
        rec = {k: (r[i].strip() if isinstance(r[i], str) else r[i]) for k, i in COLS.items()}
        rec["habitat"] = (rec["habitat"] or "").capitalize()
        clean.append(rec)
    fresh = [r for r in clean if r["habitat"] == "Freshwater"]

    out = Path(out_dir)
    out.mkdir(parents=True, exist_ok=True)
    with open(out / "hi-knowledge-freshwater.csv", "w", newline="", encoding="utf-8") as fh:
        w = csv.DictWriter(fh, fieldnames=list(COLS))
        w.writeheader()
        w.writerows(fresh)

    def count(recs, key):
        return dict(collections.Counter(r[key] for r in recs).most_common())

    summary = {
        "source": "https://v2020.hi-knowledge.org/invasion-biology/excel/Hi-K_Enemy_release.xlsx",
        "rows_total": len(clean),
        "papers_total": len({(r["authors"], r["year"], r["title"]) for r in clean}),
        "verdicts_total": count(clean, "verdict"),
        "habitat_total": count(clean, "habitat"),
        "rows_freshwater": len(fresh),
        "papers_freshwater": len({(r["authors"], r["year"], r["title"]) for r in fresh}),
        "verdicts_freshwater": count(fresh, "verdict"),
        "codes_freshwater": count(fresh, "code"),
        "freshwater": fresh,
    }
    with open(out / "hi-knowledge-summary.json", "w", encoding="utf-8") as fh:
        json.dump(summary, fh, ensure_ascii=False, indent=1, default=str)
    print(f"{len(clean)} rows, {len(fresh)} freshwater rows written to {out}")


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else "data")
