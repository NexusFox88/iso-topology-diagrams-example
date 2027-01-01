package main

import (
	"os"
	"strings"
	"testing"
)

func TestReview(t *testing.T) {
	b, err := os.ReadFile("office.isotopo.yaml")
	if err != nil {
		t.Fatal(err)
	}
	s := string(b)
	for _, x := range []string{s, strings.ReplaceAll(s, "\n", "\r\n"), "\n\n" + s, strings.ReplaceAll(s, "B08", "B14"), s + "    - from: sw_b.port-right\n      to: build.port-left\n      label: C18\n", s + "    - from: build.port-left\n      to: sw_b.port-right\n      label: C19\n"} {
		r, err := makeReview(x)
		if err != nil {
			t.Fatal(err)
		}
		o := 0
		if strings.HasPrefix(x, "\n") {
			o = 2
		}
		if r.Links[8].Start != 1093+o || r.Links[8].End != 1105+o {
			t.Fatal(r.Links[8])
		}
		if check(r.Top, append(r.Links, r.Links[0])) == nil {
			t.Fatal("unpaired")
		}
	}
	for _, x := range []string{"{}", "", s + "---\nabc", strings.Replace(s, "C17", "https://external.invalid", 1), strings.Replace(s, "C17", "&myanchor C17", 1), strings.Repeat(" ", 262145)} {
		if _, err := makeReview(x); err == nil {
			t.Fatal("bad source accepted")
		}
	}
}
