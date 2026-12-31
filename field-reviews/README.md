# Install the field examples in an empty directory

This reader uses the [published preview](https://github.com/NexusFox88/iso-topology/releases/tag/field-tools-v0.1.0) and the npm CLI. It needs Bash, Node 24, Python 3.12, shasum, curl and tar. Put isotopo 0.32.0 on PATH. Choose one group from the repository root.

| Command | Additional requirements | Expected result |
| --- | --- | --- |
| `bash field-reviews/verify.sh reports` | PyYAML and resvg 0.47.0 | Versioned events, five offline replays, a raised pipe crossing and two changed dependencies among 60 Terraform resources |
| `bash field-reviews/verify.sh browser` | Playwright for Python, Chrome and resvg 0.47.0 | Gitea preview, a 120-node PDF, three editable cloud diagrams and two isolated resource views |
| `bash field-reviews/verify.sh energy` | Playwright for Python and Chrome | Two offline card checks and a locally built Grafana development panel |

The runner verifies the pinned SHA-256 of each archive before extraction. Open the working directory printed at startup. Follow the README inside any package to replace the sample. Remove that directory to uninstall the examples. No dashboards, clusters or upstream repositories are modified. These checks cover the downloaded artifacts, not production plugin approvals or live access to a host.

On pull requests the reports job attaches the two sample OrderCreated versions in separate folders for three days. Download the artifact and open each index.html. The source is the approved public snapshot bundled in the preview.
