package app_test

import (
	"example.org/retry/app"
	"testing"
)

func TestStop(t *testing.T) {
	calls := 0
	w := app.Worker{Remaining: 2, Send: func() bool { calls++; return false }}
	app.Start(w)
	if calls != 3 {
		t.Fatalf("got %d attempts", calls)
	}
}
