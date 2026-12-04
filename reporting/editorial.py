"""Read-only editorial review leads over validated normalised records."""
import argparse
import calendar
import csv
import json
import re
import sys
from collections import Counter, defaultdict
from datetime import date
from pathlib import Path

from engine.normaliser import LIFECYCLE, normalise
from engine.validator import validate

RELATIONS = ("partOf", "follows", "causedBy", "enabledBy")
COLUMNS = ("issue", "id", "kind", "type", "path", "detail")


def finding(record, issue, detail=""):
    return dict(issue=issue, id=record["id"], kind=record["_kind"],
                type=record["type"], path=record["_path"], detail=detail)


def text_key(value):
    return " ".join(value.split()).casefold() if isinstance(value, str) else ""


def coverage(records):
    """Inspect effective values, not which authoring level supplied them."""
    rows = []
    for r in records:
        name, description = text_key(r.get("name")), text_key(r.get("description"))
        if not name:
            rows.append(finding(r, "name-missing"))
        if not description:
            rows.append(finding(r, "description-missing"))
        elif name and name == description:
            rows.append(finding(r, "description-repeats-name"))
        if r["_kind"] != "event":
            continue
        for field in ("universe", "location", "time", "evidence", "calendar"):
            if field not in r:
                rows.append(finding(r, f"{field}-missing"))
            elif r[field] == "unknown":
                rows.append(finding(r, f"{field}-unknown"))
        time = r.get("time")
        if isinstance(time, dict):
            missing = [key for key in ("start", "end")
                       if time.get(key) in (None, "unknown")]
            if missing:
                rows.append(finding(r, "time-partial", ",".join(missing)))
        if not r.get("participants"):
            rows.append(finding(r, "participants-missing"))
    return rows


def period(value):
    """Bounds of a Gregorian year, month or day; no calendar conversion."""
    if not isinstance(value, str) or not re.fullmatch(r"[0-9]{4}(-[0-9]{2}(-[0-9]{2})?)?", value):
        return None
    try:
        parts = list(map(int, value.split("-")))
        year = parts[0]
        if len(parts) == 1:
            return date(year, 1, 1), date(year, 12, 31)
        month = parts[1]
        if len(parts) == 2:
            return date(year, month, 1), date(year, month, calendar.monthrange(year, month)[1])
        day = date(*parts)
        return day, day
    except ValueError:
        return None


def time_bounds(record):
    if record.get("calendar") != "gregorian":
        return None, None
    value = record.get("time")
    if isinstance(value, dict):
        # Only interpret the documented simple bound syntax.
        if set(value) - {"start", "end"}:
            return None, None
        start, end = period(value.get("start")), period(value.get("end"))
        return start[0] if start else None, end[1] if end else None
    return period(value) or (None, None)


def alignment(records):
    """Find review leads without assigning lifecycle or participation semantics."""
    entities = [r for r in records if r["_kind"] == "entity"]
    events = [r for r in records if r["_kind"] == "event"]
    by_id = {r["id"]: r for r in records}
    linked = set()
    referenced = set()
    names = defaultdict(set)
    rows = []

    for r in entities:
        for value in [r.get("name"), r.get("label"), *r.get("aliases", [])]:
            if key := text_key(value):
                names[key].add(r["id"])
        if any(r.get(field) in by_id for field in (*LIFECYCLE, "nexusEvent")):
            referenced.add(r["id"])

    for r in events:
        referenced.update(r.get("participants", []))
        referenced.update(r[field] for field in ("universe", "location", "parent", "child")
                          if isinstance(r.get(field), str))
        for field in RELATIONS:
            for target in r.get(field, []):
                linked.update((r["id"], target))
        start, end = time_bounds(r)
        if start and end and start > end:
            rows.append(finding(r, "time-bounds-reversed"))
        for target in r.get("follows", []):
            previous = by_id[target]
            universe = r.get("universe")
            if not universe or universe == "unknown" or universe != previous.get("universe"):
                continue
            previous_start, previous_end = time_bounds(previous)
            if start and end and start > end:
                continue
            if previous_start and previous_end and previous_start > previous_end:
                continue
            if end and previous_start and end < previous_start:
                rows.append(finding(r, "follows-time-reversed", target))

    for r in events:
        if r["id"] not in linked:
            rows.append(finding(r, "event-no-explicit-links"))
    for r in entities:
        if r["id"] not in referenced:
            rows.append(finding(r, "entity-no-direct-event-reference"))
    for key, ids in sorted(names.items()):
        if len(ids) > 1:
            for identifier in sorted(ids):
                others = ", ".join(sorted(ids - {identifier}))
                rows.append(finding(by_id[identifier], "entity-name-overlap",
                                    f"{key}: {others}"))
    return rows


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("report", choices=("coverage", "alignment"))
    parser.add_argument("--catalogue", type=Path, default=Path("catalogue"))
    parser.add_argument("--path", help="Case-insensitive substring of catalogue-relative path")
    parser.add_argument("--issue", action="append", help="Exact finding code; repeat to combine")
    parser.add_argument("--format", choices=("tsv", "json"), default="tsv")
    parser.add_argument("--summary", action="store_true", help="Counts by finding code and record kind")
    args = parser.parse_args(argv)
    try:
        records = normalise(args.catalogue)
        errors = validate(records)
        if errors:
            raise ValueError("\n".join(errors))
        rows = (coverage if args.report == "coverage" else alignment)(records)
        rows = [row for row in rows
                if (not args.path or args.path.casefold() in row["path"].casefold())
                and (not args.issue or row["issue"] in args.issue)]
        rows.sort(key=lambda row: (row["issue"], row["kind"], row["path"], row["id"], row["detail"]))
        columns = COLUMNS
        if args.summary:
            counts = Counter((row["issue"], row["kind"]) for row in rows)
            rows = [dict(issue=issue, kind=kind, count=count)
                    for (issue, kind), count in sorted(counts.items())]
            columns = ("issue", "kind", "count")
        if args.format == "json":
            print(json.dumps(rows, ensure_ascii=False, indent=2))
        else:
            writer = csv.DictWriter(sys.stdout, fieldnames=columns, delimiter="\t", lineterminator="\n")
            writer.writeheader()
            writer.writerows(rows)
        return 0
    except (ValueError, OSError) as exc:
        print(str(exc), file=sys.stderr)
        return 1


if __name__ == "__main__":
    sys.exit(main())
