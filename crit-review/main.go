// crit-review pairs a local diagram with an existing Crit file review.
package main

import (
	"context"
	"crypto/rand"
	_ "embed"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net"
	"net/http"
	"os"
	"path/filepath"
	"strings"
	"sync"
	"time"
	"unicode/utf8"
)

//go:embed page.html
var page string

type document struct {
	review
	File     string   `json:"file"`
	Excerpts []string `json:"excerpts"`
}

func readSource(path string) (string, error) {
	if !filepath.IsLocal(path) || !strings.HasSuffix(path, ".isotopo.yaml") || strings.ContainsAny(path, ":\r\n") {
		return "", errors.New("use a relative .isotopo.yaml path in the current directory tree")
	}
	if info, err := os.Lstat(path); err != nil || !info.Mode().IsRegular() {
		return "", errors.New("select a regular file, not a directory or symlink")
	}
	f, err := os.OpenInRoot(".", path)
	if err != nil {
		return "", err
	}
	defer f.Close()
	info, err := f.Stat()
	if err != nil || !info.Mode().IsRegular() || info.Size() > 256<<10 {
		return "", unsupported
	}
	b, err := io.ReadAll(io.LimitReader(f, 256<<10+1))
	if err != nil || len(b) > 256<<10 || !utf8.Valid(b) {
		return "", unsupported
	}
	normalized := strings.ReplaceAll(string(b), "\r\n", "\n")
	if strings.ContainsAny(normalized, "\r\u0085\u2028\u2029") {
		return "", unsupported
	}
	return string(b), nil
}

func load(path string) (document, string, error) {
	src, err := readSource(path)
	if err != nil {
		return document{}, "", err
	}
	lines := strings.Split(strings.ReplaceAll(src, "\r\n", "\n"), "\n")
	r, err := makeReview(strings.Join(lines, "\n"))
	if err != nil {
		return document{}, "", err
	}
	d := document{review: r, File: path}
	for _, l := range r.Links {
		d.Excerpts = append(d.Excerpts, strings.Join(lines[l.Start-1:l.End], "\n"))
	}
	return d, src, nil
}

type note struct {
	Action string `json:"action,omitempty"`
	Edge   *int   `json:"edge"`
	Body   string `json:"body"`
}

func serve(host, path string, d document, read func(context.Context) (discussion, error), save func(context.Context, int, string) (string, error)) http.Handler {
	data, _ := json.Marshal(d)
	nonce := rand.Text()
	html := strings.ReplaceAll(page, "__NONCE__", nonce)
	html = strings.Replace(html, "__DOCUMENT__", string(data), 1)
	var mu sync.Mutex
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Cache-Control", "no-store")
		w.Header().Set("Referrer-Policy", "no-referrer")
		w.Header().Set("X-Content-Type-Options", "nosniff")
		w.Header().Set("Content-Security-Policy", "default-src 'none'; script-src 'nonce-"+nonce+"'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'; style-src 'unsafe-inline'; font-src data:; img-src data:")
		if r.Host != host || r.URL.Path != path || r.URL.RawQuery != "" {
			http.NotFound(w, r)
			return
		}
		if r.Method == "GET" {
			w.Header().Set("Content-Type", "text/html; charset=utf-8")
			io.WriteString(w, html)
			return
		}
		if r.Method != "POST" || r.Header.Get("Origin") != "http://"+host || r.Header.Get("Content-Type") != "application/json" {
			http.Error(w, "Invalid request", 403)
			return
		}
		var n note
		dec := json.NewDecoder(http.MaxBytesReader(w, r.Body, 16384))
		dec.DisallowUnknownFields()
		if dec.Decode(&n) != nil || dec.Decode(new(any)) != io.EOF {
			http.Error(w, "Invalid request", 400)
			return
		}
		if n.Action == "comments" && n.Edge == nil && n.Body == "" {
			ctx, cancel := context.WithTimeout(r.Context(), 12*time.Second)
			defer cancel()
			notes, err := read(ctx)
			if err != nil {
				http.Error(w, err.Error(), 409)
				return
			}
			w.Header().Set("Content-Type", "application/json")
			json.NewEncoder(w).Encode(notes)
			return
		}
		if n.Action != "" || n.Edge == nil || *n.Edge < 0 || *n.Edge >= len(d.Links) || strings.TrimSpace(n.Body) == "" || len(n.Body) > 8192 {
			http.Error(w, "Select a connection and write a short comment.", 400)
			return
		}
		if !mu.TryLock() {
			http.Error(w, "Another comment is being saved.", 409)
			return
		}
		defer mu.Unlock()
		ctx, cancel := context.WithTimeout(r.Context(), 12*time.Second)
		defer cancel()
		msg, err := save(ctx, *n.Edge, strings.TrimSpace(n.Body))
		if err != nil {
			http.Error(w, err.Error(), 409)
			return
		}
		w.Header().Set("Content-Type", "text/plain; charset=utf-8")
		io.WriteString(w, msg)
	})
}

func run() error {
	if len(os.Args) != 2 {
		return errors.New("usage: crit-review FILE.isotopo.yaml")
	}
	path := filepath.ToSlash(filepath.Clean(os.Args[1]))
	d, src, err := load(path)
	if err != nil {
		return err
	}
	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()
	s, err := active(ctx, path)
	if err != nil {
		return err
	}
	ln, err := net.Listen("tcp4", "127.0.0.1:0")
	if err != nil {
		return err
	}
	defer ln.Close()
	route := "/" + rand.Text() + "/"
	host := ln.Addr().String()
	h := serve(host, route, d, func(ctx context.Context) (discussion, error) {
		return s.comments(ctx, d, src)
	}, func(ctx context.Context, i int, body string) (string, error) {
		return s.save(ctx, d, src, i, body)
	})
	fmt.Printf("Open http://%s%s\nReviewing %s in Crit. Press Ctrl+C to stop.\n", host, route, path)
	return (&http.Server{Handler: h, ReadTimeout: 8 * time.Second, WriteTimeout: 20 * time.Second, IdleTimeout: 60 * time.Second, MaxHeaderBytes: 16384}).Serve(ln)
}
func main() {
	if err := run(); err != nil {
		fmt.Fprintln(os.Stderr, err)
		os.Exit(1)
	}
}
