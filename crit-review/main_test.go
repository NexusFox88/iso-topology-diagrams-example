package main

import (
	"context"
	"net/http"
	"net/http/httptest"
	"os"
	"strings"
	"testing"
)

func TestEndpoint(t *testing.T) {
	d, _, err := load("service.isotopo.yaml")
	if err != nil {
		t.Fatal(err)
	}
	d.File = "</script><script>alert(0)</script>"
	const host = "127.0.0.1:3574"
	const route = "/only-here/"
	const origin = "http://" + host
	const valid = `{"edge":0,"body":"  ship it " }`
	calls := 0
	reads := 0
	h := serve(host, route, d, func(context.Context) (discussion, error) {
		reads++
		return discussion{}, nil
	}, func(_ context.Context, i int, b string) (string, error) {
		calls++
		if i != 0 || b != "ship it" {
			t.Fatal(i, b)
		}
		return "verified", nil
	})
	for _, x := range []struct {
		method, url, from, body string
		status                  int
	}{
		{"GET", origin + route, "", "", 200},
		{"GET", origin + "/", "", "", 404},
		{"GET", "http://wrong.test" + route, "", "", 404},
		{"POST", origin + route, "http://other.test", valid, 403},
		{"POST", origin + route, "", valid, 403},
		{"POST", origin + route, origin, `{"edge":0,"line":12,"body":"abc"}`, 400},
		{"POST", origin + route, origin, `{"edge":-1,"body":"abc"}`, 400},
		{"POST", origin + route, origin, `{"edge":3,"body":"abc"}`, 400},
		{"POST", origin + route, origin, `{"body":"abc"}`, 400},
		{"POST", origin + route, origin, valid + valid, 400},
		{"POST", origin + route, origin, strings.Replace(valid, "ship it", strings.Repeat("a", 17000), 1), 400},
		{"POST", origin + route, "", `{"action":"comments"}`, 403},
		{"POST", origin + route, origin, `{"action":"comments","edge":0,"body":"x"}`, 400},
		{"POST", origin + route, origin, `{"action":"comments"}`, 200},
		{"POST", origin + route, origin, valid, 200},
	} {
		r := httptest.NewRequest(x.method, x.url, strings.NewReader(x.body))
		r.Header.Set("Origin", x.from)
		r.Header.Set("Content-Type", "application/json")
		w := httptest.NewRecorder()
		h.ServeHTTP(w, r)
		if w.Code != x.status {
			t.Fatalf("%s %s got %d want %d", x.method, x.url, w.Code, x.status)
		}
		if x.status == 200 && x.method == http.MethodGet && (strings.Contains(w.Body.String(), d.File) || strings.Contains(w.Body.String(), "__DOCUMENT__") || !strings.Contains(w.Header().Get("Content-Security-Policy"), "frame-ancestors 'none'")) {
			t.Fatal("unsafe or incomplete page")
		}
	}
	if reads != 1 {
		t.Fatal(reads)
	}
	if calls != 1 {
		t.Fatal(calls)
	}
}

func TestInputBoundary(t *testing.T) {
	t.Chdir(t.TempDir())
	const file = "review.isotopo.yaml"
	if err := os.WriteFile(file, []byte("one\r\ntwo\r"), 0600); err != nil {
		t.Fatal(err)
	}
	for _, path := range []string{file, "../escape.isotopo.yaml", "file.yaml", "missing.isotopo.yaml"} {
		if _, err := readSource(path); err == nil {
			t.Fatal(path)
		}
	}
	if err := os.WriteFile(file, []byte("one\r\ntwo"), 0600); err != nil {
		t.Fatal(err)
	}
	if err := os.Symlink(file, "alias.isotopo.yaml"); err == nil {
		if _, err := readSource("alias.isotopo.yaml"); err == nil {
			t.Fatal("followed symlink")
		}
	}
}
