# Two servers, one tool name

[Watch the event replay](retries.mp4) · [Run the graph check](check_graph.py) · [Inspect the two local servers](capture_tools.py)

Each server exposes `search`. With distinct prefixes, a graph request should discover `inventory_search` and `archive_search` under separate parents. The first call succeeds. The first archive call deliberately fails. Its retry succeeds. The unused `sort` function has no call.

The recording shows a local report driven by actual ADK runner events. A scripted model chooses the calls. The test uses two real stdio processes without model credentials. It verifies the backend graph and event names, not browser highlighting in ADK Web.

### Repeat the graph test

The graph functions come from [ADK Python PR 7680](https://github.com/google/adk-python/pull/7680) at `37728c2a352f936b8622327b9fec817e9005a923`. Review that code first and use a disposable environment without credentials. Run these commands from the repository root with Python 3.12 and Bash.

```sh
here="$PWD/cases/adk"
work=$(mktemp -d)
cd "$work"
python3.12 -m venv .venv
source .venv/bin/activate
python -m pip install google-adk==2.13.0 mcp==1.30.0 graphviz==0.21
git init -q adk
git -C adk fetch --depth=1 https://github.com/google/adk-python.git 37728c2a352f936b8622327b9fec817e9005a923
git -C adk checkout --detach FETCH_HEAD
PYTHONPATH="$work/adk/src" OTEL_SDK_DISABLED=true python "$here/check_graph.py"
```

The check resolves the graph twice before the first call. It checks the two DOT edges and each runtime tool name. It writes only call identifiers, timing, status and tool identity to `adk.json`. To view it locally with Node 24 and `isotopo` 0.32.0 on PATH, extract the [replay archive](https://github.com/NexusFox88/iso-topology/releases/download/field-tools-v0.1.0/iso-topology-replay-0.1.0.tar.gz) into the working directory after [checking its digest](../../field-reviews/SHA256SUMS). Run `node replay/integrations/replay/cli.mjs adk adk.json report` and open `report/index.html`.
