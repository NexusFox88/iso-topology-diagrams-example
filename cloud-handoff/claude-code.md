# Can a new Claude Code session change one connection without moving the diagram?

An engineer moved **Reports** in Studio and renamed it **Insights**. The next
change is a database cutover. Insights can read slightly stale data. Orders must
still write to Primary. The tricky part is that the label changed, but the node
ID is still `reports`.

[Before the human edit](current.isotopo.json) · [Saved in Studio](studio.isotopo.json) · [Expected change](proposed.isotopo.json)

![The reporting read ends at Replica. The order write still ends at Primary.](proposal.png)

## Rehearse the handoff locally

From this directory with Node 20+ and Python 3.10+, install the public package and run the check.

~~~sh
npm install -g @nexusfox88/iso-topology@0.36.0
python3 replay.py
~~~

The replay starts fresh MCP processes and uses the saved project as the handoff.
It also tests a deliberately wrong proposal. It runs without a model account.
The two prompts below are an exercise you can try with Claude Code.

## First session

Open this directory in Claude Code and ask:

~~~text
Read application.json and topology.tf. Open current.isotopo.json and show me
which service can tolerate lag. Keep the diagram unchanged. Tell me which
facts came from application configuration and which came from Terraform.
~~~

Open a copy of the starting project with isotopo studio. Move Reports, rename it
Insights and save the project. To reproduce the exact check below, use the supplied
Studio save. Start a fresh session with only the saved file in a new folder.

~~~sh
mkdir -p trial
cp studio.isotopo.json trial/candidate.isotopo.json
cd trial
claude
~~~

## Second session

~~~text
Edit candidate.isotopo.json in place. Move only the Insights read to Replica.
Use the existing reporting node's right port and the replica's front port.
Keep names, IDs, positions, locks and all other routes. Do not regenerate the
drawing. Render the result with isotopo and report the changed endpoints.
~~~

Back in the parent directory, check the candidate against the original save.
Keep the expectation file independent of the editing session.

~~~sh
isotopo review studio.isotopo.json trial/candidate.isotopo.json
isotopo verify studio.isotopo.json trial/candidate.isotopo.json --expect expected.json
~~~

Look for **0 moved nodes**, **1 removed connection**, **1 added connection**
and **4 unchanged routes**. The expected change is from reports → primary to
reports → replica. Sending Orders to Replica instead leaves five nodes and five
edges and still fails the check. [Read the exact port contract](expected.json).

[Claude Code setup and Studio walkthrough](https://iso-topology.beauty/guides/claude-code-architecture-diagram) · [Compare other diagrams in two views](../two-views/)
