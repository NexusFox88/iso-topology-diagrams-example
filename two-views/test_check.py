import unittest
from xml.etree import ElementTree as ET

from check import HERE, graph, verify


class RenderedGraphTest(unittest.TestCase):
    def setUp(self):
        self.svg = ET.parse(HERE / "kubernetes-top.svg").getroot()
        self.expected = graph({
            "parts": [{"id": name} for name in ("client", "service", "pod_a", "pod_b")],
            "connectors": [{"from": "client", "to": "service"},
                           {"from": "service", "to": "pod_a"},
                           {"from": "service", "to": "pod_b"}],
        })

    def test_wrong_view(self):
        with self.assertRaisesRegex(ValueError, "projection"):
            verify(ET.tostring(self.svg), "iso", self.expected)

    def test_duplicate_backend_same_count(self):
        verify(ET.tostring(self.svg), "top", self.expected)
        self.svg.find(".//*[@data-to='pod_b']").set("data-to", "pod_a")
        with self.assertRaisesRegex(ValueError, "missing"):
            verify(ET.tostring(self.svg), "top", self.expected)

    def test_reverse_one_edge(self):
        edge = self.svg.find(".//*[@data-from='client']")
        edge.set("data-from", "service")
        edge.set("data-to", "client")
        with self.assertRaisesRegex(ValueError, "missing"):
            verify(ET.tostring(self.svg), "top", self.expected)

    def test_missing_id(self):
        self.svg.find(".//*[@data-part-id='service']").set("data-part-id", "service2")
        with self.assertRaisesRegex(ValueError, "IDs"):
            verify(ET.tostring(self.svg), "top", self.expected)
