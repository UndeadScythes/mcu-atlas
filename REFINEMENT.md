# Catalogue refinement — ongoing maintenance

This is the durable handover and progress log for ad-hoc retrospective sessions. It complements [CONTRIBUTING.md](CONTRIBUTING.md), which tracks initial production coverage and production-specific evidence backlogs. A completed initial pass is not a claim of narrative coherence, exhaustive coverage or factual verification.

## Scope and editorial policy

Use the existing production-level approval and spoiler boundaries. Routine evidence-supported refinements in approved productions may be committed independently; escalate material ambiguity, unusual identity questions and ontology changes. Prioritise specific user-reported problems without requiring a complete production review. Do not automatically infer missing facts, impose a minimum number of links, or expand the spoiler scope. No scheduled job is required.

## Refinement procedure

1. Read this log, the relevant production retrospective, authoring conventions and current records. Check the current branch and any relevant open issues. Select a bounded batch from a user report or the systematic review cursor.
2. Read the surrounding production sequence and relevant entity histories as a reader. Identify thin descriptions, missing significant occurrences, disconnected context or consequences, redundant fragmentation, unresolved intentions or journeys and cross-production continuity. Verify leads against production evidence where available; use secondary transcripts and chronology sources with their limitations.
3. Refine the record names and descriptions. Both entities and events should have a short, recognisable name and distinct self-contained explanatory prose where evidence supports it. Entity descriptions explain identity, nature and significance; event descriptions explain the occurrence and relevant circumstances, purpose and consequences. Preserve stable IDs, uncertainty, evidence classifications and semantic versions. Do not invent information to fill optional fields or repeat entire histories in each description.
4. Reuse existing entities and events. Add or correct relevant participant associations and explicit partOf, follows, causedBy or enabledBy links only when warranted. Distinguish containment, chronology, causation and enablement. Add significant missing occurrences only within approved scope. Plans and reports are not proof of outcomes; legitimate unresolved endings are not defects.
5. Check the changed records and their references, run available validation/tests or inspect CI, and examine the browser projection when practical. Record what was verified, what remains uncertain and any blocked checks. Commit coherent batches, not entire speculative rewrites.
6. Update the progress log in the same session: record the scope, completed batch or specific IDs, evidence and unresolved issues, and the next exact file/scene or entity history. Do not mark a production complete from a targeted fix. A future session can resume directly from the cursor or prioritise a new user report.

## Review tracks

- Targeted: user reports, observed browsing problems and concrete counterexamples; may be handled at any time.
- Systematic coherence: review productions in initial catalogue order, beginning with Captain America: The First Avenger; use narrative scene order, then relevant cross-production entity histories. Track actual reviewed scope rather than claiming exhaustive coverage.
- Evidence verification: consult the existing production-specific backlogs in CONTRIBUTING.md; record verification separately from coherence progress. A coherent description may still need stronger evidence.

## Systematic review cursor

Not started. Next production: Captain America: The First Avenger (2011), beginning with the first narrative scene file. No production-wide coherence review has been completed. Targeted fixes do not advance this cursor.

## Targeted maintenance log

### 2026-12-04 — Fury's graveside meeting (user report)

- Production: Captain America: The Winter Soldier (2014).
- Record: `ws-fury-grave-visit`, in `catalogue/events/Captain America - The Winter Soldier (2014)/17 - Aftermath and credits.yaml`.
- Report: visit alone did not explain the purpose or what followed.
- Prior pilot: introduced the concise name and contextual description; linked three existing constituent records; added a description to the grave marker (commit `e033280c75145859b2e05ccbaf2c99f8e1f8ee5c`).
- Focused follow-up: revised only the reported event's description to include Fury's announced departure, the responses of Rogers and Wilson, the continuing cover story and the subsequent Barnes search agreement. No new event, identity, chronology or relationship assertions were added to the structured fields in this follow-up.
- Evidence: [Springfield transcript](https://www.springfieldspringfield.co.uk/movie_script.php?movie=captain-america-the-winter-soldier), closing cemetery conversation; [Moviepedia transcript](https://movies.fandom.com/wiki/Captain_America%3A_The_Winter_Soldier/Transcript) corroborates the encounter. Secondary textual evidence, not direct footage inspection. Europe is an announced intention, not a confirmed journey.
- Status: targeted descriptive fix complete; validation/deployment not yet confirmed. Nearby records and any cross-production outcome links remain available for a future retrospective. Systematic cursor unchanged.

## Editorial diagnostic entry points

Use the read-only engine-backed reports in [reporting/README.md](reporting/README.md#editorial-diagnostics) to identify targeted review batches: run coverage or alignment with `--summary`, then filter by issue code and/or source path. Findings are review leads, not defects or mandatory fixes. Record any evidence-supported changes and unresolved exceptions under the existing review procedure; running a report alone does not advance the systematic cursor.
