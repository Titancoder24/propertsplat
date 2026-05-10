/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  webpack: (config) => {
    config.resolve.fallback = { ...config.resolve.fallback, fs: false };
    return config;
  },
  // PHASE 6 NOTE: ffmpeg.wasm and WebGPU compute (SharedArrayBuffer) require
  // cross-origin isolation via:
  //   Cross-Origin-Opener-Policy: same-origin
  //   Cross-Origin-Embedder-Policy: require-corp (or credentialless)
  // We intentionally do NOT set these in the MVP because the walkthrough
  // viewer embeds an external supersplat-viewer iframe that doesn't ship a
  // matching COEP header, and require-corp would block it. When Phase 6
  // lands, scope these headers to just the /process route (the only one that
  // needs SharedArrayBuffer) instead of applying them globally.
};

module.exports = nextConfig;
