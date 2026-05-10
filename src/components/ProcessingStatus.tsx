"use client";

import * as React from "react";
import { Check, Loader2 } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils/cn";
import {
  PROGRESS_STAGES,
  STAGE_LABELS,
  type ScanStage,
  type ScanStatus,
} from "@/lib/reconstruction/types";

type Props = { status: ScanStatus };

function formatEta(seconds?: number): string {
  if (seconds === undefined) return "Calculating…";
  if (seconds <= 0) return "Almost there…";
  if (seconds < 60) return `~${seconds}s remaining`;
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `~${minutes} min remaining`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `~${h}h ${m}m remaining`;
}

export function ProcessingStatus({ status }: Props) {
  const overallPct = Math.round(status.overallProgress * 100);

  return (
    <div className="w-full max-w-xl">
      <Progress value={overallPct} />
      <div className="mt-3 flex items-center justify-between text-sm">
        <div className="font-medium">
          {STAGE_LABELS[status.stage] ?? status.stage}
        </div>
        <div className="text-muted-foreground">
          {overallPct}% · {formatEta(status.etaSeconds)}
        </div>
      </div>
      {status.detail && (
        <div className="mt-1 text-xs text-muted-foreground">
          {status.detail}
        </div>
      )}

      <ul className="mt-8 space-y-3">
        {PROGRESS_STAGES.map((stage) => (
          <StageRow
            key={stage}
            stage={stage}
            current={status.stage}
            stageProgress={
              status.stage === stage ? status.stageProgress : undefined
            }
          />
        ))}
      </ul>
    </div>
  );
}

function StageRow({
  stage,
  current,
  stageProgress,
}: {
  stage: ScanStage;
  current: ScanStage;
  stageProgress?: number;
}) {
  const state = stageState(stage, current);
  return (
    <li className="flex items-center gap-3">
      <div
        className={cn(
          "flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-xs font-medium",
          state === "done" && "border-primary bg-primary text-primary-foreground",
          state === "current" && "border-primary text-primary",
          state === "pending" && "border-border text-muted-foreground",
        )}
        aria-hidden
      >
        {state === "done" ? (
          <Check className="h-4 w-4" />
        ) : state === "current" ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <span>·</span>
        )}
      </div>
      <div className="min-w-0 flex-1">
        <div
          className={cn(
            "text-sm",
            state === "pending" ? "text-muted-foreground" : "text-foreground",
          )}
        >
          {STAGE_LABELS[stage]}
        </div>
        {state === "current" && stageProgress !== undefined && (
          <div className="mt-1 h-1 w-full overflow-hidden rounded-full bg-muted">
            <div
              className="h-full bg-primary transition-[width] duration-200 ease-out"
              style={{ width: `${Math.round(stageProgress * 100)}%` }}
            />
          </div>
        )}
      </div>
    </li>
  );
}

function stageState(
  row: ScanStage,
  current: ScanStage,
): "done" | "current" | "pending" {
  if (current === "ready") return "done";
  const order = PROGRESS_STAGES;
  const rowIdx = order.indexOf(row);
  const curIdx = order.indexOf(current);
  if (curIdx === -1) return "pending";
  if (rowIdx < curIdx) return "done";
  if (rowIdx === curIdx) return "current";
  return "pending";
}
