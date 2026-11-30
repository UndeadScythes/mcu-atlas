"""Read-only participation projection over normalised records."""
from .validator import index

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
