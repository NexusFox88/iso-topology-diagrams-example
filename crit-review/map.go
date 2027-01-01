package main

import (
	"encoding/xml"
	"errors"
	"io"
	"strconv"
	"strings"

	"gopkg.in/yaml.v3"
)

type badSource string

func (b badSource) Error() string { return string(b) }

type link struct {
	Start int    `json:"startLine"`
	End   int    `json:"endLine"`
	From  string `json:"from"`
	To    string `json:"to"`
	Label string `json:"label,omitempty"`
}

var unsupported = errors.New("Use block YAML with one explicit connection per entry. Review this file as source.")

func field(n *yaml.Node, key string) *yaml.Node {
	if n == nil || n.Kind != yaml.MappingNode {
		return nil
	}
	var found *yaml.Node
	for i := 0; i < len(n.Content); i += 2 {
		if n.Content[i].Value == key {
			if found != nil {
				return nil
			}
			found = n.Content[i+1]
		}
	}
	return found
}
func value(n *yaml.Node, key string) string {
	f := field(n, key)
	if f == nil || f.Kind != yaml.ScalarNode {
		return ""
	}
	return f.Value
}
func last(n *yaml.Node) int {
	if n.Style&(yaml.LiteralStyle|yaml.FoldedStyle) != 0 || n.Kind == yaml.AliasNode || n.Anchor != "" {
		return -1
	}
	end := n.Line
	for _, c := range n.Content {
		l := last(c)
		if l < 0 {
			return -1
		}
		if l > end {
			end = l
		}
	}
	return end
}
func locate(src string) ([]link, error) {
	if len(src) > 256*1024 {
		return nil, badSource("Diagram exceeds 256 KiB.")
	}
	lines := strings.Split(src, "\n")
	var doc yaml.Node
	if yaml.Unmarshal([]byte(src), &doc) != nil || len(doc.Content) != 1 || !static(&doc, 0) {
		return nil, unsupported
	}
	nodes := field(doc.Content[0], "nodes")
	scene := field(nodes, "scene")
	if scene == nil && nodes != nil && nodes.Kind == yaml.MappingNode && len(nodes.Content) == 2 {
		scene = nodes.Content[1]
	}
	list := field(scene, "connectors")
	if list == nil || list.Kind != yaml.SequenceNode || list.Style&yaml.FlowStyle != 0 || len(list.Content) == 0 || len(list.Content) > 256 {
		return nil, unsupported
	}
	rows := make([]link, 0, len(list.Content))
	for _, e := range list.Content {
		a, z := e.Line, last(e)
		if a < 1 || z < a || z > len(lines) || !strings.HasPrefix(strings.TrimLeft(lines[a-1], " "), "- ") || !strings.HasPrefix(lines[a-1], strings.Repeat(" ", list.Column-1)+"- ") || e.Kind != yaml.MappingNode {
			return nil, unsupported
		}
		// A line consumed by a wrapped scalar would make the quoted range ambiguous.
		if z < len(lines) {
			for _, line := range lines[z:] {
				if strings.TrimSpace(line) == "" || strings.HasPrefix(strings.TrimSpace(line), "#") {
					continue
				}
				if len(line)-len(strings.TrimLeft(line, " ")) >= list.Column {
					return nil, unsupported
				}
				break
			}
		}
		// The exact physical excerpt must parse independently to the same mapping.
		// This also guards inline object notation and quoted or wrapped scalars.
		var extracted []yaml.Node
		if yaml.Unmarshal([]byte(strings.Join(lines[a-1:z], "\n")), &extracted) != nil || len(extracted) != 1 || !equivalent(e, &extracted[0]) {
			return nil, unsupported
		}
		from, to := value(e, "from"), value(e, "to")
		if from == "" || to == "" || len(rows) > 0 && rows[len(rows)-1].End >= a {
			return nil, unsupported
		}
		rows = append(rows, link{a, z, from, to, value(e, "label")})
	}
	return rows, nil
}
func check(svg string, links []link) error {
	seen := map[int]bool{}
	d := xml.NewDecoder(strings.NewReader(svg))
	for {
		token, err := d.Token()
		if err == io.EOF {
			break
		}
		if err != nil {
			return unsupported
		}
		tag, ok := token.(xml.StartElement)
		if !ok {
			continue
		}
		attrs := map[string]string{}
		for _, a := range tag.Attr {
			if strings.HasPrefix(a.Name.Local, "data-") {
				attrs[a.Name.Local] = a.Value
			}
		}
		if label, ok := attrs["data-connector-label"]; ok {
			i, err := strconv.Atoi(label)
			if err != nil || i < 0 || i >= len(links) {
				return unsupported
			}
		}
		id, ok := attrs["data-connector"]
		if !ok {
			continue
		}
		i, err := strconv.Atoi(id)
		if err != nil || i < 0 || i >= len(links) || seen[i] || tag.Name.Local != "path" {
			return unsupported
		}
		from, _, _ := strings.Cut(links[i].From, ".")
		to, _, _ := strings.Cut(links[i].To, ".")
		if from != attrs["data-from"] || to != attrs["data-to"] {
			return unsupported
		}
		seen[i] = true
	}
	if len(seen) != len(links) {
		return unsupported
	}
	return nil
}

type review struct {
	Links []link `json:"links"`
	Top   string `json:"top"`
	Iso   string `json:"iso"`
}

func makeReview(src string) (review, error) {
	links, err := locate(src)
	if err != nil {
		return review{}, err
	}
	r := review{Links: links}
	for _, p := range []string{"top", "iso"} {
		s, err := draw([]byte(src), p)
		if err != nil {
			return review{}, err
		}
		if err := check(s, links); err != nil {
			return review{}, err
		}
		if p == "top" {
			r.Top = s
		} else {
			r.Iso = s
		}
	}
	return r, nil
}

func equivalent(a, b *yaml.Node) bool {
	if a == nil || b == nil || a.Kind != b.Kind || a.Tag != b.Tag || a.Value != b.Value || len(a.Content) != len(b.Content) {
		return false
	}
	for i, n := range a.Content {
		if !equivalent(n, b.Content[i]) {
			return false
		}
	}
	return true
}
