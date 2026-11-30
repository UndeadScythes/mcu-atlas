"""Read-only participation projection over normalised records."""
from engine.validator import index

RELATIONS = {"partOf": "contains", "follows": "precedes",
             "causedBy": "causes", "enabledBy": "enables"}

def history(records, entity_id):
    by_id = index(records)
    entity = by_id.get(entity_id)
    if entity is None or entity["_kind"] != "entity":
        raise ValueError(f"Unknown entity: {entity_id}")
    events = [r for r in records if r["_kind"] == "event"]
    entries = []
    for event in events:
        if entity_id not in event.get("participants", []):
            continue
        entry = {k: event[k] for k in (
            "id", "type", "version", "description", "participants", "universe",
            "location", "time", "calendar", "evidence", "notes",
            "relationshipEvidence", "_path", "_production", *RELATIONS
        ) if k in event}
        for field, inverse in RELATIONS.items():
            targets = [r["id"] for r in events if event["id"] in r.get(field, [])]
            if targets:
                entry[inverse] = targets
        entries.append(entry)
    return {"entity": entity_id, "name": entity.get("name", entity.get("label", entity_id)),
            "aliases": entity.get("aliases", []),
            "order": "catalogue traversal (not fictional chronology)",
            "scope": "explicit normalised participation only",
            "count": len(entries), "events": entries}

def markdown(report, records):
    by_id = index(records)
    def name(identifier):
        record = by_id.get(identifier, {})
        return record.get("name", record.get("label", identifier))

    def time_text(event):
        value = event.get("time", "unknown")
        if isinstance(value, dict):
            value = f"{value.get('start', 'unknown')} – {value.get('end', 'unknown')}"
        if value == "unknown":
            return "Unknown date"
        calendar = event.get("calendar", "gregorian")
        return str(value) if calendar == "gregorian" else f"{value} ({calendar})"

    entries = {event["id"]: event for event in report["events"]}
    children = {identifier: [] for identifier in entries}
    roots = []
    for identifier, event in entries.items():
        parents = [p for p in event.get("partOf", []) if p in entries]
        if parents:
            for parent in parents:
                children[parent].append(identifier)
        else:
            roots.append(identifier)

    lines = [f"# {report['name']} — history", "",
             f"{report['count']} distinct events. Catalogue traversal order; not a verified chronology.", ""]
    if report["aliases"]:
        lines += ["Aliases: " + ", ".join(report["aliases"]), ""]
    shown = set()

    def render(identifier, depth, ancestors):
        if identifier in ancestors:
            lines.extend(["*Containment cycle omitted.*", ""])
            return
        event = entries[identifier]
        shown.add(identifier)
        heading = f"{time_text(event)} - {event.get('description', identifier)}"
        if depth <= 6:
            lines.append(f"{'#' * depth} {heading}")
        else:
            lines.append(f"**{heading}** (nesting level {depth - 1})")
        lines.extend(["",
                      f"- Location: {name(event.get('location', 'unknown'))}",
                      f"- Participants: {', '.join(map(name, event.get('participants', []))) or 'unknown'}",
                      ""])
        for child in children[identifier]:
            render(child, depth + 1, ancestors | {identifier})

    for root in roots:
        render(root, 2, set())
    for identifier in entries:
        if identifier not in shown:
            lines.extend(["*Unrooted containment group:*", ""])
            render(identifier, 2, set())
    return "\n".join(lines)
