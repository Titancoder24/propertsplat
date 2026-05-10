"use client";

import * as React from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, Download, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SplatViewer } from "@/components/SplatViewer";
import { WalkthroughControls } from "@/components/WalkthroughControls";
import { ShareButton } from "@/components/ShareButton";
import {
  getScan,
  saveScan,
  type ScanRecord,
} from "@/lib/storage/scan-registry";
import { useScansStore } from "@/store/scans";

export default function ViewPage() {
  const params = useParams<{ scanId: string }>();
  const router = useRouter();
  const scanId = params?.scanId as string;
  const upsertScan = useScansStore((s) => s.upsert);

  const [scan, setScan] = React.useState<ScanRecord | null>(null);
  const [missing, setMissing] = React.useState(false);
  const [editingName, setEditingName] = React.useState(false);
  const [nameDraft, setNameDraft] = React.useState("");

  React.useEffect(() => {
    if (!scanId) return;
    (async () => {
      const record = await getScan(scanId);
      if (!record) {
        setMissing(true);
        return;
      }
      if (!record.splatUrl) {
        // Reconstruction hasn't finished — bounce back to processing.
        router.replace(`/process/${scanId}`);
        return;
      }
      setScan(record);
      setNameDraft(record.name);
    })();
  }, [scanId, router]);

  // Lock body scroll while the viewer is mounted so mobile pull-to-refresh
  // doesn't trigger when the user drags inside the canvas.
  React.useEffect(() => {
    document.body.classList.add("lock-scroll");
    return () => {
      document.body.classList.remove("lock-scroll");
    };
  }, []);

  const onSaveName = async () => {
    if (!scan) return;
    const trimmed = nameDraft.trim();
    if (!trimmed || trimmed === scan.name) {
      setEditingName(false);
      setNameDraft(scan.name);
      return;
    }
    const updated: ScanRecord = { ...scan, name: trimmed };
    setScan(updated);
    setEditingName(false);
    await saveScan(updated);
    await upsertScan(updated);
  };

  if (missing) {
    return (
      <main className="flex h-screen flex-col items-center justify-center px-6 text-center">
        <h1 className="text-xl font-semibold">Walkthrough not found</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          This scan isn&apos;t in your browser. Ask the person who shared it to
          send you the splat file directly, or upload your own video to get
          started.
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

  if (!scan) {
    return (
      <main className="flex h-screen items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </main>
    );
  }

  return (
    <div className="fixed inset-0 flex flex-col bg-black">
      {/* Top bar */}
      <header className="z-10 flex items-center gap-2 border-b border-white/10 bg-black/60 px-3 py-2 text-white backdrop-blur">
        <Button
          asChild
          variant="ghost"
          size="icon"
          className="text-white hover:bg-white/10 hover:text-white"
          aria-label="Back"
        >
          <Link href="/">
            <ArrowLeft className="h-5 w-5" />
          </Link>
        </Button>

        {editingName ? (
          <input
            autoFocus
            value={nameDraft}
            onChange={(e) => setNameDraft(e.target.value)}
            onBlur={onSaveName}
            onKeyDown={(e) => {
              if (e.key === "Enter") onSaveName();
              if (e.key === "Escape") {
                setEditingName(false);
                setNameDraft(scan.name);
              }
            }}
            className="flex-1 rounded-md bg-white/10 px-2 py-1 text-sm outline-none focus:bg-white/20"
            maxLength={120}
          />
        ) : (
          <button
            type="button"
            onClick={() => setEditingName(true)}
            className="flex-1 truncate rounded-md px-2 py-1 text-left text-sm hover:bg-white/10"
            title="Click to rename"
          >
            {scan.name}
          </button>
        )}

        <ShareButton scanId={scan.scanId} />

        <Button
          asChild
          variant="outline"
          size="sm"
          className="bg-transparent text-white hover:bg-white/10 hover:text-white"
        >
          <a href={scan.splatUrl} download={`${scan.name}.ply`}>
            <Download className="h-4 w-4" />
            Download
          </a>
        </Button>
      </header>

      {/* Viewer */}
      <div className="relative flex-1">
        <SplatViewer splatUrl={scan.splatUrl!} />
        <WalkthroughControls />
      </div>
    </div>
  );
}
