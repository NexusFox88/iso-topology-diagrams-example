# What goes offline when Access A shuts down?

Build 02 has a single Ethernet link. Move the switch end of C17 from
`access_a:A08` to `access_b:B08` before taking Access A out of service.
The build host loses its link while the cable is out. Check the target
port's configuration and schedule the interruption with the build team.

## Rehearse the change

Install iso-topology 0.30.0 or later. Work from this directory.

```sh
isotopo network render current.network.yaml review --failure device:access_a --move C17 access_a:A08 access_b:B08
isotopo network impact current.network.yaml device:access_a
isotopo network impact review/proposed.network.yaml device:access_a
```

Open `review/index.html` offline. **Rack perspective** follows C17.
Check **B08** at U37 and the unchanged server end at U25 in
`review/proposed-schedule.csv`. Build 01 and Storage will each depend on a
single path during maintenance. Check VLANs and service health on site.

## Try the wrong port

```sh
isotopo network move current.network.yaml C17 access_a:A08 access_b:B07 > wrong.yaml
isotopo network verify current.network.yaml wrong.yaml C17 access_a:A08 access_b:B08
```

Both jacks are free. The second command rejects B07. Replace
`wrong.yaml` in that command with `review/proposed.network.yaml` to
check the approved move. The workflow reads only the proposed file from
the pull request. Its baseline, command and authorized ports are fixed
outside the candidate inventory.

[Compare the two revisions in PR #5](https://github.com/NexusFox88/iso-topology-diagrams-example/pull/5/commits).
The [B07 check](https://github.com/NexusFox88/iso-topology-diagrams-example/actions/runs/52333528820)
failed. The [B08 check](https://github.com/NexusFox88/iso-topology-diagrams-example/actions/runs/52333841901)
verified the other 11 cables and all 9 devices.
