// Web Worker entry point for the client-side reconstruction pipeline.
//
// PHASE 6 — not wired up in the MVP. The current MVP runs the stub directly
// on the main thread (it only does setTimeout work). When we plug in real
// FFmpeg + WebGPU training this file becomes the actual worker:
//
//   import * as Comlink from "comlink";
//   import { extractFrames } from "./ffmpeg-extract";
//   import { estimatePoses } from "./pose-estimate";
//   import { trainSplat } from "./train-splat";
//   import { compressSog } from "./compress-sog";
//
//   const api = {
//     async run(scanId: string, file: File, onProgress: (s: ScanStatus) => void) {
//       const frames = await extractFrames(file, onProgress);
//       const poses  = await estimatePoses(frames, onProgress);
//       const splat  = await trainSplat(frames, poses, onProgress);
//       const sog    = await compressSog(splat, onProgress);
//       return sog;
//     },
//     cancel() { /* set a flag the stages check */ },
//   };
//   Comlink.expose(api);
//
// The ClientSideReconstructionEngine in ./index.ts will then `new Worker(...)`
// this file and wrap it with Comlink.

export {};
