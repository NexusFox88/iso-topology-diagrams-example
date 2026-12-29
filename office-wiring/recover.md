# I renamed a device while someone else moved its cable

[简体中文](recover.zh-CN.md) · [Get the example](try.md) · [Check an existing file](reopen/README.md)

You're renaming **Build 02** to **Build 03** in Obsidian. Your teammate saves a new cable route in VS Code. Your draft still points to A08. Replacing their file with your draft would put the cable back on the switch that's going offline.

## Before opening an existing project

Save a copy of the project folder, including linked assets, notes and the earlier editor. Keep it outside the vault. Use a fresh [desktop preview](try.md) for this exercise. Run `node office.mjs start` once from **Office C17**. Leave the command-line proposal exercise in a separate extraction.

For the current editors, see [VS Code](https://iso-topology.beauty/integrations/vscode) and [Obsidian](https://iso-topology.beauty/integrations/obsidian). The original conflict replay below uses VS Code extension 0.1.1 and Obsidian Desktop plugin 0.1.3. Both read `Office/Network/office.isotopo.json`. If you need to see the file with Studio 0.29.1, use a **copy**. Its live editor can rewrite Windows line endings on open. The [read-only comparison](reopen/README.md) uses the CLI renderer on a temporary copy.

## Reproduce the conflict

1. Open **Office** as an Obsidian vault. Enable the bundled plugin if you trust it. In **Cable schedule**, choose **Edit shared project**. Select **Build 02**, change **Label** to **Build 03** and click **Preview change**. Leave the draft open.
2. In VS Code, open the **Office C17** folder. Right-click `Office/Network/office.isotopo.json` and choose **Open as Diagram**. Select **C17 · A08**. Set **From** to **Access B · Right port**, **To** to **Build 02 · Left port** and **Label** to **C17 · B08**. Click **Apply edit** and save.
3. Return to Obsidian. Click **Save**, then expand **Compare changes**. On the left is your rename. On the right is the cable move.

![Obsidian compares the unsaved Build 03 name with the saved move to B08.](reopen/compare.png)

## Keep both changes

Choose **Save a copy**. Note the filename. The first available name is usually `Network/office-draft.isotopo.json`. If it already exists, the plugin adds a number. The sample vault ignores these drafts in Git, so keep a separate backup. Your notes still point to `office.isotopo.json`.

Choose **Open latest**. Check that C17 now reaches B08. Reapply just the rename, preview and save. Both editors should now show **Build 03** and **C17 · B08**. This is a manual merge.

| File or step | Device | Jack |
| --- | --- | --- |
| Saved draft | Build 03 | A08 |
| Shared file after the cable move | Build 02 | B08 |
| Shared file after reapplying the rename | Build 03 | B08 |
| **Undo** then **Save** in the same Obsidian edit session | Build 02 | B08 |

If the shared file moved, keep the saved draft, locate the original and reopen it before reapplying your edit. If the copy cannot be saved, choose **Keep editing** and leave the editor open until you have preserved the draft.

## Check the old version and roll back

- **Verify rendering.** Follow the [stable CLI check](reopen/README.md) for both files. Two identical SVGs prove the old and new renderers agree on that file. Check the ticket separately. B07 also reaches the correct switch.
- **Undo the rename.** In the same Obsidian session, **Undo** then **Save** keeps the other person's cable change. Check **Rack view**.
- **Undo the scripted cable move.** Only in a separate exercise where `node office.mjs accept` just committed B08, close all editors and run `node office.mjs rollback` from **Office C17**. Open **Current.html** again. A new local commit restores A08. Earlier report folders still show their original snapshots.

For a different project or an unsupported file version, reopen the backup with the editor that created it. Keep the edited copy until you have compared the changes.

[Windows and Linux replay](https://github.com/NexusFox88/iso-topology-diagrams-example/actions/runs/52284025881) covers the two renderers, a separate draft and local rollback. The two-editor conflict above was exercised on macOS Apple silicon with VS Code 1.147.0 and Obsidian 1.13.7.
