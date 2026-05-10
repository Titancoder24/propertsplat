// ClientSideReconstructionEngine — MVP stub.
//
// This is intentionally fake. It fake-progresses through the four real stages
// over ~30 seconds so we can validate the UX end-to-end before paying the
// engineering cost of WebGPU Gaussian Splat training (Phase 6 of the brief).
//
// When Phase 6 lands, the body of `run()` is replaced with a Comlink-wrapped
// Web Worker that runs the real pipeline:
//   1. ffmpeg-extract.ts  — extract frames from the video
//   2. pose-estimate.ts   — recover camera poses (IMU prior + feature match)
//   3. train-splat.ts     — train Gaussian Splat via WebGPU
//   4. compress-sog.ts    — compress to streamable .sog
// The interface (`submit`, `getStatus`, `cancel`) does not change.

import {
  PROGRESS_STAGES,
  type ReconstructionEngine,
  type ScanStage,
  type ScanStatus,
} from "../types";

// Stable, public-domain sample splat shipped with the supersplat-viewer demo.
// Used purely so the stub can hand the viewer something real to render.
const SAMPLE_SPLAT_URL =
  "https://playcanvas.github.io/supersplat-viewer/assets/biker.compressed.ply";

// Per-stage simulated durations (ms). Tuned so the whole run takes ~30 s,
// which is long enough to exercise the status UI but short enough that we
// don't sit watching during dev.
const STAGE_DURATIONS_MS: Record<
  Exclude<ScanStage, "queued" | "ready" | "failed" | "canceled">,
  number
> = {
  "extracting-frames": 4_000,
  "estimating-poses": 6_000,
  "training-splat": 16_000,
  optimizing: 4_000,
};

type RunState = {
  scanId: string;
  startedAt: number;
  canceled: boolean;
  status: ScanStatus;
};

export class ClientSideReconstructionEngine implements ReconstructionEngine {
  private runs = new Map<string, RunState>();

  async submit(scanId: string, _file: File | Blob): Promise<{ scanId: string }> {
    if (this.runs.has(scanId)) return { scanId };
    const state: RunState = {
      scanId,
      startedAt: performance.now(),
      canceled: false,
      status: {
        scanId,
        stage: "queued",
        overallProgress: 0,
        stageProgress: 0,
      },
    };
    this.runs.set(scanId, state);
    // Kick off the simulated run; do not await — submit returns immediately
    // and the UI polls getStatus().
    void this.run(state);
    return { scanId };
  }

  async getStatus(scanId: string): Promise<ScanStatus> {
    const state = this.runs.get(scanId);
    if (!state) {
      return {
        scanId,
        stage: "failed",
        overallProgress: 0,
        stageProgress: 0,
        error: "Unknown scan ID",
      };
    }
    return state.status;
  }

  async cancel(scanId: string): Promise<void> {
    const state = this.runs.get(scanId);
    if (!state) return;
    state.canceled = true;
    state.status = {
      ...state.status,
      stage: "canceled",
    };
  }

  private async run(state: RunState) {
    const totalMs = PROGRESS_STAGES.reduce(
      (sum, s) =>
        sum +
        (STAGE_DURATIONS_MS[s as keyof typeof STAGE_DURATIONS_MS] ?? 0),
      0,
    );
    let elapsedAtStageStart = 0;

    for (const stage of PROGRESS_STAGES) {
      if (state.canceled) return;
      const stageDuration =
        STAGE_DURATIONS_MS[stage as keyof typeof STAGE_DURATIONS_MS];
      const stageStart = performance.now();

      // Tick the stage progress at ~10 Hz. Short enough to feel responsive,
      // long enough that we're not spamming React renders.
      while (true) {
        if (state.canceled) return;
        const stageElapsed = performance.now() - stageStart;
        const stageProgress = Math.min(1, stageElapsed / stageDuration);
        const overallProgress = Math.min(
          1,
          (elapsedAtStageStart + stageElapsed) / totalMs,
        );
        const remainingMs = Math.max(
          0,
          totalMs - (elapsedAtStageStart + stageElapsed),
        );

        state.status = {
          scanId: state.scanId,
          stage,
          overallProgress,
          stageProgress,
          detail: stageDetail(stage, stageProgress),
          etaSeconds: Math.round(remainingMs / 1000),
        };

        if (stageProgress >= 1) break;
        await sleep(100);
      }

      elapsedAtStageStart += stageDuration;
    }

    if (state.canceled) return;

    state.status = {
      scanId: state.scanId,
      stage: "ready",
      overallProgress: 1,
      stageProgress: 1,
      detail: "Done",
      etaSeconds: 0,
      splatUrl: SAMPLE_SPLAT_URL,
    };
  }
}

function stageDetail(stage: ScanStage, progress: number): string {
  switch (stage) {
    case "extracting-frames": {
      // Pretend we're extracting ~600 frames; show the running count.
      const total = 600;
      const done = Math.round(progress * total);
      return `Frame ${done} of ${total}`;
    }
    case "estimating-poses": {
      const total = 600;
      const done = Math.round(progress * total);
      return `Matched ${done} of ${total} frames`;
    }
    case "training-splat": {
      const total = 30_000;
      const iter = Math.round(progress * total);
      return `Iteration ${iter.toLocaleString()} of ${total.toLocaleString()}`;
    }
    case "optimizing":
      return progress < 0.5 ? "Filtering floaters" : "Compressing splat";
    default:
      return "";
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}
