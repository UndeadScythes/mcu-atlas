# Versioned semantics

Event types evolve independently. Omitted version means integer 0: generic record without a type-specific semantic contract. Positive versions identify immutable published contracts. The document format and engine have separate versions.

The engine may interpret old versions directly or through explicit migrations. Migrations preserve event identity and evidence and never manufacture missing knowledge. Mechanical transformations can be automated; evidence-dependent enrichment requires review. Failed migrations are useful counterexamples: revise an overly restrictive contract in a new version rather than silently rewriting the old one.

A valid newer version need not be a semantic superset of an older version. Renderers declare supported versions and required capabilities, not merely a minimum version. A creation-location renderer may accept v3 and v4 but require a known location; v4 may allow unknown locations. Requirements apply to relevant events, not unrelated catalogue records.

Unsupported-event policies: fail, warn, annotate, include generic information, or exclude with disclosure. v0 may appear as flavour text or footnotes. Unsupported events must not silently disappear from completeness-sensitive state projections.

Distinguish unrecorded, unknown, indeterminate, not applicable and known information. These status names are provisional. Report migration blockers and renderer readiness; distinguish schema validity from evidence completeness. The catalogue is the empirical test suite for the ontology.

## Demand-driven development

Start with a desired projection, identify its semantic requirements, reuse or define independent event-type contracts, and selectively enrich relevant records where evidence supports migration. Different versions may coexist indefinitely. No obligation exists to migrate unrelated events. Structural normalisation applies independently of type-specific semantic normalisation; v0 has no type-specific interpretation. Contributors may propose contracts and selective enrichment in support of a concrete consumer. The normalised catalogue remains consumer-independent.

Lifecycle shorthand is structural normalisation, not a semantic contract. A consumer may display a referenced v0 birth, creation, formation, death or destruction as an event association but must not derive a lifetime boundary from the type string or entity reference field. The same applies to reactivation and other generic events. A state projection requires explicit supported event contracts, not a vocabulary-based heuristic. Schematic association guides must not be presented as state projections.
