package main

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"os/exec"
	"path/filepath"
	"strings"
)

type session struct {
	ID   string
	PID  int
	Port int
	Args []string
}

func command(ctx context.Context, stdin []byte, args ...string) ([]byte, error) {
	cmd := exec.CommandContext(ctx, "crit", args...)
	cmd.Stdin = bytes.NewReader(stdin)
	return cmd.Output()
}

func active(ctx context.Context, path string) (session, error) {
	b, err := command(ctx, nil, "status", "--json")
	var report struct{ Sessions []session }
	if err != nil || json.Unmarshal(b, &report) != nil {
		return session{}, errors.New("cannot read Crit sessions. Check crit status --json")
	}
	var match session
	for _, s := range report.Sessions {
		if len(s.Args) != 1 || filepath.ToSlash(filepath.Clean(s.Args[0])) != path {
			continue
		}
		if match.ID != "" {
			return session{}, errors.New("multiple matching sessions. Keep one file review open")
		}
		match = s
	}
	if match.ID == "" || match.PID <= 0 || match.Port <= 0 {
		return session{}, errors.New("open just this file in Crit using the same relative path and working directory")
	}
	return match, nil
}

type entry struct {
	File   string `json:"file,omitempty"`
	Path   string `json:"path,omitempty"`
	Start  int    `json:"start_line,omitempty"`
	Line   int    `json:"line,omitempty"`
	End    int    `json:"end_line"`
	Body   string `json:"body"`
	Quote  string `json:"quote"`
	Anchor string `json:"anchor,omitempty"`
	ID     string `json:"id,omitempty"`
}

func (s session) find(ctx context.Context, want entry) (string, error) {
	b, err := command(ctx, nil, "comments", "--session", s.ID, "--json")
	var items []entry
	if err != nil || json.Unmarshal(b, &items) != nil {
		return "", errors.New("cannot verify the comment list. Check Crit before retrying")
	}
	for _, item := range items {
		if item.Path == want.File && item.Start == want.Line && item.End == want.End && item.Body == want.Body && item.Quote == want.Quote {
			// Crit splits on LF, retaining the final CR of a Windows excerpt.
			anchor := strings.TrimSuffix(strings.ReplaceAll(item.Anchor, "\r\n", "\n"), "\r")
			if anchor != want.Quote || item.ID == "" {
				return "", errors.New("a comment already exists with an unverified anchor. Check Crit")
			}
			return item.ID, nil
		}
	}
	return "", nil
}

// Paths, line numbers and quotes always come from the checked local snapshot.
// Crit owns the review file. Use its CLI for both writes and readback.
func (s session) save(ctx context.Context, d document, src string, index int, body string) (string, error) {
	current, err := active(ctx, d.File)
	if err != nil || current.ID != s.ID || current.PID != s.PID || current.Port != s.Port {
		return "", errors.New("the Crit session changed. Restart crit-review")
	}
	l := d.Links[index]
	e := entry{File: d.File, Line: l.Start, End: l.End, Body: body, Quote: d.Excerpts[index]}
	id, err := s.find(ctx, e)
	if err != nil {
		return "", err
	}
	if now, err := readSource(d.File); err != nil || now != src {
		return "", errors.New("the YAML changed. Restart crit-review before commenting")
	}
	if id != "" {
		return "Already in Crit · " + id, nil
	}
	b, err := json.Marshal([]entry{e})
	if err != nil {
		return "", err
	}
	if _, err = command(ctx, b, "comment", "--session", s.ID, "--json"); err != nil {
		return "", errors.New("write not confirmed. Check Crit before retrying")
	}
	id, err = s.find(ctx, e)
	now, readErr := readSource(d.File)
	if err != nil || id == "" || readErr != nil || now != src {
		return "", errors.New("the comment may have been saved. Check its source range in Crit before retrying")
	}
	return "Saved in Crit · " + id, nil
}
