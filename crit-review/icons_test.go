package main

import (
	"encoding/base64"
	"os"
	"strings"
	"testing"
)

func TestRasterFree(t *testing.T) {
	svg := func(content string) string { return `<svg xmlns="http://www.w3.org/2000/svg">` + content + "</svg>" }
	icon := func(data string) string {
		return svg(`<image href="data:image/svg+xml;base64,` + base64.StdEncoding.EncodeToString([]byte(data)) + `"/>`)
	}
	simple := svg(`<rect width="10" height="10"/>`)
	if !safeSVG(icon(simple)) {
		t.Fatal("inline geometry blocked")
	}
	for _, bad := range []string{icon(icon(simple)), icon(svg("<script/>")), icon(svg(`<g onload="no"/>`)), svg(`<image href="https://example.invalid"/>`)} {
		if safeSVG(bad) {
			t.Fatal("active or remote asset accepted")
		}
	}
	b, err := os.ReadFile("service.isotopo.yaml")
	if err != nil {
		t.Fatal(err)
	}
	for _, v := range []string{string(b), "# comment\n" + string(b), strings.Replace(string(b), "  scene:", "  another:", 1)} {
		r, err := makeReview(v)
		if err != nil || len(r.Links) != 3 || r.Links[0].Start != r.Links[0].End {
			t.Fatal(err, r.Links)
		}
	}
}
