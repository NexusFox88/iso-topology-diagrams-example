# Which database gets the write from API B?

[Open the AWS diagram editor](https://nexusfox88.github.io/iso-topology/aws/) and choose **Compare**. Both views come from [one editable project](https://nexusfox88.github.io/iso-topology/aws/start.isotopo.json). No cloud account is needed.

[![An AWS two-zone diagram in the browser, with both projections and the API B to RDS primary connection selected.](compare.png)](https://nexusfox88.github.io/iso-topology/aws/)

1. Start in the [isometric drawing](https://nexusfox88.github.io/iso-topology/aws/iso.svg). Find API B and the standby on the same platform in zone B.
2. Check the [plan](https://nexusfox88.github.io/iso-topology/aws/plan.svg). The solid line from API B crosses into zone A and ends at the primary. The dashed arrow from primary to standby represents replication.
3. Rename **API B** to **Orders**. Both drawings should update. Use **Save project**. Once the editor has loaded, use **Open** to load the downloaded file or [this saved copy](orders.isotopo.json). Verify the new name and the cross-zone connection.
4. For a review exercise, reconnect the Orders write to the standby. Ask a teammate to spot the changed endpoint in the plan. Undo the change before exporting the pair.

The lines describe the example's logical data flow. The browser only edits the diagram. It cannot change your AWS resources.

## Check the saved change in Git

The two files here are the [starting project](start.isotopo.json) and the [saved rename](orders.isotopo.json). From this directory, with Node.js 20+ and system tar, run:

```sh
npx --yes --package=@nexusfox88/iso-topology@0.31.0 isotopo review start.isotopo.json orders.isotopo.json --json
```

Look for one changed field (`label` on `az_b/api_b`), seven preserved connections and seven unchanged routes. Both files carry the same two spacing and clearance warnings. Zoom in on the cross-zone line before using the drawing in a slide. A stable route can still be hard to read.
