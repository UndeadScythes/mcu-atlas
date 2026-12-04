import json

from reporting.editorial import alignment, coverage, main, period


def entity(identifier, **fields):
    return dict(id=identifier, _kind="entity", _path="entities.yaml",
                type="character", **fields)


def event(identifier, **fields):
    return dict(id=identifier, _kind="event", _path="scene.yaml",
                type="meeting", version=0, **fields)


def codes(rows, identifier):
    return {r["issue"] for r in rows if r["id"] == identifier}


def test_coverage_distinguishes_missing_unknown_and_partial():
    rows = coverage([
        entity("a", name="A", description=" a "),
        event("b", name="B", description="A meeting", time="unknown",
              universe="sacred", calendar="gregorian", location="unknown",
              evidence="observed", participants=["a"]),
        event("c", time={"start": "2020"}),
    ])
    assert codes(rows, "a") == {"description-repeats-name"}
    assert codes(rows, "b") == {"time-unknown", "location-unknown"}
    assert {"name-missing", "description-missing", "time-partial",
            "participants-missing", "evidence-missing"} <= codes(rows, "c")
    assert "time-missing" not in codes(rows, "c")


def test_alignment_counts_incoming_links_and_nonparticipant_references():
    rows = alignment([
        entity("a", name="Alice", aliases=["Shared"]),
        entity("b", name=" shared "),
        entity("place"),
        entity("c", creation="first"),
        event("first", participants=["a"], location="place"),
        event("second", follows=["first"]),
        event("isolated"),
    ])
    assert codes(rows, "a") == {"entity-name-overlap"}
    assert codes(rows, "b") == {"entity-name-overlap", "entity-no-direct-event-reference"}
    assert not codes(rows, "place")
    assert not codes(rows, "c")
    assert not codes(rows, "first")
    assert not codes(rows, "second")
    assert codes(rows, "isolated") == {"event-no-explicit-links"}


def test_chronology_only_flags_definite_reversals_in_same_context():
    def dated(identifier, time, universe="sacred", calendar="gregorian", **kw):
        return event(identifier, time=time, universe=universe, calendar=calendar, **kw)

    rows = alignment([
        dated("late", "2020-02"),
        dated("early", "2019", follows=["late"]),
        dated("overlap", "2020", follows=["late"]),
        dated("other", "2019", universe="branch", follows=["late"]),
        dated("unknown", "unknown", follows=["late"]),
        dated("custom", "2019", calendar="other", follows=["late"]),
        dated("open", {"end": "2019"}, follows=["late"]),
        dated("reversed", {"start": "2021", "end": "2020"}),
        dated("boundary", "-infinity", follows=["late"]),
    ])
    assert {r["id"] for r in rows if r["issue"] == "follows-time-reversed"} == {"early", "open"}
    assert {r["id"] for r in rows if r["issue"] == "time-bounds-reversed"} == {"reversed"}
    assert period("2020-02")[1].day == 29
    assert period("2020-02-30") is None
    assert period("0000") is None


def test_cli_normalises_inheritance_and_implicit_events(tmp_path, capsys):
    (tmp_path / "defaults.yaml").write_text("version: 0\\ncalendar: gregorian\\n".replace("\\n", "\n"))
    (tmp_path / "person.yaml").write_text(
        "id: p\\ntype: character\\nname: Person\\nbirth:\\n  time: '2000'\\n".replace("\\n", "\n"))
    assert main(["coverage", "--catalogue", str(tmp_path), "--format", "json"]) == 0
    rows = json.loads(capsys.readouterr().out)
    assert "calendar-missing" not in codes(rows, "p.birth")
    assert "participants-missing" not in codes(rows, "p.birth")
    assert "description-missing" in codes(rows, "p.birth")
    assert main(["coverage", "--catalogue", str(tmp_path), "--summary",
                 "--issue", "description-missing", "--format", "json"]) == 0
    assert json.loads(capsys.readouterr().out) == [
        {"issue": "description-missing", "kind": "entity", "count": 1},
        {"issue": "description-missing", "kind": "event", "count": 1},
    ]
