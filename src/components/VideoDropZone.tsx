"use client";

import * as React from "react";
import { Upload, FileVideo2, X, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils/cn";
import {
  ACCEPTED_VIDEO_EXTENSIONS,
  formatBytes,
  formatDuration,
  validateVideoFile,
} from "@/lib/utils/file-validation";
import { extractVideoMeta, type VideoMeta } from "@/lib/utils/thumbnails";

type Props = {
  onStart: (file: File, meta: VideoMeta) => void;
};

export function VideoDropZone({ onStart }: Props) {
  const [file, setFile] = React.useState<File | null>(null);
  const [meta, setMeta] = React.useState<VideoMeta | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [reading, setReading] = React.useState(false);
  const [dragging, setDragging] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);
  const inputRef = React.useRef<HTMLInputElement>(null);

  const handleFile = React.useCallback(async (incoming: File) => {
    setError(null);
    const validation = validateVideoFile(incoming);
    if (validation) {
      setError(validation.message);
      setFile(null);
      setMeta(null);
      return;
    }
    setFile(incoming);
    setReading(true);
    try {
      const m = await extractVideoMeta(incoming);
      setMeta(m);
    } catch (err) {
      console.error(err);
      setError(
        "We couldn't read that video. Try a standard MP4 from your phone.",
      );
      setFile(null);
    } finally {
      setReading(false);
    }
  }, []);

  const onDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragging(false);
    const f = e.dataTransfer.files?.[0];
    if (f) void handleFile(f);
  };

  const onPick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (f) void handleFile(f);
  };

  const clear = () => {
    setFile(null);
    setMeta(null);
    setError(null);
    if (inputRef.current) inputRef.current.value = "";
  };

  const start = async () => {
    if (!file || !meta || submitting) return;
    setSubmitting(true);
    try {
      await onStart(file, meta);
    } finally {
      // Caller navigates away; keep the spinner spinning so we don't flash
      // back to the idle state during the route change.
    }
  };

  return (
    <div className="w-full max-w-xl">
      {!file && (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
          onClick={() => inputRef.current?.click()}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              inputRef.current?.click();
            }
          }}
          className={cn(
            "flex cursor-pointer flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed p-12 text-center transition-colors",
            dragging
              ? "border-primary bg-muted"
              : "border-border hover:bg-muted/50",
          )}
        >
          <Upload className="h-10 w-10 text-muted-foreground" aria-hidden />
          <div className="text-lg font-medium">Upload a video of your space</div>
          <div className="text-sm text-muted-foreground">
            Drag in an MP4, MOV, or WebM — or{" "}
            <span className="underline underline-offset-2">
              click to choose a file
            </span>
            .
          </div>
          <input
            ref={inputRef}
            type="file"
            accept={ACCEPTED_VIDEO_EXTENSIONS.join(",")}
            className="hidden"
            onChange={onPick}
          />
        </div>
      )}

      {file && (
        <div className="rounded-xl border bg-background p-4 shadow-sm">
          <div className="flex items-start gap-4">
            <div className="flex h-24 w-32 shrink-0 items-center justify-center overflow-hidden rounded-md bg-muted">
              {meta?.thumbnailDataUrl ? (
                <img
                  src={meta.thumbnailDataUrl}
                  alt=""
                  className="h-full w-full object-cover"
                />
              ) : reading ? (
                <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
              ) : (
                <FileVideo2 className="h-6 w-6 text-muted-foreground" />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <div className="truncate font-medium" title={file.name}>
                    {file.name}
                  </div>
                  <div className="mt-1 text-sm text-muted-foreground">
                    {formatBytes(file.size)}
                    {meta && (
                      <>
                        {" · "}
                        {formatDuration(meta.durationSeconds)}
                        {" · "}
                        {meta.width}×{meta.height}
                      </>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={clear}
                  className="rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
                  aria-label="Remove file"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>

          <Button
            type="button"
            size="lg"
            className="mt-4 w-full"
            disabled={!meta || reading || submitting}
            onClick={start}
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Starting…
              </>
            ) : (
              "Start Processing"
            )}
          </Button>

          <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
            This will run in your browser using your computer&apos;s GPU. Keep
            this tab open. Your video stays on your machine — nothing is
            uploaded unless you choose to share.
          </p>
        </div>
      )}

      {error && (
        <p
          role="alert"
          className="mt-3 text-sm text-destructive"
        >
          {error}
        </p>
      )}
    </div>
  );
}
