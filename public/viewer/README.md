# Embedded supersplat-viewer build (reserved for Phase 6+)

In the MVP the walkthrough viewer is loaded via an iframe pointing at
PlayCanvas's hosted supersplat-viewer (see `src/components/SplatViewer.tsx`).

Post-MVP, when we want to (a) customize the viewer chrome, (b) work offline,
or (c) stop depending on a third-party URL, we drop the static build of
[supersplat-viewer](https://github.com/playcanvas/supersplat-viewer) into this
folder and update `SplatViewer.tsx` to point its iframe at `/viewer/index.html`.
