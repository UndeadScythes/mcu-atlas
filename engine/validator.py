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
    semantic_contracts = {}
    for path in (ONTOLOGY / "events").glob("*/v*.yaml"):
        contract = read(path)
        Draft202012Validator.check_schema(contract)
        semantic_contracts[(path.parent.name, int(path.stem[1:]))] = Draft202012Validator(contract)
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
                semantic = semantic_contracts.get((record.get("type"), version))
                if semantic is None:
                    errors.append(f"{identifier}: unsupported semantic version {version}")
                else:
                    for error in semantic.iter_errors(record):
                        errors.append(f"{identifier}: semantic schema: {error.json_path}: {error.message}")
                    if version == 1 and record.get("type") in ("combination", "decoupling"):
                        for role in ("parent", "child"):
                            if role in record:
                                ref(record, role, record[role], "entity")
                                if isinstance(record.get("participants"), list) and record[role] not in record["participants"]:
                                    errors.append(f"{identifier}: {role} must also be a participant")
                        if "parent" in record and record.get("parent") == record.get("child"):
                            errors.append(f"{identifier}: spatial parent and child must be distinct")
        else:
            for error in entity_contract.iter_errors(record):
                errors.append(f"{identifier}: entity schema: {error.json_path}: {error.message}")
        for field, kind, entity_type in (("universe", "entity", "universe"), ("location", "entity", None), ("within", "entity", "location")):
            if field in record:
                ref(record, field, record[field], kind, entity_type)
        for field in ("source", "depictedIn"):
            if isinstance(record.get(field), list):
                for value in record[field]:
                    ref(record, field, value, "entity", "production")
        for field in ("participants", "partOf", "follows", "causedBy", "enabledBy"):
            if field not in record:
                continue
            values = record[field]
            if not isinstance(values, list):
                errors.append(f"{identifier}: {field} must be a list")
                continue
            for value in values:
                ref(record, field, value, "entity" if field == "participants" else "event")
        if record["_kind"] == "entity":
            for field, kind in (("variantOf", "entity"), ("nexusEvent", "event")):
                if field in record:
                    ref(record, field, record[field], kind)
            for field in LIFECYCLE:
                if field in record:
                    ref(record, field, record[field], "event")
    # Variant families are directed towards a reference entity, not timeline ancestry.
    checked = set()
    for identifier, record in by_id.items():
        if record["_kind"] != "entity" or identifier in checked:
            continue
        chain = []
        seen = set()
        node = identifier
        while node not in checked:
            if node in seen:
                errors.append("Circular variantOf: " + " -> ".join(chain[chain.index(node):] + [node]))
                break
            target = by_id.get(node)
            if not target or target["_kind"] != "entity":
                break
            chain.append(node)
            seen.add(node)
            parent = target.get("variantOf")
            if not isinstance(parent, str):
                break
            node = parent
        checked.update(chain)
    # Containment is structural; causal and temporal links are not checked for cycles.
    done = set()
    active = set()
    for identifier, record in by_id.items():
        if record["_kind"] != "event" or identifier in done:
            continue
        stack = [(identifier, False)]
        path = []
        while stack:
            node, leaving = stack.pop()
            if leaving:
                active.remove(node)
                path.pop()
                done.add(node)
                continue
            if node in active:
                errors.append("Circular partOf: " + " -> ".join(path[path.index(node):] + [node]))
                continue
            if node in done:
                continue
            active.add(node)
            path.append(node)
            stack.append((node, True))
            parents = by_id[node].get("partOf", [])
            if isinstance(parents, list):
                stack.extend((p, False) for p in reversed(parents)
                             if isinstance(p, str) and p in by_id and by_id[p]["_kind"] == "event")
    return errors
