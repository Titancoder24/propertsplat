import { idbDelete, idbGet, idbGetAll, idbPut } from "./indexed-db";

export type ScanRecord = {
  scanId: string;
  name: string;
  createdAt: number;
  videoName: string;
  videoSize: number;
  durationSeconds: number;
  thumbnailDataUrl: string;
  // Populated after reconstruction completes. For the stubbed engine this
  // points at a known-good public sample; for real reconstructions it points
  // at a blob URL backed by the `splats` store (or an HTTP URL post-CDN
  // upload in v1.1+).
  splatUrl?: string;
};

export async function saveScan(record: ScanRecord): Promise<void> {
  await idbPut("scans", record.scanId, record);
}

export async function getScan(scanId: string): Promise<ScanRecord | undefined> {
  return idbGet<ScanRecord>("scans", scanId);
}

export async function listScans(): Promise<ScanRecord[]> {
  const all = await idbGetAll<ScanRecord>("scans");
  return all.sort((a, b) => b.createdAt - a.createdAt);
}

export async function deleteScan(scanId: string): Promise<void> {
  await Promise.all([
    idbDelete("scans", scanId),
    idbDelete("videos", scanId),
    idbDelete("splats", scanId),
  ]);
}

export async function saveVideo(scanId: string, file: File): Promise<void> {
  await idbPut("videos", scanId, file);
}

export async function getVideo(scanId: string): Promise<File | Blob | undefined> {
  return idbGet<File | Blob>("videos", scanId);
}

export async function saveSplat(scanId: string, blob: Blob): Promise<void> {
  await idbPut("splats", scanId, blob);
}

export async function getSplat(scanId: string): Promise<Blob | undefined> {
  return idbGet<Blob>("splats", scanId);
}
