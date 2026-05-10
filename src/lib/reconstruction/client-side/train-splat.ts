// PHASE 6 — WebGPU Gaussian Splat training.
//
// This is the hardest, riskiest part of the MVP. The brief flags it: if
// in-browser WebGPU training doesn't produce production-quality output by
// the time we get here, we fall back to a hosted API (Polycam / KIRI / Luma)
// behind the same ReconstructionEngine interface and migrate to our own GPU
// backend later.
//
// First-pass plan:
//   - 5,000-10,000 training iterations (real reconstructions run 30k; we
//     truncate for browser feasibility).
//   - Standard Gaussian Splat training loss: L1 + SSIM against rendered views.
//   - WebGPU compute shaders for the splat rasterizer and gradient kernels.
//   - Adam-style optimizer state in GPU buffers.
//   - Densify+prune every N iterations.
//
// Output: a binary .ply blob containing the trained Gaussians (position,
// rotation, scale, opacity, spherical-harmonic colors).

export {};
