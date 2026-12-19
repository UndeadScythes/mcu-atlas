"""Generic record expansion; no event-specific effects."""
from .loader import discover, context

LIFECYCLE = ("birth", "creation", "death", "formation", "destruction")

def normalise(root):
    records = []
    def emit(raw, inherited, production, path, event=False, parent=None):
        if not isinstance(raw, dict):
            raise ValueError(f"{path}: expected record mapping")
        if "entities" in raw:
            raise ValueError(f"{path}: entities collection must be at document root")
        ctx = inherited | context(raw)
        record = dict(raw)
        children = record.pop("events", [])
        applicable = dict(ctx)
        if not event:
            for key in ("version", "calendar", "time", "evidence", "location"):
                applicable.pop(key, None)
            if raw.get("type") in ("universe", "production"):
                applicable.pop("universe", None)
        record = applicable | record
        for field in ("source", "depictedIn"):
            if isinstance(record.get(field), str):
                record[field] = [record[field]]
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
            if "entities" in data:
                raise ValueError(f"{path}: standalone entity cannot also declare an entities collection")
            emit(data, inherited, production, path)
        elif "entities" in data or "events" in data:
            ctx = inherited | context(data)
            for key, event in (("entities", False), ("events", True)):
                if key not in data:
                    continue
                if not isinstance(data[key], list):
                    raise ValueError(f"{path}: {key} must be a list")
                for raw in data[key]:
                    emit(raw, ctx, production, path, event)
        else:
            raise ValueError(f"{path}: no record, entities or events")
    return records
