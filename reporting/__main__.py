import argparse
import json
import sys
from pathlib import Path
from engine.normaliser import normalise
from engine.validator import validate
from .history import history, markdown

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("command", choices=["history"])
    parser.add_argument("entity")
    parser.add_argument("--catalogue", type=Path, default=Path("catalogue"))
    parser.add_argument("--format", choices=["json", "markdown"], default="json")
    args = parser.parse_args()
    try:
        records = normalise(args.catalogue)
        errors = validate(records)
        if errors:
            raise ValueError("\n".join(errors))
        report = history(records, args.entity)
        print(markdown(report, records) if args.format == "markdown" else
              json.dumps(report, ensure_ascii=False, indent=2))
        return 0
    except (ValueError, OSError) as exc:
        print(str(exc), file=sys.stderr)
        return 1

if __name__ == "__main__":
    sys.exit(main())
