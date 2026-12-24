import importlib.util
import json
import tempfile
import unittest
from pathlib import Path

SCRIPT = Path(__file__).parents[1] / "scripts" / "build_anonymous_graph.py"
NODE_KEYS = {"id", "hue", "group", "degree", "component", "component_size", "fresh"}
EDGE_KEYS = {"source", "target"}


def load_builder():
    spec = importlib.util.spec_from_file_location("build_anonymous_graph", SCRIPT)
    assert spec and spec.loader
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


class AnonymousGraphTests(unittest.TestCase):
    def test_emits_opaque_nodes_and_internal_edges_only(self):
        with tempfile.TemporaryDirectory() as tmp:
            brain = Path(tmp) / "brain"
            (brain / "projects").mkdir(parents=True)
            (brain / "concepts").mkdir()
            (brain / "projects" / "secret-project.md").write_text(
                "# Secret project\n\nLinks [[concepts/important-idea]].\n",
                encoding="utf-8",
            )
            (brain / "concepts" / "important-idea.md").write_text(
                "# Important idea\n",
                encoding="utf-8",
            )
            graph = load_builder().build_graph(brain)

        self.assertEqual(len(graph["nodes"]), 2)
        self.assertEqual(len(graph["edges"]), 1)
        self.assertEqual(set(graph["nodes"][0]), NODE_KEYS)
        self.assertEqual(set(graph["edges"][0]), EDGE_KEYS)
        self.assertEqual(graph["meta"], {"version": 2, "nodes": 2, "edges": 1, "components": 1})

        serialized = json.dumps(graph)
        for forbidden in ("secret-project", "important-idea", "title", "path", "slug"):
            self.assertNotIn(forbidden, serialized)

        by_group = {node["group"]: node for node in graph["nodes"]}
        self.assertEqual(set(by_group), {"projects", "concepts"})
        self.assertEqual(by_group["projects"]["hue"], load_builder().GROUP_HUES["projects"])
        self.assertEqual(by_group["concepts"]["hue"], load_builder().GROUP_HUES["concepts"])

    def test_degree_and_component_metadata(self):
        with tempfile.TemporaryDirectory() as tmp:
            brain = Path(tmp) / "brain"
            brain.mkdir()
            (brain / "a.md").write_text("[[b]] [[c]]", encoding="utf-8")
            (brain / "b.md").write_text("[[a]]", encoding="utf-8")
            (brain / "c.md").write_text("# C", encoding="utf-8")
            (brain / "lonely.md").write_text("# Alone", encoding="utf-8")
            graph = load_builder().build_graph(brain)

        nodes = {node["id"]: node for node in graph["nodes"]}
        self.assertEqual(sorted(node["degree"] for node in nodes.values()), [0, 1, 2, 3])
        components = {(node["component"], node["component_size"]) for node in nodes.values()}
        self.assertEqual(sorted(components), [(0, 3), (1, 1)])
        self.assertEqual(graph["meta"]["components"], 2)

    def test_keeps_archive_fanout_and_isolated_nodes(self):
        with tempfile.TemporaryDirectory() as tmp:
            brain = Path(tmp) / "brain"
            brain.mkdir()
            links = []
            for index in range(41):
                name = f"leaf-{index}"
                (brain / f"{name}.md").write_text("# Leaf", encoding="utf-8")
                links.append(f"[[{name}]]")
            (brain / "indexer.md").write_text(" ".join(links), encoding="utf-8")
            (brain / "pair-a.md").write_text("[[pair-b]]", encoding="utf-8")
            (brain / "pair-b.md").write_text("# Pair", encoding="utf-8")

            graph = load_builder().build_graph(brain)

        self.assertEqual(len(graph["nodes"]), 44)
        self.assertEqual(len(graph["edges"]), 42)
        degrees = sorted(node["degree"] for node in graph["nodes"])
        self.assertEqual(degrees[-1], 41)
        self.assertEqual(degrees.count(1), 43)

    def test_ignores_readmes_and_unresolved_links(self):
        with tempfile.TemporaryDirectory() as tmp:
            brain = Path(tmp) / "brain"
            brain.mkdir()
            (brain / "readme.md").write_text("# Not a node", encoding="utf-8")
            (brain / "idea.md").write_text("[[missing]]", encoding="utf-8")
            graph = load_builder().build_graph(brain)

        self.assertEqual(len(graph["nodes"]), 1)
        self.assertEqual(graph["edges"], [])
        self.assertEqual(graph["nodes"][0]["degree"], 0)
        self.assertEqual(graph["nodes"][0]["component_size"], 1)

    def test_group_mapping_is_generic_and_bounded(self):
        with tempfile.TemporaryDirectory() as tmp:
            brain = Path(tmp) / "brain"
            for directory in ("sources", "research", "household", "mystery-dir"):
                (brain / directory).mkdir(parents=True)
                (brain / directory / "page.md").write_text("# Page", encoding="utf-8")
            graph = load_builder().build_graph(brain)

        groups = {node["group"] for node in graph["nodes"]}
        self.assertEqual(groups, {"sources", "research", "personal", "other"})
        self.assertTrue(groups <= set(load_builder().GROUP_HUES))


if __name__ == "__main__":
    unittest.main()
