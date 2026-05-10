// PHASE 6 — camera pose estimation.
//
// For the MVP we take the pragmatic path described in the brief: use IMU data
// embedded in the phone video if present, or fall back to a "user walked a
// roughly circular path at constant speed" heuristic prior. This produces
// lower-quality reconstructions than full SfM but avoids porting COLMAP to
// the browser, which is a multi-week effort on its own.
//
// Steps:
//   1. Inspect the original file's metadata for Apple/Android IMU sidecar
//      tracks (CoreMotion / RecordingAxes). If present, integrate to recover
//      a per-frame world pose.
//   2. If not present, run a lightweight feature matcher (ORB via OpenCV.js
//      or a WebGPU SIFT clone) on consecutive frame pairs to recover relative
//      rotations, then solve a small bundle-adjustment problem.
//   3. Output: per-frame { position: vec3, rotation: quat, intrinsics: mat3 }.
//
// When we migrate to server-side, this entire file is replaced by a call into
// COLMAP/GLOMAP on the GPU worker.

export {};
