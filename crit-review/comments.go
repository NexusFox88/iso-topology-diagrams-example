package main

import (
	"context"
	"errors"
	"strings"
)

// Keep Crit's full review local to the CLI. Send only verified connector
// comments, never file-level notes, authors, replies or unrelated excerpts.
type feedback struct {
	Edge     int    `json:"edge"`
	Start    int    `json:"start"`
	End      int    `json:"end"`
	Body     string `json:"body"`
	Resolved bool   `json:"resolved"`
}

type discussion struct {
	Comments []feedback `json:"comments"`
	Unmapped int        `json:"unmapped"`
}

func anchorText(text string) string {
	return strings.TrimSuffix(strings.ReplaceAll(text, "\r\n", "\n"), "\r")
}

// An old note can still have a plausible line number after the file changes.
// Never guess from matching endpoints, labels or a repeated line of YAML.
func matchComments(d document, src string, notes []entry) discussion {
	result := discussion{Comments: []feedback{}}
	src = anchorText(src)
	source := "\n" + src + "\n"
	lines := strings.Split(src, "\n")
	for _, item := range notes {
		if item.Path != d.File || item.Scope != "line" {
			continue
		}
		result.Unmapped++
		if !item.currentLine() || item.Start < 1 || item.End < item.Start || item.End > len(lines) || strings.TrimSpace(item.Body) == "" {
			continue
		}
		for i, l := range d.Links {
			if item.Start < l.Start || item.End > l.End {
				continue
			}
			text := strings.Join(lines[item.Start-1:item.End], "\n")
			anchor := anchorText(item.Anchor)
			if strings.TrimSpace(anchor) == "" || text != anchor || (item.Quote != "" && !strings.Contains(text, anchorText(item.Quote))) {
				break
			}
			// LastIndex also catches two adjacent identical records sharing a newline.
			needle := "\n" + anchor + "\n"
			if strings.Index(source, needle) != strings.LastIndex(source, needle) {
				break
			}
			result.Comments = append(result.Comments, feedback{Edge: i, Start: item.Start, End: item.End, Body: item.Body, Resolved: item.Resolved})
			result.Unmapped--
			break
		}
	}
	return result
}

func (s session) check(ctx context.Context, file, src string) error {
	current, err := active(ctx, file)
	if err != nil || current.ID != s.ID || current.PID != s.PID || current.Port != s.Port {
		return errors.New("the Crit session changed. Restart crit-review")
	}
	if now, err := readSource(file); err != nil || now != src {
		return errors.New("the YAML changed. Restart crit-review")
	}
	return nil
}

func (s session) comments(ctx context.Context, d document, src string) (discussion, error) {
	if err := s.check(ctx, d.File, src); err != nil {
		return discussion{}, err
	}
	notes, err := s.list(ctx)
	if err != nil {
		return discussion{}, err
	}
	if err := s.check(ctx, d.File, src); err != nil {
		return discussion{}, err
	}
	return matchComments(d, src, notes), nil
}
