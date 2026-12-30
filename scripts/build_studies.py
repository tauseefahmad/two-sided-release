"""Build data/studies.json from the spreadsheets in extraction/ and check it.

Each paper has its own spreadsheet in extraction/papers/ (open it in Excel, LibreOffice
or Google Sheets). Every row has the columns

    section, field, text, where, url, reading_1, reading_2

and the sections, from top to bottom, are:

    paper          one row per detail: id, short, citation, doi, url, verdict, design_...
    H, O, C, E     field = summary, point, variable (O only) or source (with where and url)
    sides          field = question
    reading        field = label, then verdict; the first reading is reading_1, the second reading_2
    for, against   field = item: one both-sides item, with where and url; put x under
                   reading_1 / reading_2 if that reading counts the item
    chart          field = label, invader, reference, reference_label, unit, direction
    hi_knowledge   field = code, verdict, note

For chart, reading and hi_knowledge, a new entry starts at its first field
(label, label and code). Rows keep their order: the app shows statements in table order.

Shared files in extraction/: differences.csv, hypothesis.csv, hierarchy.csv.
To add a paper, copy one paper file, rename it and replace its rows.

Usage:
    python scripts/build_studies.py           check, then write data/studies.json
    python scripts/build_studies.py --check   only check; also report if studies.json is out of date
"""
import csv
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "extraction"
OUT = ROOT / "data" / "studies.json"

LENSES = ["H", "O", "C", "E"]
SECTIONS = {"paper", "H", "O", "C", "E", "sides", "reading", "for", "against", "chart", "hi_knowledge"}
PAPER_FIELDS = ["id", "short", "authors_short", "citation", "doi", "url", "alt_url", "access", "color",
                "invader", "enemy_type", "verdict", "verdict_label", "design_type", "design_realism",
                "design_sites", "design_n", "design_stats", "design_year"]
LENS_FIELDS = {"summary", "point", "variable", "source"}
GROUPS = {"chart": ["label", "invader", "reference", "reference_label", "unit", "direction"],
          "reading": ["label", "verdict"],
          "hi_knowledge": ["code", "verdict", "note"]}
VERDICTS = {"supports", "contradicts", "neutral"}
HIK_VERDICTS = {"Supported", "Questioned", "Undecided"}
HIK_CODE = re.compile(r"^(P )?(HA|AN|INi)(I|D)?[sg]?$")
DOI = re.compile(r"^10\.\d{4,9}/\S+$")
KINDS = {"meaning", "measurement", "context"}
DIRECTIONS = {"lower_supports", "higher_supports"}

errors = []


def need(cond, msg):
    if not cond:
        errors.append(msg)


def table(path):
    """Read one CSV file into a list of dicts, with surrounding spaces removed."""
    with open(path, encoding="utf-8-sig", newline="") as fh:
        rows = [{k.strip(): (v or "").strip() for k, v in row.items()} for row in csv.DictReader(fh)]
    for i, row in enumerate(rows, start=2):  # row 1 is the header
        row["_at"] = f"{path.name} row {i}"
    return rows


def number(text, where):
    try:
        return float(text) if "." in text else int(text)
    except ValueError:
        need(False, f"{where}: '{text}' is not a number")
        return 0


def groups(rows, section):
    """Collect grouped rows (chart, reading, hi_knowledge) into entries; a new entry starts at the first field."""
    fields = GROUPS[section]
    entries = []
    for r in rows:
        need(r["field"] in fields, f"{r['_at']}: field in '{section}' must be one of {fields}, not '{r['field']}'")
        if r["field"] == fields[0]:
            entries.append({"_at": r["_at"]})
        elif not entries:
            need(False, f"{r['_at']}: '{section}' must start with a '{fields[0]}' row")
            continue
        entries[-1][r["field"]] = r["text"]
    for e in entries:
        missing = [f for f in fields if f not in e]
        need(not missing, f"{e['_at']}: {section} entry is missing {missing}")
    return entries


def read_paper(path):
    rows = table(path)
    for r in rows:
        need(r["section"] in SECTIONS, f"{r['_at']}: unknown section '{r['section']}'")
    by = {sec: [r for r in rows if r["section"] == sec] for sec in SECTIONS}

    info = {}
    for r in by["paper"]:
        need(r["field"] in PAPER_FIELDS, f"{r['_at']}: unknown paper field '{r['field']}'")
        info[r["field"]] = r["text"]

    s = {"id": info.get("id", path.stem)}
    for f in ["short", "color", "citation", "authors_short", "doi", "url"]:
        s[f] = info.get(f, "")
    if info.get("alt_url"):
        s["alt_url"] = info["alt_url"]
    for f in ["access", "invader", "enemy_type", "verdict", "verdict_label"]:
        s[f] = info.get(f, "")
    s["hik_coding"] = [{k: e.get(k, "") for k in GROUPS["hi_knowledge"]} for e in groups(by["hi_knowledge"], "hi_knowledge")]

    for L in LENSES:
        mine = by[L]
        for r in mine:
            need(r["field"] in LENS_FIELDS, f"{r['_at']}: field in {L} must be one of {sorted(LENS_FIELDS)}, not '{r['field']}'")
            need(r["field"] != "variable" or L == "O", f"{r['_at']}: variables belong to section O")
        summaries = [r["text"] for r in mine if r["field"] == "summary"]
        need(len(summaries) == 1, f"{path.name}: section {L} needs exactly one summary row")
        block = {"summary": summaries[0] if summaries else ""}
        if L == "O":
            block["variables"] = [r["text"] for r in mine if r["field"] == "variable"]
        block["points"] = [r["text"] for r in mine if r["field"] == "point"]
        block["sources"] = [{"where": r["where"], "url": r["url"]} for r in mine if r["field"] == "source"]
        s[L] = block

    s["metrics"] = [{"label": e.get("label", ""), "invader": number(e.get("invader", "0"), e["_at"]),
                     "reference": number(e.get("reference", "0"), e["_at"]), "reference_label": e.get("reference_label", ""),
                     "unit": e.get("unit", ""), "direction": e.get("direction", "")} for e in groups(by["chart"], "chart")]
    s["design"] = {k: info.get(f"design_{k}", "") for k in ["type", "realism", "sites", "n", "stats", "year"]}

    questions = [r["text"] for r in by["sides"] if r["field"] == "question"]
    sides = {"question": questions[0] if questions else ""}
    for side in ("for", "against"):
        for r in by[side]:
            need(r["field"] == "item", f"{r['_at']}: field in '{side}' must be 'item'")
        sides[side] = [{"text": r["text"], "where": r["where"], "url": r["url"]} for r in by[side]]
    readings = []
    for n, e in enumerate(groups(by["reading"], "reading"), start=1):
        col = f"reading_{n}"
        counts = {side: [k for k, r in enumerate(by[side]) if r.get(col, "").lower() == "x"] for side in ("for", "against")}
        readings.append({"label": e.get("label", ""), "verdict": e.get("verdict", ""), "counts": counts})
    sides["readings"] = readings
    s["sides"] = sides
    return s


def assemble():
    """Read all spreadsheets and return the data in the shape the app expects."""
    studies = [read_paper(p) for p in sorted((SRC / "papers").glob("*.csv"))]

    differences = [{"id": x["id"], "kind": x["kind"], "title": x["title"], "text": x["text"],
                    "studies": x["studies"].split(), "lens": x["lens"]} for x in table(SRC / "differences.csv")]

    hyp, explanation = {}, []
    for row in table(SRC / "hypothesis.csv"):
        if row["field"] == "explanation":
            explanation.append(row["value"])
        else:
            hyp[row["field"]] = row["value"]
    hierarchy = {"compared": [], "indicator": [], "enemies": []}
    for h in table(SRC / "hierarchy.csv"):
        need(h["group"] in hierarchy, f"{h['_at']}: group must be one of {list(hierarchy)}")
        entry = {"code": h["code"], "label": h["label"]}
        if h["text"]:
            entry["text"] = h["text"]
        hierarchy.setdefault(h["group"], []).append(entry)
    hypothesis = {"id": hyp.get("id", ""), "name": hyp.get("name", ""), "definition": hyp.get("definition", ""),
                  "definition_source": {"label": hyp.get("definition_source_label", ""), "url": hyp.get("definition_source_url", "")},
                  "older_definition": hyp.get("older_definition", ""), "explanation": explanation, "hierarchy": hierarchy}

    return {"hypothesis": hypothesis, "studies": studies, "differences": differences, "thesis": hyp.get("thesis", "")}


def check(data):
    """Content checks on the assembled data."""
    def check_source(src, where):
        need(src.get("where"), f"{where}: source without a location")
        need(src.get("url", "").startswith("https://"), f"{where}: source link must start with https://")

    ids = [s["id"] for s in data["studies"]]
    need(ids, "no paper files found in extraction/papers/")
    need(len(set(ids)) == len(ids), "study ids are not unique")

    for s in data["studies"]:
        sid = s["id"]
        for field in ["short", "color", "citation", "authors_short", "doi", "url", "access",
                      "invader", "enemy_type", "verdict_label"]:
            need(s.get(field), f"{sid}: missing '{field}'")
        need(DOI.match(s["doi"]), f"{sid}: DOI looks wrong: {s['doi']}")
        need(s["verdict"] in VERDICTS, f"{sid}: verdict must be one of {sorted(VERDICTS)}")

        for L in LENSES:
            need(s[L]["summary"], f"{sid}.{L}: missing summary")
            need(s[L]["points"], f"{sid}.{L}: no extracted points")
            need(s[L]["sources"], f"{sid}.{L}: no source locations")
            for i, src in enumerate(s[L]["sources"]):
                check_source(src, f"{sid}.{L} source {i + 1}")

        for c in s["hik_coding"]:
            need(HIK_CODE.match(c["code"]), f"{sid}: unknown Hi Knowledge code {c['code']}")
            need(c["verdict"] in HIK_VERDICTS, f"{sid}: Hi Knowledge verdict must be one of {sorted(HIK_VERDICTS)}")

        # every number shown in a chart must also appear in the extracted evidence text
        evidence_text = " ".join(s["E"]["points"] + [x["text"] for side in ("for", "against") for x in s["sides"][side]])
        for m in s["metrics"]:
            need(m["direction"] in DIRECTIONS, f"{sid}: metric '{m['label']}' has an unknown direction")
            for key in ("invader", "reference"):
                v = m[key]
                if v == 1:  # a reference set to 1 is a ratio baseline, not a reported value
                    continue
                shown = f"{v:g}"
                need(re.search(rf"(?<![\d.]){re.escape(shown)}(?![\d])", evidence_text),
                     f"{sid}: chart value {shown} ('{m['label']}') not found in the evidence text")

        need(s["sides"]["question"], f"{sid}: missing both-sides question")
        for side in ("for", "against"):
            need(s["sides"][side], f"{sid}: no '{side}' items")
            for i, item in enumerate(s["sides"][side]):
                need(item["text"], f"{sid} {side} item {i + 1}: missing text")
                check_source(item, f"{sid} {side} item {i + 1}")
        need(len(s["sides"]["readings"]) == 2, f"{sid}: expected 2 readings, found {len(s['sides']['readings'])}")
        for rd in s["sides"]["readings"]:
            need(rd["counts"]["for"] or rd["counts"]["against"], f"{sid}: reading '{rd['label']}' marks no items with x")

    for d in data["differences"]:
        need(d["kind"] in KINDS, f"difference {d['id']}: kind must be one of {sorted(KINDS)}")
        need(d["lens"] in LENSES, f"difference {d['id']}: lens must be one of {LENSES}")
        for sid in d["studies"]:
            need(sid in ids, f"difference {d['id']}: unknown study '{sid}'")

    need(data["thesis"], "missing thesis")
    need(data["hypothesis"]["definition"], "missing hypothesis definition")


def main():
    data = assemble()
    check(data)
    for e in errors:
        print("ERROR:", e)
    if errors:
        print(f"\n{len(errors)} problem(s) found; studies.json was not written.")
        sys.exit(1)

    text = json.dumps(data, ensure_ascii=False, indent=2)
    n_points = sum(len(s[L]["points"]) for s in data["studies"] for L in LENSES)
    n_sources = sum(len(s[L]["sources"]) for s in data["studies"] for L in LENSES)
    print(f"All checks passed: {len(data['studies'])} studies, {n_points} extracted points, "
          f"{n_sources} source locations, {len(data['differences'])} differences.")

    if "--check" in sys.argv:
        current = OUT.read_text(encoding="utf-8") if OUT.exists() else ""
        if current != text:
            print("studies.json is out of date: run the script without --check to rebuild it.")
            sys.exit(1)
        print("studies.json is up to date.")
    else:
        OUT.write_text(text, encoding="utf-8")
        print(f"Wrote {OUT.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
