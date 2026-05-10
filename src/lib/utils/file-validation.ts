export const MAX_VIDEO_BYTES = 2 * 1024 * 1024 * 1024; // 2 GB

export const ACCEPTED_VIDEO_TYPES = [
  "video/mp4",
  "video/quicktime", // .mov
  "video/webm",
] as const;

export const ACCEPTED_VIDEO_EXTENSIONS = [".mp4", ".mov", ".webm"] as const;

export type FileValidationError =
  | { kind: "wrong-type"; message: string }
  | { kind: "too-large"; message: string }
  | { kind: "empty"; message: string };

export function validateVideoFile(file: File): FileValidationError | null {
  if (file.size === 0) {
    return { kind: "empty", message: "That file looks empty." };
  }
  if (file.size > MAX_VIDEO_BYTES) {
    return {
      kind: "too-large",
      message: `Video is ${formatBytes(file.size)}. The current limit is ${formatBytes(MAX_VIDEO_BYTES)}.`,
    };
  }
  const matchesMime = (ACCEPTED_VIDEO_TYPES as readonly string[]).includes(
    file.type,
  );
  const matchesExt = ACCEPTED_VIDEO_EXTENSIONS.some((ext) =>
    file.name.toLowerCase().endsWith(ext),
  );
  if (!matchesMime && !matchesExt) {
    return {
      kind: "wrong-type",
      message: "Use an MP4, MOV, or WebM file.",
    };
  }
  return null;
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

export function formatDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return "—";
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}
