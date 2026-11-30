import pytest
from engine.history import history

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
    with pytest.raises(ValueError, match="Unknown entity"):
        history(records, "missing")
