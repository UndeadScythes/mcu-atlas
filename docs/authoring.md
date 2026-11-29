# Authoring conventions (draft)

YAML is the initial human-readable format. Quote date strings to avoid parser-specific coercion. IDs are stable, globally unique strings; references use IDs. Exact syntax is provisional until tested against real records.

```yaml
id: example-artefact
type: artefact
name: Example artefact
creation:
  location: unknown
```

The creation shorthand asserts a creation occurrence and expands to a stable event ID (e.g. example-artefact.creation). An empty mapping asserts an occurrence with no known details; omission asserts nothing. An event reference can reuse a separately defined occurrence. Repeatable lifecycle events must have distinct IDs.

```yaml
id: example-journey
type: journey
version: 0
travellers: [example-character]
universe: sacred
time: '2013'
from:
  location: example-origin
to:
  location: example-destination
```

Journey shorthand expands into departure and arrival events with inherited context and subjective ordering. Shared coarse dates constrain both endpoints but do not assert instantaneous travel. Exact departure timestamps do not automatically become exact arrival timestamps. Explicit overrides support time, dimension and universe travel. Omitted coordinates inherit applicable context; explicit unknown suppresses inheritance. Compound events use the same contextual inheritance, with validation for inconsistent location/domain overrides.

Generic events may use descriptions and participant IDs; typed contracts may require structured roles. Sources should identify productions and scene/episode evidence, with uncertainty where appropriate. Keep unverified examples separate from confirmed catalogue facts. No mandatory event-type-specific fields at v0.
