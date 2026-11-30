# Semantic contracts

Future event contracts live under events/<type>/v<integer>.yaml. Version 0 is generic and requires no type-specific interpreter. Published positive versions are immutable; changes receive new versions. No positive-version contracts have been implemented yet.

The common event contract is event.yaml (JSON Schema Draft 2020-12). All normalised events must satisfy it. Positive semantic versions are currently rejected as unsupported. Additional properties remain permitted for existing annotations and future extensions; legacy forward relationship fields are prohibited. The existing notes and relationshipEvidence annotations are retained without assigning new semantics.
