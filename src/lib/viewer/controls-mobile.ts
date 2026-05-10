// Mobile input adapter for the walkthrough viewer.
//
// Translates touch gestures into CameraIntent each frame. Designed to coexist
// with the desktop adapter on hybrid devices — both use Pointer Events.
//
// Gestures implemented per the brief:
//   single-finger drag       yaw + pitch (look around)
//   two-finger drag          lateral pan (strafe)
//   pinch                    dolly forward / back
//   double-tap               smooth glide forward toward the tap point
//                            (we expose an onMoveTo callback so the host can
//                            wire it to a CameraRig "move toward" routine)
//   long-press               (reserved)

import { NO_INTENT, type CameraIntent } from "./camera-rig";

export type MobileControlsOptions = {
  target: HTMLElement;
  lookSensitivity?: number; // radians/pixel
  panSensitivity?: number; // intent units / pixel
  pinchSensitivity?: number; // intent units / pixel of pinch delta
  onDoubleTap?: (x: number, y: number) => void;
};

export type MobileControls = {
  currentIntent(): CameraIntent;
  dispose(): void;
};

type ActivePointer = { id: number; x: number; y: number };

export function attachMobileControls(
  opts: MobileControlsOptions,
): MobileControls {
  const target = opts.target;
  const lookSens = opts.lookSensitivity ?? 0.005;
  const panSens = opts.panSensitivity ?? 0.01;
  const pinchSens = opts.pinchSensitivity ?? 0.01;

  const pointers = new Map<number, ActivePointer>();
  let yawDelta = 0;
  let pitchDelta = 0;
  let strafeImpulse = 0;
  let dollyImpulse = 0;
  let lastPinchDistance: number | null = null;
  let lastTapTime = 0;
  let lastTapX = 0;
  let lastTapY = 0;

  const onPointerDown = (e: PointerEvent) => {
    if (e.pointerType !== "touch") return;
    pointers.set(e.pointerId, { id: e.pointerId, x: e.clientX, y: e.clientY });
    target.setPointerCapture(e.pointerId);
    // Double-tap detection: 300ms, < 30px movement.
    const now = performance.now();
    if (
      now - lastTapTime < 300 &&
      Math.hypot(e.clientX - lastTapX, e.clientY - lastTapY) < 30
    ) {
      opts.onDoubleTap?.(e.clientX, e.clientY);
      lastTapTime = 0;
    } else {
      lastTapTime = now;
      lastTapX = e.clientX;
      lastTapY = e.clientY;
    }
  };

  const onPointerMove = (e: PointerEvent) => {
    if (e.pointerType !== "touch") return;
    const prev = pointers.get(e.pointerId);
    if (!prev) return;
    const dx = e.clientX - prev.x;
    const dy = e.clientY - prev.y;
    prev.x = e.clientX;
    prev.y = e.clientY;

    if (pointers.size === 1) {
      // Single-finger drag = look.
      yawDelta += dx * lookSens;
      pitchDelta += -dy * lookSens;
    } else if (pointers.size >= 2) {
      // Two-finger gestures: pinch (dolly) + average translation (pan).
      const pts = Array.from(pointers.values());
      const distance = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      if (lastPinchDistance != null) {
        const pinchDelta = distance - lastPinchDistance;
        dollyImpulse += pinchDelta * pinchSens;
      }
      lastPinchDistance = distance;
      // Average translation contributes to lateral strafe.
      strafeImpulse += (dx / 2) * panSens;
    }
  };

  const endPointer = (e: PointerEvent) => {
    if (!pointers.has(e.pointerId)) return;
    pointers.delete(e.pointerId);
    try {
      target.releasePointerCapture(e.pointerId);
    } catch {
      /* ok */
    }
    if (pointers.size < 2) lastPinchDistance = null;
  };

  target.addEventListener("pointerdown", onPointerDown);
  target.addEventListener("pointermove", onPointerMove);
  target.addEventListener("pointerup", endPointer);
  target.addEventListener("pointercancel", endPointer);

  return {
    currentIntent(): CameraIntent {
      // Translate the accumulated impulses into a one-frame intent and then
      // decay them so the camera glides to a stop instead of teleporting.
      const intent: CameraIntent = {
        ...NO_INTENT,
        moveForward: dollyImpulse,
        moveRight: strafeImpulse,
        yawDelta,
        pitchDelta,
        sprint: 1,
      };
      yawDelta = 0;
      pitchDelta = 0;
      strafeImpulse *= 0.5;
      dollyImpulse *= 0.5;
      // Floor tiny residuals to keep the camera fully still when idle.
      if (Math.abs(strafeImpulse) < 1e-3) strafeImpulse = 0;
      if (Math.abs(dollyImpulse) < 1e-3) dollyImpulse = 0;
      return intent;
    },
    dispose() {
      target.removeEventListener("pointerdown", onPointerDown);
      target.removeEventListener("pointermove", onPointerMove);
      target.removeEventListener("pointerup", endPointer);
      target.removeEventListener("pointercancel", endPointer);
      pointers.clear();
    },
  };
}
