# Can the stable CLI still open my edited diagram?

[简体中文](README.zh-CN.md) · [Recover a draft](../recover.md)

This check is for a trusted [Office C17 preview](../try.md) after `node office.mjs start`. It renders a temporary copy of the project in plan and isometric views with both the stable CLI and the preview. It checks the original bytes again before reporting success.

Use Node.js 22 or later on macOS Apple silicon, Windows x64 or Linux x64. Download or clone this repository. In `office-wiring/reopen` run the following commands. Replace the last argument with your extracted **Office C17** folder.

```sh
npm ci --ignore-scripts --no-audit --no-fund
node check.mjs "/path/to/Office C17"
```

The first run downloads the pinned 0.29.1 CLI from GitHub. The preview binary must match the one shipped in `office-c17-preview.1`. Both renderers run locally. Leave `ISOTOPO_BINARY` pointing to the preview if you also use the Node SDK. The stable CLI cannot replace the preview bridge.

To check an Obsidian recovery copy, pass the exact filename shown after **Save a copy**.

```sh
node check.mjs "/path/to/Office C17" office-draft.isotopo.json
```

| Output | Meaning |
| --- | --- |
| Original A08 | Exact starting file. |
| Approved B08 | Exact approved file. |
| Custom snapshot | File contents differ from both known versions. Check the actual edit and cable label. |
| Stable and preview SVGs match | Both views match byte for byte. This does not check the ticket. |

If the comparison fails, keep both files. Open a backup with its original editor. For an edited project with additional local assets, keep the entire folder and use the original renderer with those assets.

The [download workflow](../../.github/workflows/office-downloads.yml) exercises the change and rollback in a fresh extraction. Its test creates commits in the sample vault. Only `check.mjs` is intended for your existing exercise.
