"use client";

import * as React from "react";

// SplatViewer — renders the actual 3D walkthrough surface.
//
// For the MVP we embed PlayCanvas's hosted supersplat-viewer via an iframe
// with `?content=<splatUrl>`. The hosted viewer already supports WASD + mouse
// + touch out of the box, which is the fastest path to a working product.
//
// Direct-integration path (future, post-MVP):
//   1. `npm install @playcanvas/supersplat-viewer` (already in package.json).
//   2. Replace the iframe with a <canvas/> and the supersplat-viewer runtime.
//   3. Wire `lib/viewer/controls-{desktop,mobile}.ts` to a CameraRig that
//      pushes its snapshot into the viewer's camera each frame.
// The component's public API (`splatUrl`) does not change.

const VIEWER_BASE_URL =
  "https://playcanvas.github.io/supersplat-viewer/index.html";

type Props = {
  splatUrl: string;
  className?: string;
};

export function SplatViewer({ splatUrl, className }: Props) {
  const src = React.useMemo(() => {
    const url = new URL(VIEWER_BASE_URL);
    url.searchParams.set("content", splatUrl);
    return url.toString();
  }, [splatUrl]);

  return (
    <iframe
      src={src}
      title="3D walkthrough"
      className={className ?? "h-full w-full border-0"}
      // The viewer needs pointer lock + fullscreen + (eventually) WebGPU.
      allow="fullscreen; gamepad; xr-spatial-tracking"
      // Lets cross-origin scripts in the iframe work while still keeping us
      // sandboxed from each other.
      sandbox="allow-scripts allow-same-origin allow-pointer-lock"
    />
  );
}
