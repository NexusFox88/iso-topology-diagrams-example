package billing

// A line is a charge in cents with optional nested extras.
type Line struct {
	Cents  int
	Extras []Line
}

type Cart struct{}

func (c Cart) Subtotal(line Line) int {
	cents := line.Cents
	for _, extra := range line.Extras {
		cents += c.Subtotal(extra)
	}
	return cents
}

type Pricer interface{ Subtotal(Line) int }

// Apply the sample 10% fee once per invoice, rounded down to a cent.
func Invoice(c Cart, line Line) int {
	cents := c.Subtotal(line)
	return cents + cents/10
}

// A quote excludes the invoice fee and can use another pricing policy.
func Quote(p Pricer, line Line) int { return p.Subtotal(line) }
