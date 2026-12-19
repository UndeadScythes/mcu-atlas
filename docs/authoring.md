# Authoring conventions (draft)

YAML is the initial human-readable format. Quote date strings to avoid parser-specific coercion. IDs are stable, globally unique strings; references use IDs. Exact syntax is provisional until tested against real records.

```yaml
id: example-artefact
type: artefact
name: Example artefact
creation:
  location: unknown
```

The creation shorthand asserts a creation occurrence and expands to a stable event ID (e.g. example-artefact.creation). An empty mapping asserts an occurrence with no known details; omission asserts nothing. A string event ID (e.g. `creation: existing-event`) reuses a separately defined occurrence. The authoring forms apply to birth, creation, death, formation and destruction. Normalisation replaces every inline declaration with the generated event ID; normalised entity lifecycle fields are always nonempty strings referencing events. Legacy single-key `{event: existing-event}` mappings remain accepted for compatibility, but new authoring uses bare IDs. Repeatable lifecycle events must have distinct IDs. These declarations are structural occurrence references, not state transitions or existence boundaries. Generic v0 records have no type-specific semantic effects, including when referenced by lifecycle fields.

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

This v0 journey is illustrative data only. A future versioned journey contract could expand departure and arrival events, inherit context and establish subjective ordering. Such expansion is not implemented. Contextual override consistency validation is also a possible future capability.

Generic events may use descriptions and participant IDs; typed contracts may require structured roles. Sources should identify productions and scene/episode evidence, with uncertainty where appropriate. Keep unverified examples separate from confirmed catalogue facts. No mandatory event-type-specific fields at v0.

## Contextual defaults

Resolve applicable context from catalogue defaults, production defaults, scene context, parent event context, then individual event declarations, in increasing precedence. Catalogue defaults are event version 0, universe sacred and Gregorian calendar. Location defaults are production-specific; Earth is the default for Captain America: The First Avenger. Time and evidence have no global default. Omission inherits applicable context; explicit unknown suppresses inheritance. Defaults must not override known contradictory evidence or be applied to unrelated contexts. Retain provenance of inherited values where practical.

The shared loader resolves context and expands implicit events, including lifecycle declarations (leadership expansion is a possible future semantic capability), then validates the normalised records. Generated events inherit applicable context. References to existing events reuse their identity rather than duplicate them. Renderers consume normalised records. Generic participant and location enrichment does not increment an event's semantic version. Leadership observations do not imply a known appointment date.

## Filesystem organisation

Paths are human-oriented authoring and provenance aids, not record identities or ontology. Use descriptive names and arbitrary nesting; numeric prefixes may aid narrative browsing but have no fictional semantic significance. Resolve defaults.yaml recursively from ancestor directories, then file and parent-event context and individual declarations. Production metadata is separate from fictional records. Preserve source paths for traceability. Stable identifiers resolve references independently of paths; an identifier-to-path index is derived independently of rendering. Moving records may change inherited context and should be checked. The First Avenger currently uses descriptive scene filenames and production.yaml metadata; scene descriptions are comments, not parsed source metadata. Directory discovery and contextual defaults are implemented.

## Document structure

A catalogue document is either a standalone entity (root id and type, optionally with nested events and lifecycle declarations), or a wrapper containing an entities list, an events list, or both. Each collection is normalised independently using the same inherited directory and file context. Entity fields and generated lifecycle events follow the existing contextual inheritance rules. Collections must be lists of record mappings. Entity collections are allowed only at the document root of a wrapper; combining a standalone entity with a root entities collection is rejected. A standalone event must be wrapped in an events list, even if it is the only event in a file. No new record-kind discriminator is authored; normalisation derives _kind from the document structure. Identifiers remain globally unique across all files and both record kinds. File and directory names do not determine record kind.

```yaml
entities:
  - id: example-device
    type: artefact
events:
  - id: example-discovery
    type: discovery
    participants: [example-device]
```

## Common event contract

All normalised events satisfy ontology/event.yaml. Only id, type and version are mandatory. Universe references one universe; location references any one entity. Time is a quoted value at known precision or a mapping with start and/or end; calendar identifies its reference system. Explicit unknown suppresses inherited temporal or spatial context. Event evidence classifies the basis for asserting occurrence, not every field. Relationships partOf, follows, causedBy and enabledBy are lists of event IDs; nested events add their parent to partOf. Follows means chronological ordering, not immediate succession. Inverses are derived rather than authored. Existing relationshipEvidence and notes are retained as annotations. Calendar conversion and temporal consistency checks are not implemented. Containment must be acyclic; causal loops are permitted. No cycle policy is established for follows or enabledBy. Inverse projections may be derived by consumers.

## Record naming and descriptions

Both entities and events should have an editorially preferred `name` (a concise, recognisable list title) and a `description` (self-contained explanatory prose). Names need not be unique; references always use stable IDs. A description should explain relevant context, purpose and consequences where established, or an entity's nature and significance. Avoid merely repeating the name, unsupported motives, speculative connections and unnecessary spoilers. Preserve uncertainty and the distinction between plans and outcomes. These fields are descriptive, not machine-interpreted semantic roles. Names and descriptions can change without changing identity or event version.

The two fields are an editorial expectation for new and retrospectively reviewed records, not a structural requirement. Existing records and implicit events may lack either field. Do not manufacture facts or mechanically duplicate descriptions into names to fill gaps. Renderers prefer name, then legacy label, then description, then ID. Lists and links use the title; detail views expose a distinct description. Search can match both.

Entities may also declare aliases and/or an editorial label. Names and aliases may be shared by distinct entities and carry no implicit chronology or persona-adoption assertion. Alias lists contain nonempty strings without duplicates within a list. The common entity schema is open to additional fields. Explicit lifecycle references may resolve to events of any type. Inline declarations generate events of the corresponding lifecycle type. Inline lifecycle declarations merge implicit and authored participants without duplication and preserve other authored properties. Conflicting generated IDs or types are rejected.

## Variant families

An entity may declare an optional `variantOf` reference to another entity. Prefer the Sacred Timeline counterpart where known, but neither it nor any particular entity type is required. Chains are allowed; self-references and cycles are invalid. An optional `nexusEvent` references an existing event associated with the divergence, when established. It need not be present, and no event type or exact divergence date is required. Neither reference changes identity, copies participation, establishes shared history, implies physical ancestry or generates events. The reference entity and all variants remain independently addressable. Browsers may group a family by its reference root while retaining individual selection in comparative views.

## Theorised occurrences

Event evidence may be theorised when an occurrence rests on a speculative interpretation not sufficiently established by source material, including community theories. Community acceptance is distinct from evidential basis and does not establish canonical truth. Catalogue inclusion still requires editorial approval. Reports may filter evidence classifications independently; pipeline benchmark reports include all classifications, including theorised, by default.

## Record metadata and unresolved references

All entity and event records may include an optional metadata mapping with arbitrary keys and nested values. Metadata has no inherent fictional semantics; references within it do not establish relationships. Engines tolerate unknown metadata; renderers may ignore or extract it. Metadata edits do not increment event-type versions. Do not use metadata as a substitute for fictional facts needed by semantic processing.

Record established occurrences even when participant identities are unresolved. Omit unsupported references and preserve descriptive information. The optional metadata.editorialNotes list is an authoring convention for research questions, not a reserved semantic field. Resolve references later when evidence warrants it. Disposal does not imply destruction, ownership transfer or recovery.

## Contextual character embodiment

Character references may contextually denote their physical embodiment, including deceased remains. Death does not terminate referential identity. Introduce separate entities for bodies, consciousness or other aspects only where independent identity or history warrants distinction. Journey destinations may reference any entity, including a character in a consciousness transfer; do not infer physical displacement or displacement of another consciousness from such a journey.

## Editorial and consumer boundaries

Participants are optional broad associations with any entity, without implied presence, agency or awareness. Additional properties are allowed at v0 but are not formal references or semantic roles unless a supported contract defines them. Consumers choose their own projections and temporal presentation; no canonical history or sorting is required. Preserve known temporal precision and explicit ordering only where supported. Omission without a default asserts nothing. Selection and granularity are editorial choices; missing information is not inherently incorrect. Production metadata may be retained as optional provenance but consumers must not depend on it. See [modelling patterns](patterns.md).

## Planned participant/reference distinction (not yet implemented)

The agreed revision in [ontology](ontology.md#event-entity-associations--agreed-revision-implementation-pending) separates actual presence from other entity associations. In the target common contract, `participants` lists entities established as present within the event's spatiotemporal extent; `references` lists relevant entities not established as present. A discussion of an absent person, artefact or organisation references that entity; an actual encounter with it lists it as a participant. A recording may be present without its subject being present. An uncertain presence is not promoted to a participant simply because the entity is mentioned. Neither list supplies semantic roles or effects.

The current authoring and validation contract remains in force until the migration is implemented. Treat legacy participants as broad associations in the meantime; do not interpret them as proof of presence. The future audit must assess the actual occurrence, evidence and context, not merely keywords or the event type. No new field is required or emitted by this documentation change. See [refinement backlog](../REFINEMENT.md#participantreference-classification-audit--pending).

## Relative chronology presentation

Browser chronology views group explicitly linked `follows` occurrences within each visible calendar bucket, range collection or unplaced collection, and matching universe/calendar context. The projection preserves independent groups, unordered levels and cyclic constraints; it does not infer dates, causal ordering, cross-bucket placement or relationships through omitted records. The display direction is a presentation choice. No catalogue records are modified by this projection.

## Spatial relationship boundaries

Use `combination` v1 and `decoupling` v1 for occurrences that respectively begin and end a spatial dependency. Both roles must reference different entities and be included in participants. Keep the ordinary description, location, evidence and temporal constraints. For example (synthetic IDs):

```yaml
events:
- id: example-loading
  type: combination
  version: 1
  parent: example-carrier
  child: example-cargo
  participants: [example-carrier, example-cargo]
- id: example-unloading
  type: decoupling
  version: 1
  parent: example-carrier
  child: example-cargo
  participants: [example-carrier, example-cargo]
  follows: [example-loading]
```

These do not assert identity merger or ownership. Do not manufacture start/end occurrences for a known relationship with unknown boundaries. Existing catalogue migrations require editorial approval.

Use quoted whole-event time values `"-infinity"` or `"+infinity"` only when the lower or upper ordering boundary is warranted. Neither asserts a literal date, eternal existence, or internal order among events at the same boundary. Replace with better evidence when available. Unknown time remains distinct. Do not fabricate an occurrence to supply a boundary.

## Production source attribution and depiction

Both entity and event records may optionally declare `source` as a non-empty string or a list of non-empty strings, using stable IDs of `production` entities (at a granularity supported by the available evidence). For example (illustrative syntax only):

```yaml
source: captain-america-the-first-avenger-2011
```

```yaml
source:
  - captain-america-the-first-avenger-2011
  - the-avengers-2012
```

The target normalised representation is a list. Applicable contextual defaults may supply source attribution, including production-level defaults and generated events; explicit record declarations override inherited values. Include all warranted sources when overriding with multiple productions. Do not infer that unrelated or relocated records originate in a production merely from filesystem placement. Independent entity records generally need explicit attribution. Omission without an applicable default means not recorded. Keep source distinct from evidence classification, research URLs, source paths and references representing fictional presence or interaction. A production entity may also be referenced by fictional events where independently supported. Both records also support optional `depictedIn` as a single production ID or list of IDs, normalised to a list. Author only with affirmative depiction evidence; it does not inherit from contextual defaults, parent events or lifecycle declarations. Never infer an entity's depiction from source attribution alone. Preserve `appearance` for descriptive physical characteristics. Do not invent attribution to fill gaps or assume a source establishes every property of a record. Both fields resolve to production entities and appear as separate browser references. Production-specific filtering and retrospective backfill remain future work. See [ontology](ontology.md#production-source-attribution-and-depiction).

## Illustrative images (optional)

Both entities and events (including production entities) may declare a non-empty `images` list of image annotations. Omit the field when none are recorded. These are descriptive presentation metadata, not fictional references, evidence, a depiction claim, or semantic roles. They do not inherit through context, containment, lifecycle generation or variants and require no event version change.

```yaml
images:
  - url: https://example.org/image.png
    sourceUrl: https://example.org/original-publication
    caption: Illustrative description
    credit: Example rights holder
    license: unknown
```

The direct image URL and original source-page URL are required HTTPS links. Caption, alternative text (`alt`), credit, license and licenseUrl are optional. Public availability alone is not permission to reproduce a work; only record links to lawfully published material. Default display is link-only. An author may explicitly set `embed: true` only after verifying that the intended publication is permitted, with a non-unknown license or permission statement, credit and HTTPS licenseUrl pointing to the supporting terms/permission. Respect applicable attribution and other conditions; attribution and a report link are not substitutes for permission. Review uncertain, expired or changed terms before embedding. A validator checks structure, not actual rights or availability. No remote image is downloaded into the catalogue, and reporting must remain usable when a link is unavailable.

For every displayed or linked image, consumers should expose the original source and a “Report image” mechanism identifying the record ID, image entry, URL and catalogue provenance. The browser uses the normalised `_path` to link to the GitHub catalogue file and prefill a new issue for removal or correction requests; the visitor chooses whether to submit. The link targets the source file, not an author-guessed line number. No image or issue is created by catalogue normalisation.
