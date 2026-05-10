// PHASE 6 — frame extraction via @ffmpeg/ffmpeg (ffmpeg.wasm).
//
// Plan:
//   1. Load ffmpeg-core in the worker (it's ~30 MB and needs SharedArrayBuffer,
//      which is why next.config.js sets COOP/COEP headers).
//   2. Write the user's video into the in-memory FS as `input.{ext}`.
//   3. Run an extract command roughly like:
//        ffmpeg -i input.mp4 -vf "mpdecimate,fps=3" -q:v 2 frame_%05d.jpg
//      `mpdecimate` drops near-duplicate frames so we don't waste training
//      cycles on motion-blurred or static frames. fps=3 caps us at 3 frames
//      per second of real time, giving 600-1500 frames for a 10-min walk.
//   4. Stream the resulting jpegs back out as a list of Uint8Arrays + filenames.
//   5. Report progress per-frame back through the onProgress callback.
//
// Output shape (target):
//   type ExtractedFrame = { index: number; jpeg: Uint8Array };
//   async function extractFrames(file: File, onProgress: ProgressFn): Promise<ExtractedFrame[]>

export {};
