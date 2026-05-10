// Desktop input adapter for the walkthrough viewer.
//
// Translates keyboard and pointer events into a CameraIntent each frame, which
// the downstream CameraRig consumes. Self-contained: attach to an element,
// poll `currentIntent()` from your animation loop, and call `dispose()` on
// unmount.
//
// Controls implemented per the brief:
//   W/S/A/D + arrow keys     forward / back / strafe
//   Mouse drag (LMB held)    yaw + pitch
//   Shift                    sprint x2.5
//   Space                    up
//   C                        down
//   R                        reset (emitted as an event for the host)
//   Escape                   release pointer lock
//   F                        toggle fullscreen on the target element
//
// We use Pointer Events so it coexists with mice + trackpads + iPad+mouse.

import { NO_INTENT, type CameraIntent } from "./camera-rig";

export type DesktopControlsOptions = {
  target: HTMLElement;
  // Sensitivity in radians per pixel of mouse movement.
  lookSensitivity?: number;
  onReset?: () => void;
  onToggleFullscreen?: () => void;
};

export type DesktopControls = {
  currentIntent(): CameraIntent;
  dispose(): void;
};

export function attachDesktopControls(
  opts: DesktopControlsOptions,
): DesktopControls {
  const target = opts.target;
  const sensitivity = opts.lookSensitivity ?? 0.0025;
  const keys = new Set<string>();

  // Mouse-look deltas accumulate while the pointer is dragging; we drain them
  // on each currentIntent() call so a slow frame doesn't lose input.
  let yawDelta = 0;
  let pitchDelta = 0;
  let dragging = false;
  let pointerId: number | null = null;

  const onKeyDown = (e: KeyboardEvent) => {
    // Only consume keys we recognise so the page's own shortcuts still work.
    const code = e.code;
    if (RELEVANT_KEYS.has(code)) {
      keys.add(code);
      // Prevent the browser scrolling on Space/Arrows when the viewer has focus.
      if (target.contains(document.activeElement) || dragging) {
        e.preventDefault();
      }
    }
    if (code === "KeyR") opts.onReset?.();
    if (code === "KeyF") opts.onToggleFullscreen?.();
    if (code === "Escape" && document.pointerLockElement) {
      document.exitPointerLock();
    }
  };
  const onKeyUp = (e: KeyboardEvent) => {
    keys.delete(e.code);
  };
  const onPointerDown = (e: PointerEvent) => {
    if (e.button !== 0) return; // left only
    dragging = true;
    pointerId = e.pointerId;
    target.setPointerCapture(e.pointerId);
  };
  const onPointerMove = (e: PointerEvent) => {
    if (!dragging) return;
    yawDelta += e.movementX * sensitivity;
    // Inverted Y so dragging up looks up.
    pitchDelta += -e.movementY * sensitivity;
  };
  const endDrag = (e: PointerEvent) => {
    if (pointerId !== null && e.pointerId === pointerId) {
      dragging = false;
      pointerId = null;
      try {
        target.releasePointerCapture(e.pointerId);
      } catch {
        /* fine — pointer may already be released */
      }
    }
  };
  // Disable browser context menu so right-click is free to be repurposed later.
  const onContextMenu = (e: MouseEvent) => e.preventDefault();

  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", onKeyUp);
  target.addEventListener("pointerdown", onPointerDown);
  target.addEventListener("pointermove", onPointerMove);
  target.addEventListener("pointerup", endDrag);
  target.addEventListener("pointercancel", endDrag);
  target.addEventListener("contextmenu", onContextMenu);

  return {
    currentIntent(): CameraIntent {
      const forward =
        (keys.has("KeyW") || keys.has("ArrowUp") ? 1 : 0) -
        (keys.has("KeyS") || keys.has("ArrowDown") ? 1 : 0);
      const right =
        (keys.has("KeyD") || keys.has("ArrowRight") ? 1 : 0) -
        (keys.has("KeyA") || keys.has("ArrowLeft") ? 1 : 0);
      const up =
        (keys.has("Space") ? 1 : 0) - (keys.has("KeyC") ? 1 : 0);
      const sprint =
        keys.has("ShiftLeft") || keys.has("ShiftRight") ? 2.5 : 1;
      const intent: CameraIntent = {
        ...NO_INTENT,
        moveForward: forward,
        moveRight: right,
        moveUp: up,
        yawDelta,
        pitchDelta,
        sprint,
      };
      yawDelta = 0;
      pitchDelta = 0;
      return intent;
    },
    dispose() {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      target.removeEventListener("pointerdown", onPointerDown);
      target.removeEventListener("pointermove", onPointerMove);
      target.removeEventListener("pointerup", endDrag);
      target.removeEventListener("pointercancel", endDrag);
      target.removeEventListener("contextmenu", onContextMenu);
      keys.clear();
    },
  };
}

const RELEVANT_KEYS = new Set([
  "KeyW",
  "KeyA",
  "KeyS",
  "KeyD",
  "KeyC",
  "KeyR",
  "KeyF",
  "Space",
  "ShiftLeft",
  "ShiftRight",
  "ArrowUp",
  "ArrowDown",
  "ArrowLeft",
  "ArrowRight",
]);
