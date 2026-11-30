import pytest
from reporting.history import history, markdown

def test_direct_participation_and_inverse():
    records = [
        {"id": "p", "_kind": "entity", "_path": "p.yaml", "name": "Person", "aliases": ["Other"]},
        {"id": "a", "_kind": "event", "_path": "scene.yaml", "type": "event",
         "version": 0, "participants": ["p"], "evidence": "observed"},
        {"id": "b", "_kind": "event", "_path": "scene.yaml", "type": "event",
         "version": 0, "partOf": ["a"], "follows": ["a"]},
    ]
    report = history(records, "p")
    assert report["count"] == 1
    assert report["aliases"] == ["Other"]
    event = report["events"][0]
    assert event["contains"] == ["b"]
    assert event["precedes"] == ["b"]
    assert "time" not in event
    assert event["evidence"] == "observed"
    assert "contains" not in records[1]
    rendered = markdown(report, records)
    assert "# Person — history" in rendered
    assert "## Unknown date - a" in rendered
    assert "Participants: Person" in rendered
    with pytest.raises(ValueError, match="Unknown entity"):
        history(records, "missing")

def test_markdown_nesting():
    records = [
        {"id": "p", "_kind": "entity", "_path": "p.yaml", "name": "Person"},
        {"id": "a", "_kind": "event", "_path": "one.yaml", "type": "event",
         "version": 0, "participants": ["p"], "time": "1943", "description": "Parent"},
        {"id": "b", "_kind": "event", "_path": "two.yaml", "type": "event",
         "version": 0, "participants": ["p"], "partOf": ["a"], "description": "Child"},
    ]
    rendered = markdown(history(records, "p"), records)
    assert "## 1943 - Parent" in rendered
    assert "### Unknown date - Child" in rendered
    assert "Evidence:" not in rendered
    assert "Source:" not in rendered
