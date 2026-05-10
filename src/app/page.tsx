"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { VideoDropZone } from "@/components/VideoDropZone";
import { saveVideo } from "@/lib/storage/scan-registry";
import { useScansStore } from "@/store/scans";
import type { VideoMeta } from "@/lib/utils/thumbnails";

function generateScanId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

export default function HomePage() {
  const router = useRouter();
  const upsertScan = useScansStore((s) => s.upsert);

  const handleStart = React.useCallback(
    async (file: File, meta: VideoMeta) => {
      const scanId = generateScanId();
      await saveVideo(scanId, file);
      await upsertScan({
        scanId,
        name: file.name.replace(/\.[^.]+$/, "") || "Untitled scan",
        createdAt: Date.now(),
        videoName: file.name,
        videoSize: file.size,
        durationSeconds: meta.durationSeconds,
        thumbnailDataUrl: meta.thumbnailDataUrl,
      });
      router.push(`/process/${scanId}`);
    },
    [router, upsertScan],
  );

  return (
    <main className="mx-auto flex min-h-screen max-w-3xl flex-col items-center justify-center px-6 py-12">
      <div className="mb-8 text-center">
        <h1 className="text-4xl font-semibold tracking-tight">PropertySplat</h1>
        <p className="mt-3 text-base text-muted-foreground">
          Turn any video into a 3D walkthrough.
        </p>
      </div>
      <VideoDropZone onStart={handleStart} />
      <p className="mt-10 max-w-md text-center text-xs text-muted-foreground">
        We&apos;ll turn it into a 3D walkthrough you can share. Takes about 30
        minutes.
      </p>
    </main>
  );
}
