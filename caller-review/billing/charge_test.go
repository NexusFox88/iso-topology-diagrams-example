package billing

import "testing"

func TestInvoice(t *testing.T) {
	// Rounding each five-cent line separately would lose a cent.
	line := Line{Cents: 5, Extras: []Line{{Cents: 5}}}
	if got := Invoice(Cart{}, line); got != 11 {
		t.Fatalf("invoice = %d cents, want 11", got)
	}
}

func TestQuote(t *testing.T) {
	line := Line{Extras: []Line{{Cents: 5}, {Extras: []Line{{Cents: 5}}}}}
	if got := Quote(Cart{}, line); got != 10 {
		t.Fatalf("quote = %d cents, want 10", got)
	}
}
