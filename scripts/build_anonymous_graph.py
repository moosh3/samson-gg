#!/usr/bin/env python3
"""Build a text-free, anonymous public graph from a local GBrain tree.

The emitted JSON intentionally contains only opaque node IDs, display hues,
generic category labels, graph statistics, and anonymous edges. Never add
titles, paths, slugs, tags, source IDs, or body text.
"""
from __future__ import annotations

import argparse
import json
import re
from collections import defaultdict
from datetime import date, timedelta
from pathlib import Path
from typing import Any

WIKILINK = re.compile(r"\[\[([^\]|#]+)(?:#[^\]|]+)?(?:\|[^\]]+)?\]\]")
FRONT_UPDATED = re.compile(r"^updated:\s*['\"]?(\d{4}-\d{2}-\d{2})", re.M)

# Category -> hue. Category names are generic knowledge-base classes; they
# say nothing about any specific page, title, or source.
GROUP_HUES = {
    "sources": 198,
    "research": 175,
    "people": 32,
    "concepts": 292,
    "projects": 166,
    "companies": 338,
    "personal": 266,
    "other": 210,
}

DIR_GROUPS = {
    "sources": "sources",
    "research": "research",
    "people": "people",
    "concepts": "concepts",
    "projects": "projects",
    "companies": "companies",
    "personal": "personal",
    "household": "personal",
    "civic": "personal",
}


def is_fresh(path: Path, cutoff: date) -> bool:
    """True when the page frontmatter `updated:` date falls inside the 30-day freshness window."""
    text = path.read_text(encoding="utf-8")
    match = FRONT_UPDATED.search(text[:3000])
    if not match:
        return False
    try:
        return date.fromisoformat(match.group(1)) >= cutoff
    except ValueError:
        return False


def group_for(path: Path, brain: Path) -> str:
    """Map a page to a generic category by its top-level directory."""
    parts = path.relative_to(brain).parts
    top = parts[0].lower() if len(parts) > 1 else ""
    return DIR_GROUPS.get(top, "other")


def source_files(brain: Path) -> list[Path]:
    return sorted(
        path
        for path in brain.rglob("*.md")
        if path.is_file() and path.name.lower() not in {"readme.md", "index.md"}
    )


def _components(nodes: list[dict[str, Any]], edges: list[dict[str, str]]) -> tuple[list[int], list[int]]:
    """Connected-component id per node (in node order) and the size of each component."""
    adjacency: dict[str, set[str]] = defaultdict(set)
    for edge in edges:
        adjacency[edge["source"]].add(edge["target"])
        adjacency[edge["target"]].add(edge["source"])

    component_of: dict[str, int] = {}
    sizes: list[int] = []
    for node in nodes:
        node_id = node["id"]
        if node_id in component_of:
            continue
        component_id = len(sizes)
        stack = [node_id]
        seen: set[str] = set()
        while stack:
            current = stack.pop()
            if current in seen:
                continue
            seen.add(current)
            component_of[current] = component_id
            stack.extend(adjacency[current] - seen)
        sizes.append(len(seen))
    return [component_of[node["id"]] for node in nodes], sizes


def build_graph(brain: Path) -> dict[str, Any]:
    """Return an anonymous graph for every non-resolver Markdown page."""
    files = source_files(brain)
    relative = {path.relative_to(brain).with_suffix("").as_posix(): path for path in files}
    node_id = {path: f"n{index:04d}" for index, path in enumerate(files, start=1)}
    cutoff = date.today() - timedelta(days=30)

    nodes = [
        {
            "id": node_id[path],
            "hue": GROUP_HUES[group_for(path, brain)],
            "group": group_for(path, brain),
            "degree": 0,
            "component": 0,
            "component_size": 0,
            "fresh": is_fresh(path, cutoff),
        }
        for path in files
    ]
    edges: set[tuple[str, str]] = set()
    for path in files:
        text = path.read_text(encoding="utf-8")
        for match in WIKILINK.finditer(text):
            target_key = match.group(1).strip().removesuffix(".md").lstrip("/")
            target = relative.get(target_key)
            if target and target != path:
                edges.add((node_id[path], node_id[target]))

    edge_list = [
        {"source": source, "target": target}
        for source, target in sorted(edges)
    ]
    degree: dict[str, int] = defaultdict(int)
    for edge in edge_list:
        degree[edge["source"]] += 1
        degree[edge["target"]] += 1

    component_ids, component_sizes = _components(nodes, edge_list)
    for node, component_id in zip(nodes, component_ids):
        node["degree"] = degree[node["id"]]
        node["component"] = component_id
        node["component_size"] = component_sizes[component_id]

    return {
        "meta": {
            "version": 2,
            "nodes": len(nodes),
            "edges": len(edge_list),
            "components": len(component_sizes),
        },
        "nodes": nodes,
        "edges": edge_list,
    }


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--brain", type=Path, default=Path.home() / "brain")
    parser.add_argument("--output", type=Path, required=True)
    args = parser.parse_args()
    graph = build_graph(args.brain)
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(json.dumps(graph, separators=(",", ":")) + "\n", encoding="utf-8")
    print(f"wrote {len(graph['nodes'])} nodes and {len(graph['edges'])} edges to {args.output}")


if __name__ == "__main__":
    main()
