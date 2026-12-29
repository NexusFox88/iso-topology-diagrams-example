# Move reporting reads to a replica

An order must reach the writer. The dashboard can tolerate replication lag.
Both services currently use the primary. Which connection can change?

![Insights reads the replica. Orders still writes to the primary.](proposal.png)

[Inventory](topology.tf) describes a load balancer, two ECS services and two
RDS roles. [Application configuration](application.json) supplies the missing
fact, which database each service actually uses in this example. These are
sample inputs. Nothing connects to an AWS account or deploys infrastructure.

| Open in Studio | What to follow |
| --- | --- |
| [Current](current.isotopo.json) | ALB routes to Orders and Reports. Both use Primary. |
| [Saved](studio.isotopo.json) | Reports was dragged and renamed Insights in Studio. Its ID is still `reports`. |
| [Proposal](proposed.isotopo.json) | Only the report query moves. Primary still replicates to Replica. |

## Reproduce the handoff

Use Node.js, npm and Python 3.10 or newer. In the extracted folder run

```sh
npm install --global @nexusfox88/iso-topology@0.30.0
isotopo --version
python3 replay.py
isotopo review studio.isotopo.json proposed.isotopo.json
isotopo verify studio.isotopo.json proposed.isotopo.json --expect expected.json
```

The replay starts a new local MCP process per call. It rebuilds the current
diagram from [YAML](current.yaml), then passes the project saved by Studio
to the edit step. It checks all five positions, the name, the lock and the
four unaffected routes. Finally it deliberately sends the order write to
Replica and requires the verifier to reject it. All generated files live in
a temporary directory. Once the binaries are installed this runs offline.

To make your own proposal, copy `studio.isotopo.json` to `mine.isotopo.json`
and open it with `isotopo studio mine.isotopo.json`. Change the reporting
connection in Source. Compare your copy against the saved file. The
[rule](expected.json) protects this particular review, including port choices.

[Try the two-session Claude Code exercise](https://iso-topology.beauty/guides/claude-code-architecture-diagram#continue-from-a-saved-cloud-diagram).
The supplied projects are reproducible fixtures. The recording shows automated
Studio controls and an MCP edit. It does not record a Claude Code conversation.
