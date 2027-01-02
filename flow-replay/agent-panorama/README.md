# Which chat owns the worker?

A coordinator hands off frontend work and asks the backend a question. Both paths have active workers. When a decision is waiting, which chat should you open?

[Watch the 18-second recording](https://raw.githubusercontent.com/NexusFox88/iso-topology-diagrams-example/main/flow-replay/agent-panorama/demo.mp4) · [Download the interactive replay](https://raw.githubusercontent.com/NexusFox88/iso-topology-diagrams-example/main/flow-replay/agent-panorama/orca.html)

![Tracing a question to a worker while the other delegation stays in context](preview.gif)

Save the HTML link as `orca.html` and open it locally. Choose **Trace question**, select **API smoke** and check the owning chat and branch. Switch to **Plan** with the worker selected. Use **Replay** to see how the paths change as the coordinator waits and resumes. Copying a chat ID in this replay only copies a fixture value.

| Frame | Snapshot | Edit in Studio |
| --- | --- | --- |
| 1 | [Initial delegation](frame-0.json) | [Project](o0.isotopo.json) |
| 2 | [Worker detail](frame-1.json) | [Project](o1.isotopo.json) |
| 3 | [Decision waiting](frame-2.json) | [Project](o2.isotopo.json) |
| 4 | [Coordinator resumes](frame-3.json) | [Project](o3.isotopo.json) |

## Connect a read-only inspector

The snapshots are a minimized replay based on the [Agent Panorama collector](https://github.com/kevennod9511/agent-panorama/blob/7c963680757d7d97381f7096ed8708dea546a039/src/collector.ts#L1813) and its [integration fixture](https://github.com/kevennod9511/agent-panorama/blob/7c963680757d7d97381f7096ed8708dea546a039/tests/integration.test.mjs#L70-L289). The additional handoff, worker activity and timing are simulated. There is no live connection to Orca.

```js
import { readDelegations } from '../src/adapters.mjs'

const { nodes, edges } = readDelegations({ bots: snapshot.bots })
const worker = nodes.find(node => node.worker && node.id === selectedDispatchId)
if (worker) showOwningChat(worker.chat)
```

Here `showOwningChat` is the host's navigation callback. For [Orca #91776](https://github.com/stablyai/orca/issues/91776), the viewer only needs a read-only snapshot. The host should resolve opaque IDs and keep decisions in the [owning chat](https://github.com/stablyai/orca/blob/c5465c9ab0035af7bd595d69a24acebc8bf0b7fa/src/main/runtime/orchestration/dock/worker-dock-elsewhere.ts#L1-L17).

- Match both ends of active delegations by bot and chat ID. Drop stale links. A question identifies a relationship and does not establish which request started a worker.
- Key a worker by dispatch ID, falling back to worker ID. Recompute the selected path on refresh and clear it if the owner disappears. Keep unrelated nodes in place.
- This replay shows one selected chat per bot in a small tree. Conflicting owners, cycles and paths that require two chats on one bot raise errors. Fall back to the existing list in those cases. A larger view should key vertices by bot and chat together.

No shell access, approval, worktree cleanup or remote focus action is needed for path selection. A host can reuse just the [data adapter](../src/adapters.mjs) without running the renderer in the plugin.

[Rebuild, test and edit](../) · [Notices](../THIRD_PARTY.txt)
