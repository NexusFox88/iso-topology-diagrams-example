# Can you catch a wrong jack in 60 seconds?

[简体中文](try.zh-CN.md) · [See the pull request](README.md) · [26-second recording](https://github.com/NexusFox88/iso-topology-diagrams-example/releases/download/office-c17-preview.1/C17.mp4) · [Captions](https://github.com/NexusFox88/iso-topology-diagrams-example/releases/download/office-c17-preview.1/C17.en.vtt)

[Download Trace-C17.zip](https://github.com/NexusFox88/iso-topology-diagrams-example/releases/download/office-c17-preview.1/Trace-C17.zip), extract the whole folder and open **index.html**. Start the clock when you see the rack diagram. Which switch and jack feed Build 02? Check the wiring plan before opening the answer.

The work order asks for Access B, jack 08. Compare both proposals. Choose **Focus on cable endpoints** to read the labels, then replay the change. You can do this offline without installing an editor.

## Move the cable in a local project

Choose one ZIP. Compare its SHA-256 with the [checksums](https://github.com/NexusFox88/iso-topology-diagrams-example/releases/download/office-c17-preview.1/SHA256SUMS) before opening **Office C17/START.html**. Use Node.js 22+ and Git 2.28+.

[Mac · Apple silicon](https://github.com/NexusFox88/iso-topology-diagrams-example/releases/download/office-c17-preview.1/office-workflow-darwin-arm64.zip) · [Windows x64](https://github.com/NexusFox88/iso-topology-diagrams-example/releases/download/office-c17-preview.1/office-workflow-windows-amd64.zip) · [Linux x64](https://github.com/NexusFox88/iso-topology-diagrams-example/releases/download/office-c17-preview.1/office-workflow-linux-amd64.zip)

From **Office C17**, run each command separately. These commands use the included MCP server and a local Git repository with no remote. The Mac preview needs arm64 Node and is not notarized. If blocked, use the offline exercise above.

| Command | What to check |
| --- | --- |
| `node office.mjs start` | Open **Current.html**. C17 starts on A08. |
| `node office.mjs propose` | Inspect the candidate in **Office/Network/proposal/review.html**. The shared project stays on A08. |
| `node office.mjs mistake` | Expect exit code 1. B07 reaches the switch but fails the ticket. The candidate is intact. |
| `node office.mjs review` | B08 passes. Eight other routes and all device positions stay fixed. |
| `node office.mjs accept` | Reopen **Current.html**. Both drawings show B08. |
| `node office.mjs rollback` | Reopen the page. A new commit restores A08. |

To try the editors, use a second extraction and run `node office.mjs start`. [Install the current VS Code extension](https://marketplace.visualstudio.com/items?itemName=NexusFox88.iso-topology), skip the archived VSIX and open `Office/Network/office.isotopo.json`. In Obsidian Desktop, open **Office** as a vault. Enable the included plugin if you trust it. Follow **Cable schedule** to **Rack view**. The two notes read the same project. Save separate work before closing either editor.

[Recover a draft after a teammate saves](recover.md) · [Reopen the file with the stable CLI](reopen/README.md)

## Use the SDK

[Download the SDK examples](https://github.com/NexusFox88/iso-topology-diagrams-example/releases/download/office-c17-preview.1/SDK-preview.zip). The web example includes a browser renderer. For Node, point `ISOTOPO_BINARY` at the desktop kit’s `bin/isotopo` (`isotopo.exe` on Windows). In a new folder with a package.json, install the same tarball directly from this release.

```sh
npm install --ignore-scripts https://github.com/NexusFox88/iso-topology-diagrams-example/releases/download/office-c17-preview.1/nexusfox88-iso-topology-sdk-0.1.0-alpha.2.tgz
```

The SDK archive includes full Node, browser and React examples. The desktop ZIP includes VS Code 0.1.1, Obsidian Desktop 0.1.3 and CLI 0.29.1+bridge.1. These downloads come from the [GitHub preview](https://github.com/NexusFox88/iso-topology-diagrams-example/releases/tag/office-c17-preview.1).
