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
    assert not validate(records)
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


def test_mixed_document_context_and_references(tmp_path):
    write(tmp_path, "defaults.yaml", "version: 0\nuniverse: u\ncalendar: gregorian\n")
    write(tmp_path, "scene.yaml", """time: '1943'
location: room
entities:
- id: u
  type: universe
- id: room
  type: location
- id: device
  type: artefact
  creation: {}
events:
- id: discovery
  type: discovery
  participants: [device]
""")
    records = normalise(tmp_path)
    by_id = index(records)
    assert not validate(records)
    assert by_id["device"]["_kind"] == "entity"
    assert by_id["device"]["universe"] == "u"
    assert "time" not in by_id["device"]
    assert "location" not in by_id["device"]
    assert by_id["device.creation"]["time"] == "1943"
    assert by_id["discovery"]["_kind"] == "event"
    assert by_id["discovery"]["location"] == "room"
    assert by_id["discovery"]["time"] == "1943"


def test_entity_collection_equivalent_to_standalone(tmp_path):
    write(tmp_path, "a.yaml", "id: a\ntype: artefact\ncreation: {}\nversion: 0\n")
    first = normalise(tmp_path)
    write(tmp_path, "a.yaml", "entities:\n- id: a\n  type: artefact\n  creation: {}\n  version: 0\n")
    assert normalise(tmp_path) == first


def test_mixed_document_duplicate_identifier(tmp_path):
    write(tmp_path, "a.yaml", "id: a\ntype: artefact\n")
    write(tmp_path, "scene.yaml", "entities:\n- id: a\n  type: artefact\nevents: []\n")
    with pytest.raises(ValueError, match="Duplicate id"):
        index(normalise(tmp_path))


@pytest.mark.parametrize("key", ["entities", "events"])
def test_malformed_document_collections(tmp_path, key):
    write(tmp_path, "scene.yaml", f"{key}: {{}}\n")
    with pytest.raises(ValueError, match=f"{key} must be a list"):
        normalise(tmp_path)


def test_reject_ambiguous_standalone_entity_collection(tmp_path):
    write(tmp_path, "scene.yaml", "id: a\ntype: artefact\nentities: []\n")
    with pytest.raises(ValueError, match="standalone entity"):
        normalise(tmp_path)


def test_reject_nested_entity_collection(tmp_path):
    write(tmp_path, "scene.yaml", "events:\n- id: a\n  type: event\n  entities: []\n")
    with pytest.raises(ValueError, match="document root"):
        normalise(tmp_path)


def test_variant_references_and_optional_nexus(tmp_path):
    write(tmp_path, "mixed.yaml", """version: 0
entities:
- id: original
  type: character
- id: variant
  type: character
  variantOf: original
  nexusEvent: divergence
- id: further
  type: character
  variantOf: variant
events:
- id: divergence
  type: occurrence
""")
    records = normalise(tmp_path)
    by_id = index(records)
    assert not validate(records)
    by_id["variant"]["nexusEvent"] = "original"
    assert any("wrong target type for nexusEvent" in e for e in validate(records))
    by_id["variant"]["nexusEvent"] = "missing"
    assert any("unresolved nexusEvent" in e for e in validate(records))
    del by_id["variant"]["nexusEvent"]
    by_id["variant"]["variantOf"] = "divergence"
    assert any("wrong target type for variantOf" in e for e in validate(records))
    by_id["variant"]["variantOf"] = "missing"
    assert any("unresolved variantOf" in e for e in validate(records))
    by_id["variant"]["variantOf"] = "variant"
    assert any("Circular variantOf" in e for e in validate(records))
    by_id["variant"]["variantOf"] = "further"
    assert any("Circular variantOf" in e for e in validate(records))

@pytest.mark.parametrize("event_type", ["combination", "decoupling"])
def test_spatial_relationship_v1(tmp_path, event_type):
    write(tmp_path, "scene.yaml", f"""entities:
- id: carrier
  type: character
- id: cargo
  type: artefact
events:
- id: e
  type: {event_type}
  version: 1
  parent: carrier
  child: cargo
  participants: [carrier, cargo]
""")
    records = normalise(tmp_path)
    assert not validate(records)
    e = index(records)["e"]
    e["parent"] = "cargo"
    assert any("must be distinct" in error for error in validate(records))
    e["parent"] = "missing"
    assert any("unresolved parent" in error for error in validate(records))
    e["parent"] = "e"
    assert any("wrong target type for parent" in error for error in validate(records))
    e["parent"] = "carrier"
    e["participants"] = ["cargo"]
    assert any("parent must also be a participant" in error for error in validate(records))
    del e["child"]
    assert any("semantic schema" in error for error in validate(records))


def test_production_fields_normalise_and_do_not_infer_depiction(tmp_path):
    write(tmp_path, "defaults.yaml", "universe: u\nversion: 0\n")
    write(tmp_path, "u.yaml", "id: u\ntype: universe\n")
    write(tmp_path, "productions.yaml", "entities:\n- id: film\n  type: production\n- id: other\n  type: production\n")
    write(tmp_path, "nested/defaults.yaml", "source: film\n")
    write(tmp_path, "nested/scene.yaml", """entities:
- id: person
  type: character
  depictedIn: film
  birth: {}
events:
- id: event
  type: occurrence
  depictedIn: [film, other]
  events:
  - id: child
    type: occurrence
    source: other
- id: reported
  type: occurrence
  evidence: reported
""")
    records = normalise(tmp_path)
    by_id = index(records)
    assert not validate(records)
    assert "universe" not in by_id["film"]
    assert "source" not in by_id["film"]
    assert by_id["person"]["depictedIn"] == ["film"]
    assert by_id["person.birth"]["source"] == ["film"]
    assert "depictedIn" not in by_id["person.birth"]
    assert by_id["event"]["depictedIn"] == ["film", "other"]
    assert by_id["child"]["source"] == ["other"]
    assert "depictedIn" not in by_id["child"]
    assert by_id["reported"]["source"] == ["film"]
    assert "depictedIn" not in by_id["reported"]


@pytest.mark.parametrize("field", ["source", "depictedIn"])
@pytest.mark.parametrize("value", ["missing", "person", "[]", "[film, film]", "''", "null", "42"])
def test_invalid_production_references(tmp_path, field, value):
    write(tmp_path, "records.yaml", f"""version: 0
entities:
- id: film
  type: production
- id: person
  type: character
events:
- id: occurrence
  type: event
  {field}: {value}
""")
    assert any(field in error for error in validate(normalise(tmp_path)))


def test_image_annotations_are_optional_and_not_inherited(tmp_path):
    write(tmp_path, "defaults.yaml", "version: 0\n")
    write(tmp_path, "records.yaml", """entities:
- id: person
  type: character
  images:
  - url: https://example.org/image.png
    sourceUrl: https://example.org/source
    license: unknown
  birth: {}
events:
- id: scene
  type: occurrence
  images:
  - url: https://example.org/approved.png
    sourceUrl: https://example.org/source
    caption: Example
    credit: Example photographer
    license: CC BY 4.0
    licenseUrl: https://example.org/license
    embed: true
  events:
  - id: child
    type: occurrence
""")
    records = normalise(tmp_path)
    by_id = index(records)
    assert not validate(records)
    assert by_id["person"]["images"][0]["license"] == "unknown"
    assert by_id["scene"]["images"][0]["embed"] is True
    assert "images" not in by_id["person.birth"]
    assert "images" not in by_id["child"]


@pytest.mark.parametrize("kind", ["entity", "event"])
@pytest.mark.parametrize("images", [
    "https://example.org/image.png",
    "[]",
    "[{url: 'https://example.org/image.png'}]",
    "[{url: 'javascript:alert(1)', sourceUrl: 'https://example.org/source'}]",
    "[{url: 'http://example.org/image.png', sourceUrl: 'https://example.org/source'}]",
    "[{url: 'https://example.org/image.png', sourceUrl: 'https://example.org/source', embed: true}]",
    "[{url: 'https://example.org/image.png', sourceUrl: 'https://example.org/source', embed: true, credit: Example, license: unknown, licenseUrl: 'https://example.org/license'}]",
])
def test_invalid_image_annotations(tmp_path, kind, images):
    declaration = f"id: example\ntype: example\nimages: {images}\n"
    if kind == "event":
        declaration = "version: 0\nevents:\n- " + declaration.replace("\n", "\n  ").rstrip() + "\n"
    write(tmp_path, "example.yaml", declaration)
    assert any("images" in error for error in validate(normalise(tmp_path)))
