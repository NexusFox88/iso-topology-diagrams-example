# Review a diagram from a release archive

Pick a sample. Bash downloads the [0.1.0 preview](https://github.com/NexusFox88/iso-topology/releases/tag/reviews-v0.1.0), checks the pinned archive hashes and extracts it in a new temporary directory. Keep the printed directory while you inspect the examples. Remove it when done.

```sh
# Use Node 24 and Python 3.11+ for the reports.
npm install -g @nexusfox88/iso-topology@0.32.0
bash diagram-reviews/verify.sh reports
```

Open `netbox/after/index.html`. The check rejects B07. Follow C17 from A08 to the requested B08 on Leaf B. The other end stays on Build / eth1. Open `rackula/integrations/rackula/handoff/index.html` to check the two cabinets against the approved inventory. Run just `trace`, `relations`, `mermaid` or `n8n` to try a single report. Each ships editable inputs. Use a new output directory on reruns.

```sh
# Node 24 and Chrome. Set CHROME_PATH if needed.
bash diagram-reviews/verify.sh excalidraw
# JDK 21 and Maven 3.9. Installs extension artifacts in your Maven cache.
bash diagram-reviews/verify.sh quarkus
```

The Quarkus run packages the app with and without the extension. See its archive README to start Dev UI or remove version 0.1.0 from your Maven cache. These examples run locally. Installing dependencies requires access to the corresponding registries.

### Which drawing is stale?

Download `payment-schema` from an [installation run](https://github.com/NexusFox88/iso-topology-diagrams-example/actions/workflows/diagram-reviews.yml). Open `changes/index.html`. Both DBeaver format samples show `payments` pointing to `tenants`. The new SQLite snapshot points to `archived`. Only the ERD file records the field pairs. The job uses the same container and commands as the GitLab example, with no desktop session. It uses hand-written XML samples, so it checks the format and the SQLite migration independently of the desktop application.
