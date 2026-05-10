"use client";

import * as React from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { AlertTriangle, ArrowLeft, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ProcessingStatus } from "@/components/ProcessingStatus";
import { getEngine } from "@/lib/reconstruction/engine";
import type { ScanStatus } from "@/lib/reconstruction/types";
import {
  getScan,
  getVideo,
  saveScan,
  type ScanRecord,
} from "@/lib/storage/scan-registry";
import { useScansStore } from "@/store/scans";

export default function ProcessPage() {
  const params = useParams<{ scanId: string }>();
  const router = useRouter();
  const scanId = params?.scanId as string;
  const upsertScan = useScansStore((s) => s.upsert);

  const [scan, setScan] = React.useState<ScanRecord | null>(null);
  const [status, setStatus] = React.useState<ScanStatus | null>(null);
  const [missing, setMissing] = React.useState(false);
  const submittedRef = React.useRef(false);

  // Kick off submission once on mount, then poll every 500ms.
  React.useEffect(() => {
    if (!scanId) return;
    let canceled = false;
    let pollTimer: ReturnType<typeof setTimeout> | null = null;

    (async () => {
      const record = await getScan(scanId);
      if (!record) {
        if (!canceled) setMissing(true);
        return;
      }
      if (canceled) return;
      setScan(record);

      // Resume case: if reconstruction already finished and we have a splatUrl,
      // skip straight to the viewer.
      if (record.splatUrl) {
        router.replace(`/view/${scanId}`);
        return;
      }

      const engine = getEngine();
      const video = await getVideo(scanId);
      if (!video) {
        if (!canceled) setMissing(true);
        return;
      }

      if (!submittedRef.current) {
        submittedRef.current = true;
        await engine.submit(scanId, video);
      }

      const poll = async () => {
        if (canceled) return;
        const s = await engine.getStatus(scanId);
        setStatus(s);
        if (s.stage === "ready" && s.splatUrl) {
          // Persist the splat URL on the scan record so reloads work and the
          // viewer can find it.
          const updated: ScanRecord = { ...record, splatUrl: s.splatUrl };
          await saveScan(updated);
          await upsertScan(updated);
          router.replace(`/view/${scanId}`);
          return;
        }
        if (s.stage === "failed" || s.stage === "canceled") return;
        pollTimer = setTimeout(poll, 500);
      };
      void poll();
    })();

    return () => {
      canceled = true;
      if (pollTimer) clearTimeout(pollTimer);
    };
  }, [scanId, router, upsertScan]);

  const onCancel = async () => {
    const engine = getEngine();
    await engine.cancel(scanId);
    router.push("/");
  };

  if (missing) {
    return (
      <main className="mx-auto flex min-h-screen max-w-xl flex-col items-center justify-center px-6 py-12 text-center">
        <AlertTriangle className="h-10 w-10 text-muted-foreground" />
        <h1 className="mt-4 text-xl font-semibold">Scan not found</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          We couldn&apos;t find this scan in your browser. It may have been
          recorded in a different browser or cleared from storage.
        </p>
        <Button asChild className="mt-6" variant="outline">
          <Link href="/">
            <ArrowLeft className="h-4 w-4" />
            Back to upload
          </Link>
        </Button>
      </main>
    );
  }

  if (status?.stage === "failed") {
    return (
      <main className="mx-auto flex min-h-screen max-w-xl flex-col items-center justify-center px-6 py-12 text-center">
        <AlertTriangle className="h-10 w-10 text-destructive" />
        <h1 className="mt-4 text-xl font-semibold">Processing failed</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {status.error ?? "Something went wrong while processing this video."}
        </p>
        <div className="mt-6 flex gap-3">
          <Button variant="outline" asChild>
            <Link href="/">
              <ArrowLeft className="h-4 w-4" />
              Back
            </Link>
          </Button>
          <Button
            onClick={() => {
              submittedRef.current = false;
              setStatus(null);
              router.replace(`/process/${scanId}`);
            }}
          >
            Retry
          </Button>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col items-center justify-center px-6 py-12">
      <div className="mb-8 text-center">
        <h1 className="text-2xl font-semibold tracking-tight">
          {scan?.name ?? "Processing"}
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Building your 3D walkthrough. Keep this tab open.
        </p>
      </div>

      <ProcessingStatus
        status={
          status ?? {
            scanId,
            stage: "queued",
            overallProgress: 0,
            stageProgress: 0,
          }
        }
      />

      <div className="mt-10 flex items-center gap-3">
        <Button variant="outline" size="sm" onClick={onCancel}>
          <X className="h-4 w-4" />
          Cancel
        </Button>
        <details className="text-xs text-muted-foreground">
          <summary className="cursor-pointer select-none underline underline-offset-2">
            Why is this slow?
          </summary>
          <p className="mt-2 max-w-sm">
            Gaussian Splat reconstruction extracts hundreds of frames from your
            video, estimates where the camera was at each one, then trains a
            3D model made of millions of tiny coloured Gaussians. The MVP runs
            this on your own machine — it&apos;ll get a lot faster once we
            move the heavy steps to a GPU server.
          </p>
        </details>
      </div>
    </main>
  );
}
