import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync, execFileSync } from "node:child_process";
import { trace } from "./trace.js";
import { report } from "./review.js";
import { rehearsal } from "./sample.js";
import { project, render } from "./draw.js";

const fixture = name => readFileSync("fixtures/" + name + ".jsonl", "utf8");
const staged = fixture("01-staged-team");
const dynamic = fixture("02-dynamic-and-failure");
const log = events => events.map(([type, agentId, data = {}, runId], i) =>
  JSON.stringify({ v: "0.2", type, agentId, data, runId, seq: i + 1, ts: "2026-11-06T10:00:01Z" })).join("\n");
const start = ["run.started", "lead", { structure: { roles: [{ id: "a", handsTo: "lead" }] } }];
const run = ["run.started"];
const back = ["handoff", "lead", { to: "a" }];

test("upstream 01: agent.finished saying Handed over is not evidence", () => {
  const model = trace(staged);
  assert.deepEqual(model.routes, [
    { from: "finder-a", to: "checker", planned: true, seq: [5] },
    { from: "finder-b", to: "checker", planned: true, seq: [] },
    { from: "checker", to: "lead", planned: true, seq: [] }
  ]);
  assert.deepEqual(model, trace(staged.trim().split("\n").reverse().join("\r\n")));
  const html = report(model);
  assert.match(html, /3 planned routes, 1 logged/);
  assert.doesNotMatch(html, /Currys|Handed over|www\.currys|Shortlist/);
});

test("upstream 02: parent IDs do not create routes", () => {
  const model = trace(dynamic);
  assert.deepEqual(model.routes, [{ from: "worker-1", to: "reviewer", planned: false, seq: [5] }]);
  const html = report(model);
  assert.match(html, /1 handoff logged/);
  assert.doesNotMatch(html, /Rate limited|planner/);
});

test("public SDK log: one return and two occurrences on one route", async () => {
  const model = trace(await rehearsal());
  assert.deepEqual(model.routes, [
    { from: "retail", to: "checker", planned: true, seq: [2, 5] },
    { from: "resale", to: "checker", planned: true, seq: [3] },
    { from: "checker", to: "lead", planned: true, seq: [6] },
    { from: "checker", to: "retail", planned: false, seq: [4] }
  ]);
  for (const vertical of [false, true]) {
    const a = project(model, vertical);
    const b = project({ ...model, routes: model.routes.slice(0, 3) }, vertical);
    const parts = p => JSON.parse(p.source).nodes.scene.parts;
    assert.deepEqual(parts(a), parts(b));
    const {svg} = render(model, vertical);
    assert.equal(svg.match(/data-connector="/g).length, 4);
    assert.equal(svg.match(/stroke-dasharray="/g).length, 1);
  }
  assert.equal(report(model, true), report(trace(await rehearsal()), true));
});

test("a repeated run needs explicit selection and inherits only the plan", () => {
  const text = log([start, ["handoff", "a", { to: "lead" }], run, back]);
  assert.throws(() => trace(text), /1, 3/);
  assert.throws(() => trace(text, 2), /Unknown/);
  assert.equal(trace(text, 1).routes.length, 1);
  assert.deepEqual(trace(text, 3).routes.map(r => r.seq), [[], [4]]);
  assert.throws(() => trace(log([start, [...back, "other"]])), /Overlapping/);
});

test("no status or command implies a handoff", () => {
  const model = trace(log([start, ["agent.status","a",{state:"handoff",to:"lead"}],
    ["command.assign", "lead", {cmdId:"one", title:"x", handsTo:"a"}]]));
  assert.deepEqual(model.routes[0].seq, []);
  assert.match(report(model), /1 planned route, 0 logged/);
});

test("planned cycles, reverse directions and missing targets", () => {
  const cycle = trace(log([["run.started","lead",{structure:{roles:[
    { id:"a",handsTo:"b" }, { id:"b",handsTo:"a" }
  ]}}], ["handoff","a",{to:"b"}], ["handoff","b",{to:"a"}]]));
  for (const vertical of [true, false]) render(cycle, vertical);
  const invalid = roles => trace(log([["run.started","lead",{structure:{roles}}],back]));
  assert.throws(() => invalid([{ id:"foo",handsTo:"unknown" }]), /Unknown planned/);
  assert.throws(() => invalid([{ id:"foo" },{ id:"foo" }]), /Duplicate/);
  assert.throws(() => trace(log([run, ["handoff","a",{}]])), /invalid/);
  assert.throws(() => trace(log([run, ["handoff","a",{to:"a"}]])), /self/);
  assert.throws(() => trace(log([run, ["handoff","a",{to:""}]])), /Invalid agent/);
  assert.throws(() => trace(log([run, ["handoff","a",{to:"</script>"}]])), /Invalid agent/);
  assert.throws(() => trace(log([run])), /No explicit/);
  assert.throws(() => trace(log([run,back])+"\n"+log([run])), /duplicate/);
  assert.throws(() => trace(staged+"{"), /invalid/);
});

test("one command leaves inputs and unrelated output intact", () => {
  const dir = mkdtempSync(join(tmpdir(), "review-test-"));
  try {
    const src = join(dir,"events.jsonl"), out = join(dir,"out.html");
    writeFileSync(src, staged);
    const invoke = () => spawnSync(process.execPath, ["review.js",src,out]);
    assert.equal(invoke().status, 0);
    assert.equal(readFileSync(src, "utf8"), staged);
    assert.equal(readFileSync(out,"utf8"), report(trace(staged)));
    writeFileSync(out,"keep");
    assert.notEqual(invoke().status, 0);
    assert.equal(readFileSync(out,"utf8"),"keep");
  } finally {
    rmSync(dir, {recursive:true,force:true});
  }
});

test("the return route has its own lane in both isometric orientations", async () => {
  const model = trace(await rehearsal());
  const dir = mkdtempSync(join(tmpdir(), "handoff-projection-"));
  try {
    for (const vertical of [false, true]) {
      const path = join(dir, "editable.isotopo.json");
      writeFileSync(path, JSON.stringify(project(model, vertical)));
      execFileSync("isotopo", ["render","--no-repair","--projection","iso",path,dir],
        {env: {...process.env, ISOTOPO_TELEMETRY:"0"}});
      const svg = readFileSync(join(dir,"topology.svg"), "utf8");
      const routes = new Map([...svg.matchAll(/data-connector="(\d+)"[^>]*data-route="([^"]+)"/g)]
        .map(([,id,s]) => [id,s.split(" ").map(point => point.split(",").slice(2).map(Number))]));
      assert.equal(routes.size, 4);
      function lane(id) {
        const points = routes.get(id);
        const axis = vertical ? 1 : 0;
        const turns = points.slice(1).filter((p,i) => p[axis] === points[i][axis] && p[1-axis] !== points[i][1-axis]);
        assert.equal(turns.length, 1);
        return turns[0][axis];
      }
      assert.ok(Math.abs(lane("0") - lane("3")) > 20);
    }
  } finally {
    rmSync(dir, {recursive:true,force:true});
  }
});
