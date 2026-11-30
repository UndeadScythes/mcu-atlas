# Catalogue browser

A dependency-free static consumer of the validated normalised catalogue. No event-type interpretation is performed. Search covers all normalised fields; links match existing record IDs, and reverse references are syntactic associations, not inferred relationships. Dates are displayed without imposing chronology.

Run from the repository root:

    python -m pip install -e .
    python -m engine normalise > browser/catalogue.json
    python -m http.server 8000 --directory browser

Open http://localhost:8000. The generated JSON is a build artifact, not an authored source. GitHub Pages deployment requires Settings > Pages > Source > GitHub Actions. The workflow rebuilds on main pushes.

Timelines for every entity type (including previously unseen types) use explicit participation, direct location and lifecycle links. Comparable Gregorian scalar dates are grouped and sorted; within a group no chronology is asserted. Ranges and other calendars are unplaced. Optional entity-specific presentation does not infer event semantics; unknown types use the generic presentation.

The Pages build writes `catalogue-updated.txt` from the latest Git commit affecting `catalogue/`. The browser displays its relative age and the exact local timestamp on hover. Local builds without this optional file hide the indicator.
