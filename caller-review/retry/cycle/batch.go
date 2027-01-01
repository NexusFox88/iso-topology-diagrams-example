package cycle

// Each pass consumes one retry. Three separate phases keep the cycle visible
// when walking the static graph in reverse.
func Acquire(left int) {
	if left > 0 {
		Send(left)
	}
}
func Send(left int)   { Decide(left) }
func Decide(left int) { Acquire(left - 1) }
