# Does cancelling an order always send a refund?

In Medusa, a cancellation event can be emitted alongside the refund work. The order status changes later. Even when the refund workflow runs, a zero balance skips the refund call.

[Watch the 24-second recording](https://raw.githubusercontent.com/NexusFox88/iso-topology-diagrams-example/main/flow-replay/understand-anything/demo.mp4) · [Download the interactive walkthrough](https://raw.githubusercontent.com/NexusFox88/iso-topology-diagrams-example/main/flow-replay/understand-anything/understand.html)

![Selecting Refund, following its two branches and returning to the cancellation workflow](preview.gif)

Save the HTML link as `understand.html` and open it locally. Start on **Refund**, choose **Explore refund logic** and switch from **$48.00** to **$0.00**. Follow the highlighted branch. Switch to **Mermaid** for a copyable flowchart or **Plan** to check the connections. Press Escape twice to get back to the order.

| Detail | Edit in Studio | Mermaid |
| --- | --- | --- |
| Order cancellation | [Order](order.isotopo.json) | [Source](order.mmd) |
| Four parallel operations | [Parallel work](parallel.isotopo.json) | [Source](parallel.mmd) |
| Positive and zero balances | [Refund](refund.isotopo.json) | [Source](refund.mmd) |

## Add detail to a selected flow

For [Understand-Anything #94](https://github.com/KnowifyLab/Understand-Anything/issues/94), the useful place to start is the existing sidebar. Keep the summary visible. Offer a deeper view only when the selected flow has evidence at the same revision.

```js
import { flowDetail } from '../src/adapters.mjs'

const detail = flowDetail(graph, logic, 'flow:parallel')
if (detail) showLogic(detail.nodes, detail.edges)
else showSummary()
```

Here `showLogic` and `showSummary` stand for host callbacks. The [domain graph](domain-graph.json) follows the [upstream graph schema](https://github.com/KnowifyLab/Understand-Anything/blob/c52a8315e7e6df3c56cac6313a3d3dd9cbd7900a/understand-anything-plugin/packages/core/src/schema.ts#L482-L493). I traced the steps by hand in [cancel-order.ts](https://github.com/medusajs/medusa/blob/15f04e74b17149bd7dd6eaaa5918def52d85d74b/packages/core/core-flows/src/order/workflows/cancel-order.ts#L182-L192) and [refund-captured-payments.ts](https://github.com/medusajs/medusa/blob/15f04e74b17149bd7dd6eaaa5918def52d85d74b/packages/core/core-flows/src/order/workflows/payments/refund-captured-payments.ts#L50-L106). The dollar values are illustrative. No orders are submitted.

- Use `flow_step.weight` to order the step list. Derive execution edges separately. In this case `parallelize` makes four siblings.
- [logic.json](logic.json) is an example companion file. It pairs the commit with per-step excerpts, child flows and explicit edges per layer. It is local to this example. The upstream analyzer does not produce it.
- Generate detail with the domain analysis, validate step IDs and source ranges, and render the stored flow on click. Missing detail, unknown endpoints or a different commit should leave the summary intact. Keep a breadcrumb to return to the parent step.

[Rebuild, test and edit](../) · [Notices](../THIRD_PARTY.txt)
