# Install the field examples in an empty directory

This reader uses the [published preview](https://github.com/NexusFox88/iso-topology/releases/tag/field-tools-v0.1.0) and the npm CLI. It needs Bash, Node 24, Python 3.12, shasum, curl and tar. Put isotopo 0.32.0 on PATH. Choose one group from the repository root.

| Command | Additional requirements | Expected result |
| --- | --- | --- |
| `bash field-reviews/verify.sh reports` | PyYAML and resvg 0.47.0 | Versioned events, five offline replays, a raised pipe crossing and two changed dependencies among 60 Terraform resources |
| `bash field-reviews/verify.sh browser` | Playwright for Python, Chrome and resvg 0.47.0 | Gitea preview, a 120-node PDF, three editable cloud diagrams and two isolated resource views |
| `bash field-reviews/verify.sh energy` | Playwright for Python and Chrome | Two offline card checks and a locally built Grafana development panel |

The runner verifies the pinned SHA-256 of each archive before extraction. Open the working directory printed at startup. Follow the README inside any package to replace the sample. Remove that directory to uninstall the examples. No dashboards, clusters or upstream repositories are modified. These checks cover the downloaded artifacts, not production plugin approvals or live access to a host.

On pull requests the reports job attaches the two sample OrderCreated versions in separate folders for three days. Download the artifact and open each index.html. The source is the approved public snapshot bundled in the preview.

### Which search failed?

To generate a fresh trace, use Python 3.12 with the reports prerequisites above.

```sh
python3 -m venv .adk
.adk/bin/python -m pip install google-adk==1.25.0 google-genai==1.75.0 mcp==1.27.1
ADK_PYTHON="$PWD/.adk/bin/python" bash field-reviews/verify.sh reports
```

In the printed directory, open `replay/integrations/replay/dispatch/index.html`. The ADK runner uses a scripted model and two local MCP processes. No API key is needed. Both services advertise `search`. Inventory succeeds, Archive fails and Archive succeeds on retry. The recording pairs responses by call ID, omits arguments and return values, and keeps the unused `sort` function separate. Opening the report never starts a tool.

要核对同名工具的来源，按以上命令运行。第二次失败的是归档服务。第三次是它的重试，库存服务只收到第一次请求。
