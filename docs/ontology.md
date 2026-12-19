# Ontology — initial specification

## Cosmology
A domain is a context of existence. Within the ordinary MCU narrative, the multiverse comprises its universes; each universe comprises its physical cosmos and associated dimensions, including afterlife realms. Extra-narrative universes are a separate context, outside the narrative itself and therefore outside its multiverse and extra-multiversal domains. A timeline describes a universe's history; branching creates another universe. Shared dimensions remain possible pending evidence. The Watchers' domain and TVA are modelled outside the multiverse; their relative hierarchy is not established. The TVA has local event ordering even if outside universal time. These are working modelling conventions, not definitive canon.

## TVA terminology

Use TVA-inspired vocabulary in MCU-facing catalogue descriptions and editorial discussions, while retaining domain-independent engine concepts.

- **Sacred Timeline:** the canonical reference lineage of the catalogue.
- **Nexus Event:** an occurrence identified as a point of divergence from an established timeline.
- **Branched Timeline:** the alternative history resulting from a divergence; the corresponding universe has its own identity.
- **Variant:** an alternative counterpart of an entity, with a distinct identity where applicable. Universal entities remain shared under the existing universal identity convention.
- **Pruning:** a TVA action against a timeline or entity; the term alone does not establish destruction or a lifecycle endpoint.
- **Red Line:** a threshold described by the TVA beyond which its conventional timeline-reset methods are considered ineffective. Treat this as an in-universe account, not an engine invariant.

Distinguish a Nexus Event from the resulting cosmological branching occurrence where useful. Record their relationship only to the extent supported by evidence. A branch may diverge from another branch, not only the Sacred Timeline. TVA terminology does not make TVA assertions objectively true, nor does it require TVA observation or intervention in every branch.

These are editorial conventions, not new schema requirements or event-type semantic contracts. Preserve uncertainty about divergence points, ancestry and mechanisms.

## Identity
Every concrete entity and event has a stable unique identifier. The Sacred Timeline (Earth-616 reference lineage) is canonical for this catalogue. Parent entities retain identity when a branch forms; branch counterparts have distinct identifiers and inherit prior history through ancestry. Branches can themselves branch. Travel does not change identity. Origin and current location are distinct. Abstract identity groups counterparts without asserting a known common ancestor. Heroes and villains are not intrinsic types.

Identity continuity through modification, repair, reconstruction or replacement is a case-by-case catalogue judgement, not an automatic material or functional threshold. Modification preserves identity; destruction ends an existence and replacement introduces a distinct entity. Reconstruction may preserve or establish identity according to the evidence and agreed interpretation. Material continuity, functional continuity and perceived identity may differ. Preserve unresolved identity questions rather than forcing a classification. Engines consume these catalogue decisions rather than independently resolving Ship of Theseus cases.

## Events
An event is an occurrence worth considering, at arbitrary granularity. Events may contain constituent events, associate with any entities through broad participation, with roles only interpreted under supported contracts, and have unknown times or locations. Distinguish partOf, follows, causedBy and enabledBy. Containment is acyclic; causal loops are allowed. Generic records need no machine-interpretable effects. Birth, creation, death, formation and destruction can be declared implicitly and structurally normalised into ordinary events. Journey expansion is a possible future version-specific capability. A known occurrence with unknown details is different from no assertion that it occurred. Static classifications may be recorded directly.

## Event entity associations — agreed revision, implementation pending

Maintainer decision (2026-12-04): separate actual presence from referential relevance in the common event contract, including generic v0 events. An event occupies a spatiotemporal extent, which may be an instant, interval or region at the selected granularity; its coordinates may be unknown.

- `participants`: entity IDs for entities actually present within the event's extent, as supported by the evidence. Presence does not imply agency, awareness, causation, continuous presence throughout an interval, or a change of state.
- `references`: entity IDs relevant to the occurrence but not established as present, such as absent subjects of conversations, represented individuals, and organisations merely mentioned or represented. Do not infer presence from relevance. Preserve uncertainty about presence; a reference is not proof of absence.

An entity established as present belongs in participants rather than being duplicated merely because it is also mentioned. Retain existing location, universe, event-to-event relationships and evidence fields for their distinct purposes. Interpret presence relative to the event's actual domain, not screen appearance or narrative presentation. For broad or distributed events, assess the declared extent; presence in one constituent does not establish presence in another. No type-specific v0 effects or subjective ordering are introduced.

**Transition:** this is an agreed target, not an implemented schema or migration. Existing `participants` remain broad legacy associations, not reliable evidence of presence. The existing common schema, engine and projections are unchanged. The catalogue-wide classification audit and implementation are tracked in [REFINEMENT.md](../REFINEMENT.md). Do not assume unaudited records meet the revised meaning, or mechanically relabel associations. The common contract change is separate from event-type semantic versioning; migration and compatibility details remain to be designed.

## Time
Temporal constraints form a partial order scoped to a context: universal/domain, subjective/entity or narrative/production. Transitivity applies only within the same context. Support instants, intervals, approximate dates, bounds, relative offsets and unknown values. Default to ISO Gregorian notation; alternative calendars and clocks are first-class reference systems with optional conversion rules or anchors. Unknown conversion does not imply simultaneity or comparability. Actual experiences may be ordered subjectively independently of universal chronology; broad v0 participation does not establish such ordering. A future journey contract could connect departure and arrival subjectively, including backwards time travel.

## Evidence and state
Distinguish source observations, assertions, beliefs and inferred facts. Cite productions and scenes where possible. Contradictions and uncertainty are retained; missing facts are not false. State is a projection of relevant events and descriptive facts, not a manually maintained current-state field. Roles and versioned event contracts can define effects. Incomplete or unordered evidence may prevent unique state reconstruction.

## Standards
Investigate mappings to CIDOC CRM, OWL-Time, CRMinf and PROV-O. RDF/OWL, SPARQL and SHACL are candidates, not mandatory dependencies. No formal conformance is claimed.

## Universal identity

The reserved entity universe context `universal` denotes identity shared across universes, independent of physical presence in any particular universe. It overrides inherited universe context and is not a universe entity or an extra-multiversal location. Identical substances and manufacturing methods may have universal identity; individual physical artefacts retain distinct identities. Universal entities are not duplicated on branching. Events must not use universal as their universe context.

## Descriptive appearance

Entities may carry an optional `appearance` list of descriptive strings. These are editorial identifying characteristics, not implicit lifecycle events or assertions of permanence. Collective artefacts may retain identity independently of their constituents; extraction does not imply physical creation and dispersal need not imply constituent destruction. File placement is editorial, except for inherited metadata and provenance. Pure ID migrations should preserve normalised records modulo the identifier mapping; relocations with equivalent context should preserve semantic content modulo provenance.

## Variant family references

Optional entity `variantOf` references express editorial counterpart identity, distinct from universe ancestry. The reference root need not belong to the Sacred Timeline. An optional `nexusEvent` links a recorded divergence occurrence without implying that all members share its history or that the event is the variant's creation. Omission asserts nothing. Neither field implies temporal or lifecycle inheritance.

## Spatial dependency (phase one)

The version 1 event types `combination` and `decoupling` respectively establish and terminate a directed spatial dependency between two distinct entities, with explicit `parent` and `child` roles. Both are also generic participants. Neither event merges identities, creates or destroys entities, nor implies possession or agency. A child follows its parent's spatial location while the dependency is active. Dependencies may nest; an active spatial hierarchy must be acyclic and have at most one immediate spatial parent per child. Unresolved ordering, contradictory boundaries, and cycles must not yield a definite location. No end date is fabricated when a boundary is missing. A decoupling only terminates the relationship with its specified parent.

The initial projection reads the location of events associated with a spatial ancestor, where the dependency can be resolved from strict temporal ordering (non-overlapping Gregorian date periods or scoped explicit follows links). The resulting location is contextual/inferred, not a new event association or proof that a broadly associated ancestor was physically present. No v0 action, participation, journey, or subjective experience is inherited. Unsupported versions and incomplete boundaries limit completeness. Journey semantics are deferred. Entity location is not a manually maintained current-state field.

## Temporal ordering boundaries

The common time values `"-infinity"` and `"+infinity"` represent lower and upper ordering boundaries, not actual dates or eternal existence. Within a comparable universe and calendar, negative infinity precedes finite placements and positive infinity follows them. Events sharing either sentinel have equal ordering rank, not asserted simultaneity; even explicit follows links do not order them internally in this iteration. Unknown time remains incomparable absent other evidence. Spatial projection evaluates same-ranked boundaries collectively; incompatible effects remain unresolved. These are whole-event ordering sentinels; range endpoint interpretation is deferred. Calendar conversion is not implied.

## Personas and portrayal

A `persona` is a constructed, in-universe fictional identity with independent referential identity. The construct exists within the universe, but the individual it represents need not exist. Distinguish personas from aliases adopted by actual characters and impersonation of existing individuals. Tony Stark's Iron Man identity is an alias; the fabricated Mandarin portrayed by Trevor Slattery is a persona, distinct from Trevor and from any real individual using the same name.

A persona may be created and portrayed by different entities, and may persist independently of any performer. Record actual creation, portrayal and deception occurrences separately from fictional claims attributed to the persona. Use generic `portrayal` events at version 0 where useful; broad participation does not establish formal performer or persona roles. No new semantic contract is introduced.

## Identity continuity through reactivation

An approved reconstruction may preserve an entity's identity through an interval of death or inactivity. Recovery of memories is neither necessary nor sufficient to establish identity. Vision's original identity persists through his death, physical reconstruction and reactivation as White Vision; independently manifested Hex Vision has a separate identity irrespective of shared memories or appearance. Death is an occurrence, not an automatic assertion of permanent nonexistence. Existing lifecycle shorthand and v0 activation records are retained; no new lifecycle contract is introduced. Lifecycle shorthand creates or references occurrences structurally, not semantic state transitions. No birth, creation, formation, death, destruction or activation v0 record establishes an existence or activity boundary. Worldline guides are schematic association-based lines only; they neither infer activity during death nor terminate identity after death. Any future existence/activity projection requires explicitly supported versioned contracts.

## Narrative revision and extra-narrative existence

Maintainer decision: distinguish a narrative (the account that establishes fictional history) from a timeline (the history of a universe within that narrative). K.E.V.I.N. exists in a fictional extra-narrative universe, outside the MCU narrative, its multiverse and the TVA. Jennifer Walters genuinely journeys to that context and negotiates a revision of the narrative itself. Do not equate it with the real world, a branch, a Nexus Event or ordinary temporal alteration. Catalogue these observed occurrences using existing generic v0 records with the appropriate universe and unknown calendar/time where necessary. No claim of ordinary chronology across narrative levels is implied.

A superseded narrative is retained as meta-information, not as occurrences in an alternate timeline, not as variant characters, and not as a separate physical universe. The replacement narrative determines canonical historical assertions. Prior depiction alone does not establish that an occurrence survived a revision; retain independently supported facts, mark warranted inferences as such, and leave unresolved antecedents unknown. The same editorial treatment applies to real-world retcons, without introducing a fictional occurrence for a real-world editorial decision. The information record may use an unknown universe context to avoid asserting physical existence in the fictional world. Descriptions and metadata distinguish narrative evidence from historical facts. This is an editorial convention only; no new semantic version, truth-revision engine, hierarchy field or narrative-aware projection is implemented.

## Production source attribution and depiction

Maintainer decisions (2026-12-07, refined 2026-12-19): entities and events may declare an optional common `source` field identifying the production(s) that establish or reference the record. Accept a single production entity ID or a list of production entity IDs; normalise to a list. Omission without applicable context means attribution has not been recorded, not that the record is invalid or unsupported. Source identifies where information originates; evidence independently classifies how it is established. Multiple productions may support one stable record without creating duplicate identities or occurrences. Source attribution is descriptive provenance, not fictional chronology, universe membership, presence or a semantic effect. No event-type version increment is required. Per-source evidence classifications are deferred until warranted by actual catalogue examples.

A production is a first-class informational entity (`type: production`), with a stable ID, independent of its title, directory, release order and fictional chronology. A production may be a source or the subject of a fictional character's reference or other interaction. Do not infer its physical presence, universe membership, or any character's awareness merely because it supplies evidence. Extra-narrative existence and interactions are recorded only where independently supported; a real-world work and a distinct fictional counterpart need not share an identity. Define series/season/episode granularity as required by actual attribution use cases rather than imposing a hierarchy in this iteration.

Use **`depictedIn`** for the narrower optional authored relationship: a production actually depicts the identified entity or occurrence, including a flashback or replay when identity is established. A source may instead report, mention, imply or otherwise establish a record without depicting it. Depiction does not by itself assert the depicted account is true or canonical, or that an entity was physically present in a historical occurrence. Record `depictedIn` only from evidence that establishes the depiction; the general record `source`, broad legacy participant associations, and filesystem placement alone are insufficient. Unknown or unreviewed depictions remain unknown. Accept a single production ID or list of production IDs, normalised to a list independently of `source`. Do not inherit depiction from context, parent events or generated lifecycle records. Omission is unknown/unrecorded, not evidence of absence. Neither relationship is an assertion of fictional participation. The existing `appearance` property retains its descriptive physical-characteristic meaning. Browser labels may use “Depicted in”.

The common schemas, normaliser, validator and generic browser references support these optional fields. Retrospective migration is pending. See [authoring conventions](authoring.md#production-source-attribution-and-depiction) and [refinement backlog](../REFINEMENT.md#production-source-attribution-backfill--pending).

## Illustrative media

Optional `images` annotations support presentation of entities and events, including productions, without introducing fictional facts or semantic interpretation. They are neither `source` nor `depictedIn`; no association, presence or chronology is inferred. See [authoring conventions](authoring.md#illustrative-images-optional) for provenance, permission and reporting requirements.
