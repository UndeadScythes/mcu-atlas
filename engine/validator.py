"""Validate generic structure and references without inventing facts."""
from .normaliser import LIFECYCLE

def index(records):
    result = {}
    for record in records:
        identifier = record.get("id")
        if not isinstance(identifier, str) or not identifier.strip():
            raise ValueError(f"{record['_path']}: missing or invalid id")
        if identifier in result:
            raise ValueError(f"Duplicate id {identifier}: {result[identifier]['_path']} and {record['_path']}")
        result[identifier] = record
    return result

def validate(records):
    by_id = index(records)
    errors = []
    def ref(record, field, value, kind=None, entity_type=None):
        if value == "unknown":
            return
        target = by_id.get(value) if isinstance(value, str) else None
        if target is None:
            errors.append(f"{record['id']}: unresolved {field}: {value!r}")
        elif (kind and target["_kind"] != kind) or (entity_type and target.get("type") != entity_type):
            errors.append(f"{record['id']}: wrong target type for {field}: {value}")
    for record in records:
        identifier = record["id"]
        if not isinstance(record.get("type"), str) or not record["type"]:
            errors.append(f"{identifier}: missing type")
        if record["_kind"] == "event":
            version = record.get("version")
            if type(version) is not int or version < 0:
                errors.append(f"{identifier}: invalid event version")
        for field, kind, entity_type in (("universe", "entity", "universe"), ("location", "entity", "location"), ("within", "entity", "location"), ("partOf", "event", None)):
            if field in record:
                ref(record, field, record[field], kind, entity_type)
        for field in ("participants", "precedes", "causes", "enables"):
            if field not in record:
                continue
            values = record[field]
            if not isinstance(values, list):
                errors.append(f"{identifier}: {field} must be a list")
                continue
            for value in values:
                ref(record, field, value, "entity" if field == "participants" else "event")
        for field in LIFECYCLE:
            declaration = record.get(field)
            if isinstance(declaration, dict) and "event" in declaration:
                ref(record, field, declaration["event"], "event")
    return errors
