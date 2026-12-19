# Catalogue browser

React, TypeScript and Vite static consumer of validated normalised records. No event-type interpretation is performed. Editorial provenance (including _production) is opaque and only available in raw JSON; search excludes internal provenance. Unknown types remain visible. Links retain the existing #record-id format.

From the repository root:

    python -m pip install -e '.[test]'
    mkdir -p browser/public
    python -m engine normalise > browser/public/catalogue.json
    git log -1 --format=%cI -- catalogue/ > browser/public/catalogue-updated.txt
    cd browser
    npm install
    npm test
    npm run dev

Open the Vite URL with /mcu-atlas/. Build with npm run build; deploy dist/ only. Generated JSON and timestamps are not authored source. Timelines use explicit participation, direct location and lifecycle references, grouping comparable Gregorian scalar dates by precision, showing ranges and bounds separately, and leaving unsupported dates/calendars unplaced. Within a date no chronology is asserted. No backend. Browser interaction verification is separate from build success.

Record detail views: entities and events open on Overview by default. Saved view preferences are honoured, including History for entities. Overview displays generic recorded properties and outgoing references; References groups incoming records by explicit reference field (a record can appear in multiple groups). Data exposes complete JSON. Evidence labels show recorded values without assigning certainty scores. The view buttons use native keyboard-accessible controls; changing views does not alter the record hash. Component tests exercise view changes, links, and opaque provenance. Explicit `source` and `depictedIn` references link to production entities and are grouped independently in incoming references. No production grouping or semantic inference is performed.

Search type options depend on record kind; a kind change clears incompatible type selections. Event detail includes an expandable Constituents view when direct children exist. It derives children exclusively from explicit partOf links, preserves shared descendants under multiple parents, stops cyclic expansion defensively and does not assert temporal ordering or inherit participation.

Search ranks exact IDs, exact recorded names/aliases, partial names/IDs, descriptions, names/aliases of explicitly referenced records, and other searchable fields. Matching ignores case and punctuation separators. Filters still apply; blank searches and ties retain catalogue traversal order (not chronology). Match explanations describe lexical matches, not historical importance. Internal provenance is excluded; no aliases or relationships are invented.

The history view uses collapsible year/month/day groups; individual events start collapsed with a compact title, precision and optional evidence summary. Click or keyboard-activate the title row to reveal recorded details, the direct event link and any constituent controls. Coarse dates are not assigned a finer date; the grouping is calendar-based and not a total or subjective chronology. Ranges/bounds show their original endpoints schematically, without a duration scale; unknown or unsupported endpoints remain unplaced and reversed bounds are disclosed. Unsupported calendars, invalid dates and missing times remain visible. Explicit follows references and their inverses are shown as links; within a comparable display group, explicit follows sequences run earlier to later by default. No ordering is inferred for unrelated records. Inline constituent expansion preserves containment and does not add indirect associations to history counts. No event-specific semantic contract or production provenance is required.

Display preferences are stored under mcu-atlas.preferences.v2 in localStorage, with validated defaults and session-only fallback when storage fails. The first load after upgrading from v1 resets the default entity view to Overview (legacy storage did not distinguish explicit History choices from automatically saved defaults), while preserving other settings. Subsequent explicit History preferences are honoured. Settings control density, initial entity/event views, initial timeline expansion and evidence labels in summaries. Default view and expansion changes apply to newly opened records/histories; existing manual expansion is preserved. Hiding labels does not filter records or remove evidence from properties/JSON. Preferences do not alter the catalogue, URL identities, or engine semantics.

## Multiverse Explorer — initial association projection

Select up to eight entities using catalogue search. Oldest recorded dates appear at the top by default, with time progressing downwards; reverse the direction with the view control. Shared-event filtering is optional. The projection deduplicates events using the existing explicit participant, location and lifecycle associations. Convergence signifies shared references, not presence or physical distance. Lanes and dashed guides are schematic, with no asserted continuity or elapsed-time scale. Gregorian scalar dates retain precision and are grouped separately per universe; within-group row order is not chronology. Ranges, missing dates and unsupported calendars remain accessible in an unplaced section. Event and entity links return to the catalogue. No source-path or production metadata, geographical inference, semantic role inference or catalogue changes are involved. Future iterations may support relative chronology, physical presence and spatial relationships when supported by evidence and contracts.

### Continuous lanes

Adjacent displayed event rows share boundary positions; identical groupings remain aligned and changing memberships curve into or out of the shared node. Faint dashed pass-through lanes are schematic identity guides, not assertions of persistence, existence, activity, participation, physical presence or recorded travel. Within each universe/calendar scope, guides begin at the first comparable dated association and extend to the visible newest edge. Lifecycle references are ordinary associations; birth, creation, formation, death and destruction at v0 establish no lifetime boundaries. Coarse dates retain overlap uncertainty, and undated associations remain unplaced. Filtering shared events does not discard underlying associations. No lifecycle semantic contracts are implemented or new catalogue facts authored.

### Shareable Multiverse routes

The fragment `#multiverse?entity=steve-rogers&entity=tesseract&entity=goose&direction=oldest&shared=0` encodes ordered entity IDs (repeated entity parameters), time direction, and the shared-events-only filter. An omitted or unsupported direction defaults to oldest first; explicit newest-first links remain valid. The fragment is the source of truth for these options, including on refresh, direct entry and browser back/forward navigation. Changes create history entries. The existing encoded #record-id links remain compatible; switching views remembers the last fragment for each view during the session. Unknown IDs are disclosed rather than crashing or silently removing them from the URL; editing the selection replaces unavailable IDs. Search text is transient and not part of the graph configuration. No catalogue or schema changes are required.

## Record images

Overview shows optional image annotations. The default is a source-page link and recorded attribution, not an external image request. Only an explicit author-recorded `embed: true` with a non-unknown licence, credit and supporting licence URL permits rendering. Failed image loads preserve the caption, source and reporting links. The “Catalogue reference” points to the exact normalised source file on GitHub; “Report image” opens a prefilled issue with record ID, image index, URLs and source file for review or removal. It does not submit an issue. Raw annotations remain available on Data. This is presentation-only; the backend does not fetch images or verify permissions.
