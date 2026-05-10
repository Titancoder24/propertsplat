// ReconstructionEngine is the single seam between the UI and the work of
// turning a video into a Gaussian Splat. The UI never knows whether the work
// is happening client-side in a Web Worker (MVP) or on a remote GPU
// (production). Both implementations satisfy this interface.
//
// Lifecycle:
//   submit(file) -> { scanId }
//   getStatus(scanId) -> ScanStatus, polled by the processing page
//   cancel(scanId)    -> aborts the run

export type ScanStage =
  | "queued"
  | "extracting-frames"
  | "estimating-poses"
  | "training-splat"
  | "optimizing"
  | "ready"
  | "failed"
  | "canceled";

export const STAGE_LABELS: Record<ScanStage, string> = {
  queued: "Queued",
  "extracting-frames": "Extracting frames",
  "estimating-poses": "Estimating camera positions",
  "training-splat": "Training 3D model",
  optimizing: "Optimizing",
  ready: "Ready",
  failed: "Failed",
  canceled: "Canceled",
};

// Ordered list of stages the user actually waits through. Used to compute the
// outer progress bar and current-stage label.
export const PROGRESS_STAGES: ScanStage[] = [
  "extracting-frames",
  "estimating-poses",
  "training-splat",
  "optimizing",
];

export type ScanStatus = {
  scanId: string;
  stage: ScanStage;
  // 0..1, monotonic across the whole run.
  overallProgress: number;
  // 0..1 within the current stage. Useful for "iteration 8000 of 30000" UIs.
  stageProgress: number;
  // Free-form text the engine can use to surface throughput, frame counts,
  // iteration counts, etc.
  detail?: string;
  // Estimated seconds remaining; undefined until we have enough samples.
  etaSeconds?: number;
  // Populated when stage === "ready".
  splatUrl?: string;
  // Populated when stage === "failed".
  error?: string;
};

export interface ReconstructionEngine {
  submit(scanId: string, file: File | Blob): Promise<{ scanId: string }>;
  getStatus(scanId: string): Promise<ScanStatus>;
  cancel(scanId: string): Promise<void>;
}
