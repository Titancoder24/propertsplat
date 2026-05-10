// PHASE 6 — compress a trained .ply down to a streamable .sog.
//
// Uses @playcanvas/splat-transform's in-browser API. The transform applies:
//   - --filter-floaters: prunes Gaussians with high opacity that sit far from
//                       any reconstructed structure (cleans up "fog").
//   - --filter-cluster:  prunes isolated tiny clusters that are usually noise.
//   - Quantization + zstd to shrink file size 5-10x.
//
// Fast step (~30s for a typical scene) and runs cleanly on CPU/WASM, no GPU.

export {};
