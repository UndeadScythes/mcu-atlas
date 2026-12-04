# Reporting

Consumes validated normalised engine records; the engine does not depend on reporting.

Run `python -m reporting history steve-rogers` for JSON or add `--format markdown` for a readable report. Both share the same direct participation projection. Order is catalogue traversal, not fictional chronology. Unknown dates are not inferred. Steve Rogers is the initial integration benchmark; Tony Stark is planned once catalogued.

Markdown uses date-description headings and location and participants only. It nests selected events under selected parents via partOf, including cross-file relationships. Multiple selected parents repeat the child; absent parents leave the event at root level. Cycles are flagged and traversal stops on the cyclic edge. Dates are not inferred or sorted; JSON retains the full flat projection and provenance.

## Editorial diagnostics

Run from the repository root (same installation as the engine):

```sh
python -m reporting.editorial coverage --summary
python -m reporting.editorial alignment --summary
python -m reporting.editorial coverage --issue time-unknown
python -m reporting.editorial coverage --path "Iron Man" --issue description-missing
python -m reporting.editorial alignment --issue follows-time-reversed --format json
```

Default output is TSV, one row per finding, with issue code, stable ID, record kind,
type, catalogue-relative source path and optional detail. JSON is available for
tooling; summary counts findings by code and record kind (not unique records).
Repeat --issue to select multiple codes. --path filters the emitted rows, not the
input catalogue: cross-production relationships still contribute to findings.

- Coverage: missing names or descriptions, descriptions equal to names
  (case/whitespace insensitive), missing event context (universe, location, time,
  evidence, calendar), explicit unknown context, partial time ranges, and no
  participants. Inherited context and implicit lifecycle occurrences are included.
- Alignment: events with neither incoming nor outgoing explicit event relationships
  (partOf, follows, causedBy, enabledBy); entities without direct event references
  (participants, universe, location, parent/child, lifecycle or nexus references);
  exact case/whitespace-normalised entity name, label or alias overlaps; reversed
  simple Gregorian time bounds and explicit follows links with strictly reversed
  comparable Gregorian placements in the same known universe. Year/month
  precision is treated as a whole period, not an invented exact date. Unknown,
  overlapping, unsupported and incomparable dates do not establish reversal.

All findings are review leads, not errors or completeness claims. Names may
legitimately overlap, events may stand alone, and omissions may reflect genuine
uncertainty or intentional scope. No chronology is inferred from file order; no
v0 event semantics, variant inheritance, or lifecycle state are assumed. The
reports do not detect unrecorded occurrences or verify evidence. They do not
modify records or act as CI quality gates. Exit status is 0 even with findings;
structural validation or execution failures return nonzero.
