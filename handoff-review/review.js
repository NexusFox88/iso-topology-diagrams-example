import { readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { pathToFileURL } from "node:url";
import { trace } from "./trace.js";
import { render } from "./draw.js";
import { rehearsal } from "./sample.js";

const quantity = (n, item) => n + " " + item + (n === 1 ? "" : "s");
const safe = value => JSON.stringify(value).replaceAll("<", "\\u003c");

export function report(model, rehearsal = false) {
  const wide = render(model), narrow = render(model, true);
  const events = model.routes.flatMap(r => r.seq).length;
  const planned = model.routes.filter(r => r.planned);
  const extra = model.routes.filter(r => !r.planned);
  const missing = planned.filter(r => !r.seq.length);
  const title = !planned.length ? quantity(events, "handoff") + " logged" :
    extra.length ? quantity(extra.length, "extra route") + " in " + quantity(events, "handoff") :
    quantity(planned.length, "planned route") + ", " + (planned.length - missing.length) + " logged";
  const caption = !planned.length ? "No explicit routes in the opening plan. Dashed arrows show only recorded handoffs." :
    extra.length ? extra[0].from + " → " + extra[0].to + " first appeared at event #" + extra[0].seq[0] +
      ". The opening plan had no route in that direction." :
    missing.length ? "A planned route without a handoff event stays gray. The log alone cannot tell us whether it happened." :
    "Every planned route has a handoff event. Select a route to see its sequence numbers.";
  // Keep SVG fragment IDs scoped to one projection at a time.
  const data = {
    SVG: wide.svg, VERTICAL: narrow.svg, MODEL: safe(model), PROJECT: safe([wide.editable, narrow.editable]), TITLE: title,
    CAPTION: caption, COUNT: quantity(model.routes.length, "route"),
    START: model.start, END: model.end,
    ORIGIN: rehearsal ? "Scripted SDK example" : "Event log"
  };
  const page = readFileSync(new URL("./viewer.html", import.meta.url), "utf8")
    .replace(/@@(\w+)@@/g, (token, key) => data[key] ?? token);
  const script = page.split("<script>")[1].split("</script>")[0];
  return page.replace("@@HASH@@", createHash("sha256").update(script).digest("base64"));
}

async function main([input, output, start, ...other]) {
  if (!input || !output?.endsWith(".html") || other.length)
    throw Error("Usage: node review.js <events.jsonl|--demo> <new.html> [opening-seq]");
  const demo = input === "--demo";
  const text = demo ? await rehearsal() : readFileSync(input, "utf8");
  const page = report(trace(text, start === undefined ? undefined : Number(start)), demo);
  writeFileSync(output, page, { flag: "wx", mode: 0o600 });
  console.log("Open " + output);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  main(process.argv.slice(2)).catch(e => { console.error(e.message); process.exitCode = 1; });
