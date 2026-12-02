# Semantic contracts

Future event contracts live under events/<type>/v<integer>.yaml. Version 0 is generic and requires no type-specific interpreter. Published positive versions are immutable; changes receive new versions. The first published contracts are spatial combination and decoupling v1.

The common event contract is event.yaml (JSON Schema Draft 2020-12). All normalised events must satisfy it. Positive semantic versions require a registered type-specific contract; unknown versions are rejected. Additional properties remain permitted for existing annotations and future extensions; legacy forward relationship fields are prohibited. The existing notes and relationshipEvidence annotations are retained without assigning new semantics.

The common entity contract is entity.yaml. It requires id and type; name, label and aliases are optional. Additional properties are accepted. Names and aliases are not globally unique and do not determine identity or temporal validity.

Event occurrence evidence includes observed, reported, inferred and theorised. Theorised denotes speculative interpretation beyond what source evidence sufficiently establishes; it does not imply community consensus or canonical truth.
