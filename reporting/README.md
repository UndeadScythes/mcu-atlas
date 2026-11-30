# Reporting

Consumes validated normalised engine records; the engine does not depend on reporting.

Run `python -m reporting history steve-rogers` for JSON or add `--format markdown` for a readable report. Both share the same direct participation projection. Order is catalogue traversal, not fictional chronology. Unknown dates are not inferred. Steve Rogers is the initial integration benchmark; Tony Stark is planned once catalogued.

Markdown uses date-description headings and location and participants only. It nests selected events under selected parents via partOf, including cross-file relationships. Multiple selected parents repeat the child; absent parents leave the event at root level. Cycles are flagged and traversal stops on the cyclic edge. Dates are not inferred or sorted; JSON retains the full flat projection and provenance.
