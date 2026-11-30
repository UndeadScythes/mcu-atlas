"""Validate generic structure and references without inventing facts."""
from .normaliser import LIFECYCLE
from .loader import read
from pathlib import Path
from jsonschema import Draft202012Validator

ONTOLOGY = Path(__file__).resolve().parent.parent / "ontology"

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
    schema = read(ONTOLOGY / "event.yaml")
    Draft202012Validator.check_schema(schema)
    common = Draft202012Validator(schema)
    entity_schema = read(ONTOLOGY / "entity.yaml")
    Draft202012Validator.check_schema(entity_schema)
    entity_contract = Draft202012Validator(entity_schema)
    def ref(record, field, value, kind=None, entity_type=None):
        if field == "universe" and value == "universal" and record["_kind"] == "entity":
            return
        if field == "universe" and value == "universal":
            errors.append(f"{record['id']}: universal universe context is reserved for entities")
            return
        if value == "unknown" and field in ("universe", "location", "within"):
            return
        target = by_id.get(value) if isinstance(value, str) else None
        if target is None:
            errors.append(f"{record['id']}: unresolved {field}: {value!r}")
        elif (kind and target["_kind"] != kind) or (entity_type and target.get("type") != entity_type):
            errors.append(f"{record['id']}: wrong target type for {field}: {value}")
    for record in records:
        identifier = record["id"]
        if identifier == "universal":
            errors.append("universal is a reserved context value, not a record ID")
        if not isinstance(record.get("type"), str) or not record["type"]:
            errors.append(f"{identifier}: missing type")
        if record["_kind"] == "event":
            for error in common.iter_errors(record):
                errors.append(f"{identifier}: common schema: {error.json_path}: {error.message}")
            version = record.get("version")
            if type(version) is int and version > 0:
                errors.append(f"{identifier}: unsupported semantic version {version}")
        else:
            for error in entity_contract.iter_errors(record):
                errors.append(f"{identifier}: entity schema: {error.json_path}: {error.message}")
        for field, kind, entity_type in (("universe", "entity", "universe"), ("location", "entity", None), ("within", "entity", "location")):
            if field in record:
                ref(record, field, record[field], kind, entity_type)
        for field in ("participants", "partOf", "follows", "causedBy", "enabledBy"):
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
