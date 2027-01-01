package app

type Runner interface{ Run() }
type Worker struct {
	Remaining int
	Send      func() bool
}

func (w Worker) Run() {
	if !w.Send() {
		Retry(w)
	}
}

func Retry(w Worker) {
	if w.Remaining > 0 {
		w.Remaining--
		w.Run()
	}
}

func Start(r Runner) { r.Run() }
