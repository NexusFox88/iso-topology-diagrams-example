import { Office } from "mas-office";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

// A scripted rehearsal using the public SDK and its real file transport.
export async function rehearsal() {
  const workspace = mkdtempSync(join(tmpdir(), "prices-"));
  try {
    const office = new Office({ workspace });
    const run = office.project("prices").run({
      title: "Compare two headphone offers", runId: "shipping-check",
      structure: {
        topology: "graph", title: "Headphone offers", version: 1,
        lead: { id: "lead", name: "Lead" }, groups: [],
        roles: [
          { id: "retail", name: "Retail", handsTo: "checker" },
          { id: "resale", name: "Resale", handsTo: "checker" },
          { id: "checker", name: "Checker", handsTo: "lead" }
        ]
      }
    });
    const retail = run.agent("retail"), resale = run.agent("resale"), checker = run.agent("checker");
    retail.handoff(checker);
    resale.handoff(checker);
    checker.handoff(retail, { reason: "Check the shipping fee" });
    retail.handoff(checker);
    checker.handoff(run.lead);
    run.finish();
    await office.close();
    return readFileSync(join(workspace, "prices/mas/events.jsonl"), "utf8");
  } finally {
    rmSync(workspace, { recursive: true, force: true });
  }
}
