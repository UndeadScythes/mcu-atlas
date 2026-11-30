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
        return str(value)
    lines = [f"# {report['name']} — history", "",
             f"{report['count']} events. Order: {report['order']}.",
             f"Scope: {report['scope']}.", ""]
    if report["aliases"]:
        lines += ["Aliases: " + ", ".join(report["aliases"]), ""]
    for event in report["events"]:
        lines += [f"## {event.get('description', event['id'])}", "",
                  f"- Time: {time_text(event)} ({event.get('calendar', 'unknown calendar')})",
                  f"- Location: {name(event.get('location', 'unknown'))}",
                  f"- Evidence: {event.get('evidence', 'unknown')}",
                  f"- Participants: {', '.join(map(name, event.get('participants', [])))}",
                  f"- Event: `{event['id']}` ({event['type']}, v{event['version']})",
                  f"- Source: `{event['_path']}`"]
        for field in (*RELATIONS, *RELATIONS.values()):
            if event.get(field):
                lines.append(f"- {field}: " + ", ".join(event[field]))
        lines.append("")
    return "\n".join(lines)
