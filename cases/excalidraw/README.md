# One write, two independent messages

[Watch the replay](replay.mp4) · [Edit the original board](order.excalidraw) · [Download animated SVG](replay.svg) · [View static SVG](drawing.svg)

Checkout writes an order. When `submit` arrives, `journal` and `notify` start together. The [timing file](replay.json) names those arrows explicitly. The [mapping report](report.json) records the two endpoint bindings and the largest anchor error for each arrow.

Open the downloaded SVG directly in a browser. Reduced motion hides the animation. GitHub's image preview may show the still frame. To change a label or reroute an arrow, import `order.excalidraw` into Excalidraw. The replay SVG omits scene metadata and links.

With Node 24 and Chrome, run `bash diagram-reviews/verify.sh excalidraw` from the repository root. It checks the public archive, installs the pinned editor library (0.18.1), runs the tests and renders this board. Use the printed directory and open `excalidraw/integrations/excalidraw/preview.html`. A rebuilt arrow can have a different ID. Update the timing file after rechecking the mapping report. Unverified arrows stay still.
