// ServerSideReconstructionEngine — production target, not active in MVP.
//
// When we flip from client-side to server-side, the only change in the rest
// of the app is the line that instantiates the engine. This file becomes the
// active implementation.
//
// Wire shape:
//   POST   /api/scans                 multipart { video }      -> { scanId }
//   GET    /api/scans/:id                                       -> ScanStatus
//   DELETE /api/scans/:id                                       -> void
//
// Server pipeline (Python FastAPI on a GPU instance):
//   FFmpeg  -> COLMAP  -> gsplat  -> splat-transform  -> Cloudflare R2
// Job runner: BullMQ or Celery. Polling cadence: 3s -> 5s -> 8s -> 15s.
//
// Stubbed below so the file exists at the path the brief specifies. Fill in
// when the GPU backend exists.

import type { ReconstructionEngine, ScanStatus } from "../types";

export class ServerSideReconstructionEngine implements ReconstructionEngine {
  constructor(private opts: { apiUrl: string }) {}

  async submit(_scanId: string, _file: File | Blob): Promise<{ scanId: string }> {
    throw new Error(
      "ServerSideReconstructionEngine is not implemented in the MVP.",
    );
  }

  async getStatus(_scanId: string): Promise<ScanStatus> {
    throw new Error(
      "ServerSideReconstructionEngine is not implemented in the MVP.",
    );
  }

  async cancel(_scanId: string): Promise<void> {
    throw new Error(
      "ServerSideReconstructionEngine is not implemented in the MVP.",
    );
  }
}
