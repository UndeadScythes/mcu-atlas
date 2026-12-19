"""Discover YAML records and resolve directory context."""
from pathlib import Path
import yaml

CONTEXT = ("version", "universe", "calendar", "location", "time", "evidence", "source")

class UniqueLoader(yaml.SafeLoader):
    pass

def mapping(loader, node):
    result = {}
    for key, value in node.value:
        k = loader.construct_object(key)
        if k in result:
            raise ValueError(f"Duplicate YAML key: {k}")
        result[k] = loader.construct_object(value)
    return result

UniqueLoader.add_constructor("tag:yaml.org,2002:map", mapping)
# Dates remain strings; no implicit conversion to Python dates.
UniqueLoader.yaml_implicit_resolvers = {
    k: [(tag, rx) for tag, rx in v if tag != "tag:yaml.org,2002:timestamp"]
    for k, v in yaml.SafeLoader.yaml_implicit_resolvers.items()
}

def read(path):
    try:
        value = yaml.load(path.read_text(encoding="utf-8"), Loader=UniqueLoader)
        if not isinstance(value, dict):
            raise ValueError("Expected a mapping")
        return value
    except (ValueError, yaml.YAMLError) as exc:
        raise ValueError(f"{path}: {exc}") from exc

def context(data):
    return {k: data[k] for k in CONTEXT if k in data}

def discover(root):
    root = Path(root)
    if not root.is_dir():
        raise ValueError(f"Catalogue directory missing: {root}")
    def walk(directory, inherited, production):
        defaults = directory / "defaults.yaml"
        if defaults.exists():
            inherited = inherited | context(read(defaults))
        metadata = directory / "production.yaml"
        if metadata.exists():
            production = read(metadata)
        for path in sorted(directory.iterdir()):
            if path.is_symlink():
                continue
            if path.is_dir():
                yield from walk(path, inherited, production)
            elif path.suffix in (".yaml", ".yml") and path.name not in ("defaults.yaml", "production.yaml"):
                yield read(path), inherited, production, path.relative_to(root).as_posix()
    yield from walk(root, {}, None)
