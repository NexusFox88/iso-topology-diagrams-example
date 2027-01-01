package api

import "example.org/retry/app"

func Start(w app.Worker)  { w.Run() }
func Handle(w app.Worker) { Start(w) }
