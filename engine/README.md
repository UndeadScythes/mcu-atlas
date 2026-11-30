# Generic catalogue engine

Install with `python -m pip install -e '.[test]'`. Run `python -m pytest` and `python -m engine validate` from the repository root. The index and normalise commands emit JSON. All commands accept --catalogue PATH.

Initial scope: directory defaults, production provenance, nested events, simple lifecycle shorthand, ID indexing and generic reference validation, matching inline lifecycle types and containment cycle detection. Unknown context is retained. Journey and leadership shorthand, temporal constraints, cross-file parent inheritance, role-bearing participants, full semantic version contracts are not implemented. Single entity mappings and event-list documents are supported; arbitrary mixed record containers are not yet supported. Calendar names are not validated as entity references. No catalogue writes occur.

Reporting is a separate consumer; see reporting/README.md.
