# Generic catalogue engine

Install with `python -m pip install -e '.[test]'`. Run `python -m pytest` and `python -m engine validate` from the repository root. The index and normalise commands emit JSON. All commands accept --catalogue PATH.

Initial scope: directory defaults, production provenance, nested events, simple lifecycle shorthand, ID indexing and generic reference validation. Unknown context is retained. Journey and leadership shorthand, temporal constraints, cross-file parent inheritance, role-bearing participants, cycle detection, and full semantic version contracts are not implemented. Single entity mappings and event-list documents are supported; arbitrary mixed record containers are not yet supported. Calendar names are not validated as entity references. No catalogue writes occur.

## Entity history

Run `python -m engine history steve-rogers` for a JSON projection of explicit normalised participation, common context, evidence, source paths and direct relationships (including derived inverses). Output follows catalogue traversal, not fictional chronology. Missing dates stay missing; participation is not inherited or inferred. Cross-file parent context and transitive relationships are not inferred. Steve Rogers is the initial catalogue smoke-test subject; Tony Stark is a future benchmark once catalogued. Synthetic unit tests remain domain-independent.
