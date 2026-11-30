import pytest
from engine.normaliser import normalise
from engine.validator import index, validate

def write(root, path, text):
    file = root / path
    file.parent.mkdir(parents=True, exist_ok=True)
    file.write_text(text, encoding="utf-8")

def test_context_and_implicit_events(tmp_path):
    write(tmp_path, "defaults.yaml", "version: 0\nuniverse: u\ncalendar: gregorian\n")
    write(tmp_path, "universe.yaml", "id: u\ntype: universe\n")
    write(tmp_path, "person.yaml", "id: p\ntype: character\nbirth: {}\n")
    write(tmp_path, "nested/defaults.yaml", "location: unknown\n")
    write(tmp_path, "nested/production.yaml", "id: film\n")
    write(tmp_path, "nested/scene.yaml", "events:\n- id: e\n  type: example\n  participants: [p]\n  events:\n  - id: child\n    type: example\n")
    records = normalise(tmp_path)
    by_id = index(records)
    assert not validate(records)
    assert "universe" not in by_id["u"]
    assert by_id["p"]["birth"] == "p.birth"
    assert by_id["p.birth"]["participants"] == ["p"]
    assert by_id["child"]["partOf"] == ["e"]
    assert by_id["child"]["location"] == "unknown"
    assert by_id["child"]["_production"]["id"] == "film"

def test_duplicate_ids(tmp_path):
    for name in ("a", "b"):
        write(tmp_path, name+".yaml", "id: x\ntype: character\n")
    with pytest.raises(ValueError, match="Duplicate id"):
        index(normalise(tmp_path))

def test_missing_reference(tmp_path):
    write(tmp_path, "events.yaml", "events:\n- id: e\n  type: example\n  version: 0\n  participants: [missing]\n")
    assert "unresolved participants" in validate(normalise(tmp_path))[0]

@pytest.mark.parametrize("declaration", ["e", "{event: e}"])
def test_reuse_lifecycle_event(tmp_path, declaration):
    write(tmp_path, "a.yaml", "id: a\ntype: artefact\ncreation: " + declaration + "\n")
    write(tmp_path, "e.yaml", "events:\n- id: e\n  type: creation\n  version: 0\n")
    records = normalise(tmp_path)
    assert len(records) == 2
    assert index(records)["a"]["creation"] == "e"
    assert not validate(records)

def test_common_contract(tmp_path):
    write(tmp_path, "a.yaml", "id: a\ntype: artefact\n")
    write(tmp_path, "events.yaml", "events:\n- id: p\n  type: event\n  version: 0\n- id: q\n  type: event\n  version: 0\n  location: a\n  events:\n  - id: e\n    type: event\n    partOf: [p]\n    follows: [p]\n    time: {start: '1942', end: '1945'}\n")
    records = normalise(tmp_path)
    assert not validate(records)
    assert index(records)["e"]["partOf"] == ["q", "p"]
    index(records)["e"]["time"] = 1942
    assert any("common schema" in e for e in validate(records))

def test_unsupported_version(tmp_path):
    write(tmp_path, "events.yaml", "events:\n- id: e\n  type: event\n  version: 1\n")
    assert any("unsupported semantic version" in e for e in validate(normalise(tmp_path)))

def test_entity_aliases(tmp_path):
    write(tmp_path, "a.yaml", "id: a\ntype: character\nname: Preferred\naliases: [Shared, Other]\nextra: true\n")
    write(tmp_path, "b.yaml", "id: b\ntype: artefact\naliases: [Shared]\n")
    records = normalise(tmp_path)
    assert not validate(records)
    index(records)["a"]["aliases"] = "not a list"
    assert any("entity schema" in e for e in validate(records))

def test_theorised_evidence(tmp_path):
    write(tmp_path, "events.yaml", "events:\n  - id: theory\n    type: occurrence\n    version: 0\n    evidence: theorised\n")
    assert not validate(normalise(tmp_path))

def test_universal_identity(tmp_path):
    write(tmp_path, "defaults.yaml", "universe: u\nversion: 0\n")
    write(tmp_path, "u.yaml", "id: u\ntype: universe\n")
    write(tmp_path, "s.yaml", "id: s\ntype: substance\nuniverse: universal\n")
    write(tmp_path, "events.yaml", "events:\n- id: e\n  type: occurrence\n  participants: [s]\n")
    records = normalise(tmp_path)
    assert not validate(records)
    assert index(records)["s"]["universe"] == "universal"
    assert index(records)["e"]["universe"] == "u"
    index(records)["e"]["universe"] = "universal"
    assert any("reserved for entities" in e for e in validate(records))

def test_arbitrary_metadata_preservation(tmp_path):
    write(tmp_path, "defaults.yaml", "version: 0\n")
    metadata = {"editorialNotes": ["Unresolved identity"], "nested": {"items": [1, True, None, {"x": "y"}]}, "participants": ["not-a-reference"]}
    import yaml
    write(tmp_path, "a.yaml", yaml.safe_dump({"id": "a", "type": "artefact", "metadata": metadata, "creation": {"metadata": metadata}}))
    write(tmp_path, "events.yaml", yaml.safe_dump({"events": [{"id": "e", "type": "occurrence", "version": 0, "metadata": metadata}]}))
    records = normalise(tmp_path)
    by_id = index(records)
    for identifier in ("a", "a.creation", "e"):
        assert by_id[identifier]["metadata"] == metadata
    assert not validate(records)

@pytest.mark.parametrize("field", ["birth", "creation", "death", "formation", "destruction"])
def test_lifecycle_normalised_references(tmp_path, field):
    write(tmp_path, "defaults.yaml", "version: 0\n")
    write(tmp_path, "a.yaml", f"id: a\ntype: artefact\n{field}: {{}}\n")
    records = normalise(tmp_path)
    by_id = index(records)
    assert by_id["a"][field] == f"a.{field}"
    assert not validate(records)
    by_id["a"][field] = "missing"
    assert any(f"unresolved {field}" in e for e in validate(records))
    by_id["a"][field] = "a"
    assert any(f"wrong target type for {field}" in e for e in validate(records))
    by_id["a"][field] = {}
    assert any("entity schema" in e for e in validate(records))

def test_lifecycle_merge_and_type(tmp_path):
    write(tmp_path, "defaults.yaml", "version: 0\n")
    write(tmp_path, "a.yaml", "id: a\ntype: artefact\ncreation:\n  participants: [b, a]\n  extra: retained\n")
    write(tmp_path, "b.yaml", "id: b\ntype: character\n")
    records = normalise(tmp_path)
    event = index(records)["a.creation"]
    assert event["participants"] == ["a", "b"]
    assert event["extra"] == "retained"
    assert not validate(records)
    event["type"] = "destruction"
    assert any("wrong target type for creation" in e for e in validate(records))
    write(tmp_path, "a.yaml", "id: a\ntype: artefact\ncreation: {type: destruction}\n")
    with pytest.raises(ValueError, match="conflicting lifecycle"):
        normalise(tmp_path)

def test_containment_cycles_only(tmp_path):
    write(tmp_path, "events.yaml", "version: 0\nevents:\n- id: a\n  type: example\n  causedBy: [b]\n- id: b\n  type: example\n  causedBy: [a]\n  partOf: [a]\n")
    records = normalise(tmp_path)
    assert not validate(records)
    index(records)["a"]["partOf"] = ["b"]
    assert any("Circular partOf" in e for e in validate(records))
    index(records)["a"]["partOf"] = ["a"]
    assert any("Circular partOf: a -> a" in e for e in validate(records))
