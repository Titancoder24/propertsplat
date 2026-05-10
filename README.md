# PropertySplat

Turn any phone video into an interactive 3D Gaussian Splat walkthrough you can share.

## What's here

This is the MVP scaffold. It implements the upload → process → walkthrough → share flow
end-to-end with a **stubbed** reconstruction engine that fake-progresses through stages
over ~30 seconds and serves a known-good sample splat. Real client-side reconstruction
(FFmpeg → SfM → Gaussian Splat training → splat-transform) is wired in at Phase 6.

## Running locally

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

## Architecture

All reconstruction logic sits behind the `ReconstructionEngine` interface
(`src/lib/reconstruction/types.ts`). The MVP ships `ClientSideReconstructionEngine`;
swapping to a server-side GPU worker later is a one-line implementation change.

See `src/lib/reconstruction/` for the engine code and `src/app/` for the routes:

- `/` — upload landing page
- `/process/[scanId]` — processing status with progress + ETA + cancel
- `/view/[scanId]` — walkthrough viewer (WASD + mouse on desktop, touch on mobile)
