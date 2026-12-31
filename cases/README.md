# Five checks you can repeat

| Question | Input | Recording |
| --- | --- | --- |
| [Which resource depends on H2?](quarkus/) | A running Quarkus app and one Java patch | [Select a dependency, add a bean, revert](quarkus/parcel.mp4) |
| [Which messages can run in parallel?](excalidraw/) | An editable order board and three arrow IDs | [Replay the SVG](excalidraw/replay.mp4) |
| [Did the cache receive this request?](jaeger/) | An offline checkout trace and Jaeger service-hop fixtures | [Find a timeout](jaeger/timeout.mp4) |
| [Which three columns reference the same user?](drizzle/) | Two adjacent OpenStatus migration snapshots | [Switch from tables to columns](drizzle/escalation.mp4) |
| [Which search tool failed and retried?](adk/) | Two stdio servers and an ADK runner | [Replay recorded calls](adk/retries.mp4) |

The examples use local data and pinned releases. The Google ADK case separately checks an upstream pull request. It is opt-in. The [CI jobs](../.github/workflows/reproduce.yml) only run the released Quarkus extension, Drizzle report and Jaeger comparison.
