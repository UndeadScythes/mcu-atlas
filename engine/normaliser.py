"""Generic record expansion; no event-specific effects."""
from .loader import discover, context

LIFECYCLE = ("birth", "creation", "death", "formation", "destruction")

def normalise(root):
    records = []
    def emit(raw, inherited, production, path, event=False, parent=None):
        if not isinstance(raw, dict):
            raise ValueError(f"{path}: expected record mapping")
        ctx = inherited | context(raw)
        record = dict(raw)
        children = record.pop("events", [])
        applicable = dict(ctx)
        if not event:
            for key in ("version", "calendar", "time", "evidence", "location"):
                applicable.pop(key, None)
            if raw.get("type") == "universe":
                applicable.pop("universe", None)
        record = applicable | record
        record["_kind"] = "event" if event else "entity"
        record["_path"] = path
        if production is not None:
            record["_production"] = production
        if parent is not None:
            parents = record.get("partOf", [])
            if not isinstance(parents, list):
                raise ValueError(f"{path}: partOf must be a list")
            record["partOf"] = list(dict.fromkeys([parent, *parents]))
        records.append(record)
        if not isinstance(children, list):
            raise ValueError(f"{path}: events must be a list")
        for child in children:
            emit(child, ctx, production, path, True, record.get("id"))
        if not event:
            for kind in LIFECYCLE:
                if kind not in raw:
                    continue
                declaration = raw[kind]
                if isinstance(declaration, str):
                    continue
                if not isinstance(declaration, dict):
                    raise ValueError(f"{path}: {kind} must be an event ID or mapping")
                if "event" in declaration:
                    if set(declaration) != {"event"} or not isinstance(declaration["event"], str):
                        raise ValueError(f"{path}: invalid legacy {kind} reference")
                    record[kind] = declaration["event"]
                    continue
                generated = dict(declaration)
                identifier = f"{record['id']}.{kind}"
                if generated.get("type", kind) != kind or generated.get("id", identifier) != identifier:
                    raise ValueError(f"{path}: conflicting lifecycle type or id for {kind}")
                participants = generated.get("participants", [])
                if not isinstance(participants, list) or any(not isinstance(p, str) for p in participants):
                    raise ValueError(f"{path}: participants must be a list of identifiers")
                generated.update(id=identifier, type=kind,
                                 participants=list(dict.fromkeys([record["id"], *participants])))
                record[kind] = generated["id"]
                emit(generated, ctx, production, path, True)
    for data, inherited, production, path in discover(root):
        if "id" in data:
            emit(data, inherited, production, path)
        elif "events" in data:
            if not isinstance(data["events"], list):
                raise ValueError(f"{path}: events must be a list")
            for raw in data["events"]:
                emit(raw, inherited | context(data), production, path, True)
        else:
            raise ValueError(f"{path}: no record or events")
    return records
