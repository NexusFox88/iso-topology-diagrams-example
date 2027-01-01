// Adapted from NexusFox88/kroki-isotopo a3f4cd0. Changes: instrumented plan, offline glyph references.
package main

import (
	"bytes"
	"encoding/base64"
	"encoding/xml"
	"io"
	"regexp"
	"strings"

	iso "github.com/NexusFox88/iso-topology"
	"github.com/NexusFox88/iso-topology/textmetrics"
	"gopkg.in/yaml.v3"
)

var external = regexp.MustCompile(`(?i)([a-z][a-z0-9+.-]*://|data:|javascript:|url\s*\(|[/\\]{2}|\.\.[/\\]|^/|^[a-z]:\\|<)`)

var glyph = regexp.MustCompile("^iso://(glyph|si)/[a-zA-Z0-9_-]+/[0-9a-fA-F]{6}$")

func static(n *yaml.Node, depth int) bool {
	if depth > 32 || n.Kind == yaml.AliasNode || n.Anchor != "" || len(n.Value) > 2048 || external.MatchString(n.Value) {
		return false
	}
	for i, c := range n.Content {
		if n.Kind == yaml.MappingNode && i%2 == 0 {
			switch strings.ToLower(c.Value) {
			case "animation", "motion", "assets", "models", "href", "src", "svg", "image", "link", "url", "script", "stylecss":
				return false
			}
		}
		if n.Kind == yaml.MappingNode && i%2 == 1 && n.Content[i-1].Value == "icon" {
			if c.Kind != yaml.ScalarNode || c.Anchor != "" || !glyph.MatchString(c.Value) {
				return false
			}
			continue
		}
		if !static(c, depth+1) {
			return false
		}
	}
	return true
}

func draw(b []byte, p string) (string, error) {
	var tree yaml.Node
	dec := yaml.NewDecoder(bytes.NewReader(b))
	if dec.Decode(&tree) != nil || dec.Decode(new(yaml.Node)) != io.EOF {
		return "", badSource("Expected a single YAML document")
	}
	if !static(&tree, 0) {
		return "", badSource("Use static inline geometry without assets, links, aliases or motion")
	}
	d, err := iso.ParseYAML(b)
	if err != nil || d.Scene() == nil {
		return "", badSource("Expected nodes.scene with composite parts")
	}
	if d.Canvas == nil {
		d.Canvas = &iso.Canvas{}
	}
	if p != "" {
		d.Canvas.Projection = p
		// Request the instrumented plan when the source has no explicit icon mode.
		if p == "top" && d.Canvas.IconMode == "" {
			d.Canvas.IconMode = "face"
		}
	}
	for _, issue := range iso.Validate(d) {
		if issue.Severity == "error" {
			return "", badSource("Invalid topology. Check part IDs, links and geometry with isotopo validate")
		}
	}
	s := iso.RenderScene(d)
	if len(s.Errors) > 0 || len(s.SVG) == 0 || len(s.SVG) > 8<<20 {
		return "", badSource("Cannot render this scene within the 8 MiB output limit")
	}
	if !safeSVG(s.SVG) {
		return "", badSource("This scene uses unsupported SVG content")
	}
	return s.SVG, nil
}

// Only static geometry and the renderer's exact built-in font declarations
// can leave the service. Do not rely on headers surviving a reverse proxy.
var localRef = regexp.MustCompile(`^url\(#[a-zA-Z0-9_.:-]+\)$`)
var cssFunc = regexp.MustCompile(`(?i)(url\s*\(|@|\\|/\*|:|;)`)

func safeSVG(s string) bool { return inspectSVG(s, true) }
func inspectSVG(s string, allowIcons bool) bool {
	dec := xml.NewDecoder(strings.NewReader(s))
	inFont := false
	for {
		t, err := dec.Token()
		if err == io.EOF {
			return !inFont
		}
		if err != nil {
			return false
		}
		switch v := t.(type) {
		case xml.StartElement:
			if inFont || v.Name.Space != "http://www.w3.org/2000/svg" {
				return false
			}
			switch v.Name.Local {
			case "svg", "g", "defs", "title", "desc", "text", "tspan", "path", "rect", "circle", "ellipse", "polygon", "polyline", "line", "marker", "clipPath", "linearGradient", "radialGradient", "stop", "pattern", "mask":
			case "filter", "feGaussianBlur", "feMerge", "feMergeNode", "feOffset", "feFlood", "feComposite", "feComponentTransfer", "feFuncA":
				if !allowIcons {
					return false
				}
			case "image":
				if !allowIcons {
					return false
				}
			case "style":
				inFont = true
			default:
				return false
			}
			for _, a := range v.Attr {
				k := strings.ToLower(a.Name.Local)
				if a.Name.Space == "xmlns" && k == "xlink" && a.Value == "http://www.w3.org/1999/xlink" {
					continue
				}
				if k == "xmlns" && a.Name.Space == "" {
					continue
				}
				if a.Name.Space == "http://www.w3.org/XML/1998/namespace" && (k == "lang" || k == "space") {
					continue
				}
				if v.Name.Local == "image" && (a.Name.Space == "" || a.Name.Space == "http://www.w3.org/1999/xlink") && k == "href" {
					encoded, ok := strings.CutPrefix(a.Value, "data:image/svg+xml;base64,")
					if !ok || len(encoded) > 131072 {
						return false
					}
					raw, err := base64.StdEncoding.Strict().DecodeString(encoded)
					if err != nil || !bytes.HasPrefix(raw, []byte("<svg ")) || !inspectSVG(string(raw), false) {
						return false
					}
					continue
				}
				if a.Name.Space != "" || strings.HasPrefix(k, "on") || k == "href" || k == "src" {
					return false
				}
				if k == "style" && a.Value == "white-space:pre;font-kerning:normal;font-variant-ligatures:normal" {
					continue
				}
				if k == "style" || cssFunc.MatchString(a.Value) && !localRef.MatchString(a.Value) {
					return false
				}
			}
		case xml.CharData:
			if inFont {
				valid := false
				for _, w := range []string{"400", "600", "700"} {
					f := textmetrics.ResolveBuiltin("Source Sans Pro", w)
					if f == nil {
						continue
					}
					_, css, _ := strings.Cut(f.CSS(), ">")
					if string(v) == strings.TrimSuffix(css, "</style>") {
						valid = true
					}
				}
				if !valid {
					return false
				}
			}
		case xml.EndElement:
			inFont = false
		case xml.Directive, xml.ProcInst:
			return false
		}
	}
}
