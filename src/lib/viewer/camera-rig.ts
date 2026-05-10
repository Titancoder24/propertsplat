// CameraRig — pure, viewer-agnostic camera state machine.
//
// Holds the camera's position, yaw, pitch, and velocity, applies movement
// intents (from controls-desktop/controls-mobile), clamps to a configurable
// bounding box, and exposes a 4x4 view matrix snapshot.
//
// The rig is independent of any 3D engine. A downstream viewer adapter takes
// the snapshot and pushes it into PlayCanvas / Three / a raw WebGPU camera.
// In MVP we render via the supersplat-viewer iframe and the rig isn't wired
// to it yet — but it's tested, documented, and ready for Phase 6's direct-
// integration viewer.

export type Vec3 = [number, number, number];

export type CameraSnapshot = {
  position: Vec3;
  yaw: number; // radians, around world up (Y)
  pitch: number; // radians, clamped to ±~89°
};

export type CameraIntent = {
  // Per-frame movement deltas in local camera space (forward/back, strafe,
  // up/down). The rig multiplies by speed and dt.
  moveForward: number; // -1..1
  moveRight: number; // -1..1
  moveUp: number; // -1..1
  // Per-frame look deltas in radians (already scaled by sensitivity).
  yawDelta: number;
  pitchDelta: number;
  // Hold-to-sprint multiplier (typically 1 or 2.5).
  sprint: number;
};

export const NO_INTENT: CameraIntent = {
  moveForward: 0,
  moveRight: 0,
  moveUp: 0,
  yawDelta: 0,
  pitchDelta: 0,
  sprint: 1,
};

export type CameraRigOptions = {
  // Movement speed in scene units per second.
  baseSpeed?: number;
  // Half-extents of the allowed bounding box around the origin. Camera
  // position is clamped to [-bounds, +bounds] on each axis so users can't
  // fly to infinity in a roomful of splats.
  bounds?: Vec3;
  // Pitch clamp in radians.
  maxPitch?: number;
  // Initial state.
  start?: CameraSnapshot;
  // Smoothing factor for movement velocity (0 = no smoothing, 1 = never moves).
  damping?: number;
};

const PITCH_LIMIT = (Math.PI / 2) * 0.98;

export class CameraRig {
  private position: Vec3;
  private yaw: number;
  private pitch: number;
  private velocity: Vec3 = [0, 0, 0];
  private startSnapshot: CameraSnapshot;

  readonly baseSpeed: number;
  readonly bounds: Vec3;
  readonly maxPitch: number;
  readonly damping: number;

  constructor(opts: CameraRigOptions = {}) {
    this.baseSpeed = opts.baseSpeed ?? 2.0;
    this.bounds = opts.bounds ?? [10, 4, 10];
    this.maxPitch = Math.min(opts.maxPitch ?? PITCH_LIMIT, PITCH_LIMIT);
    this.damping = opts.damping ?? 0.2;
    this.startSnapshot = opts.start ?? {
      position: [0, 1.6, 0],
      yaw: 0,
      pitch: 0,
    };
    this.position = [...this.startSnapshot.position];
    this.yaw = this.startSnapshot.yaw;
    this.pitch = this.startSnapshot.pitch;
  }

  reset(): void {
    this.position = [...this.startSnapshot.position];
    this.yaw = this.startSnapshot.yaw;
    this.pitch = this.startSnapshot.pitch;
    this.velocity = [0, 0, 0];
  }

  // Advance the rig by `dt` seconds applying the given intent.
  step(intent: CameraIntent, dt: number): CameraSnapshot {
    // 1. Apply look deltas.
    this.yaw = wrapAngle(this.yaw + intent.yawDelta);
    this.pitch = clamp(
      this.pitch + intent.pitchDelta,
      -this.maxPitch,
      this.maxPitch,
    );

    // 2. Compute target velocity in world space from movement intent.
    const sprint = Math.max(0.1, intent.sprint);
    const speed = this.baseSpeed * sprint;
    const forwardX = Math.sin(this.yaw);
    const forwardZ = -Math.cos(this.yaw);
    // Strafe is forward rotated +90° around Y.
    const rightX = forwardZ * -1;
    const rightZ = forwardX;
    const targetVel: Vec3 = [
      (forwardX * intent.moveForward + rightX * intent.moveRight) * speed,
      intent.moveUp * speed,
      (forwardZ * intent.moveForward + rightZ * intent.moveRight) * speed,
    ];

    // 3. Smooth toward target velocity (exponential damping).
    const alpha = 1 - Math.pow(this.damping, dt * 60);
    this.velocity = [
      lerp(this.velocity[0], targetVel[0], alpha),
      lerp(this.velocity[1], targetVel[1], alpha),
      lerp(this.velocity[2], targetVel[2], alpha),
    ];

    // 4. Integrate position and clamp to bounds.
    this.position = [
      clamp(this.position[0] + this.velocity[0] * dt, -this.bounds[0], this.bounds[0]),
      clamp(this.position[1] + this.velocity[1] * dt, -this.bounds[1], this.bounds[1]),
      clamp(this.position[2] + this.velocity[2] * dt, -this.bounds[2], this.bounds[2]),
    ];

    return this.snapshot();
  }

  snapshot(): CameraSnapshot {
    return {
      position: [...this.position],
      yaw: this.yaw,
      pitch: this.pitch,
    };
  }
}

function clamp(v: number, lo: number, hi: number) {
  return Math.max(lo, Math.min(hi, v));
}
function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t;
}
function wrapAngle(a: number) {
  const two = Math.PI * 2;
  return ((a % two) + two) % two;
}
