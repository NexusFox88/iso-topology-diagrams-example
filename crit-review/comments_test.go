package main

import (
	"strings"
	"testing"
)

func TestMatchComments(t *testing.T) {
	d := document{File: "sample.isotopo.yaml", review: review{Links: []link{{Start: 2, End: 4}, {Start: 5, End: 7}}}}
	src := "connections:\n- from: a\n  to: b\n  label: C17\n- from: a\n  to: b\n  label: C18\n"
	n := entry{ID: "c1", Path: d.File, Scope: "line", Start: 6, End: 7, Anchor: "  to: b\r\n  label: C18\r", Quote: "C18", Body: "<b>Check this one</b>", Resolved: true}
	for _, s := range []string{src, strings.ReplaceAll(src, "\n", "\r\n")} {
		got := matchComments(d, s, []entry{n, {Scope: "file", Path: d.File}, {Scope: "line", Path: "other"}})
		if got.Unmapped != 0 || len(got.Comments) != 1 || got.Comments[0] != (feedback{Edge: 1, Start: 6, End: 7, Body: n.Body, Resolved: true}) {
			t.Fatalf("%+v", got)
		}
	}
	for name, change := range map[string]func(*entry){
		"unknown":           func(e *entry) { e.ID = "" },
		"deleted":           func(e *entry) { e.Side = "old" },
		"drift":             func(e *entry) { e.Drifted = true },
		"empty":             func(e *entry) { e.Anchor = "" },
		"stale":             func(e *entry) { e.Start = 3; e.End = 4 },
		"wrong quote":       func(e *entry) { e.Quote = "C17" },
		"blank":             func(e *entry) { e.Body = " " },
		"outside":           func(e *entry) { e.Start = 1; e.End = 1; e.Anchor = "connections:"; e.Quote = "" },
		"cross":             func(e *entry) { e.Start = 4; e.End = 5; e.Anchor = "  label: C17\n- from: a"; e.Quote = "" },
		"repeated subrange": func(e *entry) { e.Start = 5; e.End = 6; e.Anchor = "- from: a\n  to: b"; e.Quote = "" },
		"past end":          func(e *entry) { e.End = 100 },
		"backwards":         func(e *entry) { e.Start = 7; e.End = 6 },
	} {
		t.Run(name, func(t *testing.T) {
			bad := n
			change(&bad)
			got := matchComments(d, src, []entry{bad})
			if got.Unmapped != 1 || len(got.Comments) != 0 {
				t.Fatalf("%+v", got)
			}
		})
	}
}
