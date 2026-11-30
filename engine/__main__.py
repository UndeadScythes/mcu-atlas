import argparse
import json
import sys
from pathlib import Path
from .normaliser import normalise
from .validator import index, validate
from .history import history

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("command", choices=("validate", "index", "normalise", "history"))
    parser.add_argument("entity", nargs="?")
    parser.add_argument("--catalogue", type=Path, default=Path("catalogue"))
    args = parser.parse_args()
    if (args.command == "history") != (args.entity is not None):
        parser.error("history requires an entity ID; other commands do not")
    try:
        records = normalise(args.catalogue)
        errors = validate(records)
        if errors:
            print("\n".join(errors), file=sys.stderr)
            return 1
        if args.command == "validate":
            events = sum(r["_kind"] == "event" for r in records)
            print(f"Valid: {events} events, {len(records)-events} entities, {len(records)} records")
        elif args.command == "history":
            print(json.dumps(history(records, args.entity), ensure_ascii=False, indent=2))
        else:
            output = records if args.command == "normalise" else {k: v["_path"] for k, v in index(records).items()}
            print(json.dumps(output, ensure_ascii=False, indent=2))
        return 0
    except (ValueError, OSError) as exc:
        print(str(exc), file=sys.stderr)
        return 1

if __name__ == "__main__":
    sys.exit(main())
