# Can the agent add Redis without moving the rest of the drawing?

Start with the [saved project](before.isotopo.json). The synthetic Kubernetes
manifest declares Redis but the drawing lacks it. The two Terraform addresses
are a sanitized example, with no live cloud credentials.

With Python 3.10 or later and both iso-topology 0.30.0 binaries on PATH, run
`python3 replay.py` here. The script checks the failure, adds the two objects
in `additions.json` via the local MCP server and checks the resulting project
against the saved proposal. No model or account is required.

```sh
isotopo drift before.isotopo.json bindings.yaml --kubernetes cluster.yaml --terraform values.json
```

Expect exit 1 and the ID `k8s/Service/shop/redis`. Compare the proposed edit.

```sh
isotopo drift proposed.isotopo.json bindings.yaml --kubernetes cluster.yaml --terraform values.json
isotopo verify before.isotopo.json proposed.isotopo.json --expect ticket.json
isotopo studio proposed.isotopo.json
```

Four resource IDs now resolve. The API has one new connection to Redis.
All 24 existing positions and 27 routes stay put. The replay also moves Web
in a temporary copy and checks that review rejects the unrequested move.
Rollback means reopening the untouched baseline. Keep Terraform JSON local
when trying this with your own data.

[PR #6](https://github.com/NexusFox88/iso-topology-diagrams-example/pull/6)
runs both commands on the proposed drawing. The
[first run](https://github.com/NexusFox88/iso-topology-diagrams-example/actions/runs/52335235493)
caught the missing Redis node. The
[second run](https://github.com/NexusFox88/iso-topology-diagrams-example/actions/runs/52335487420)
matched the four resources and verified the graph change.
