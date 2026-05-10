"use client";

import * as React from "react";
import { cn } from "@/lib/utils/cn";

// Floating instruction overlay shown for 5 seconds when the viewer first loads.
// Different copy on touch devices vs desktop.

const isTouchDevice = () =>
  typeof window !== "undefined" &&
  (("ontouchstart" in window) ||
    (navigator.maxTouchPoints ?? 0) > 0);

export function WalkthroughControls() {
  const [visible, setVisible] = React.useState(true);
  const [touch, setTouch] = React.useState(false);

  React.useEffect(() => {
    setTouch(isTouchDevice());
    const t = setTimeout(() => setVisible(false), 5000);
    return () => clearTimeout(t);
  }, []);

  return (
    <div
      className={cn(
        "pointer-events-none absolute bottom-6 left-1/2 -translate-x-1/2 rounded-full bg-black/60 px-4 py-2 text-sm text-white shadow-lg backdrop-blur transition-opacity duration-700",
        visible ? "opacity-100" : "opacity-0",
      )}
      aria-hidden={!visible}
    >
      {touch ? "Tap to move · Drag to look" : "WASD to move · Drag to look · Shift to run"}
    </div>
  );
}
