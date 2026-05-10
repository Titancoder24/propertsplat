export type VideoMeta = {
  durationSeconds: number;
  width: number;
  height: number;
  thumbnailDataUrl: string;
};

// Loads the video off-screen, seeks to the first frame, and snapshots it to a
// data URL. Used to give the user a visual confirmation that we read their file.
export function extractVideoMeta(file: File): Promise<VideoMeta> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const video = document.createElement("video");
    video.preload = "metadata";
    video.muted = true;
    video.playsInline = true;
    video.src = url;

    let settled = false;
    const cleanup = () => {
      URL.revokeObjectURL(url);
      video.removeAttribute("src");
      video.load();
    };

    const fail = (err: Error) => {
      if (settled) return;
      settled = true;
      cleanup();
      reject(err);
    };

    video.onerror = () => fail(new Error("Could not read the video file."));

    video.onloadedmetadata = () => {
      // Seek a fraction in so we don't get a black frame on some encoders.
      video.currentTime = Math.min(0.1, video.duration || 0.1);
    };

    video.onseeked = () => {
      if (settled) return;
      try {
        const canvas = document.createElement("canvas");
        const maxDim = 320;
        const scale = Math.min(
          1,
          maxDim / Math.max(video.videoWidth, video.videoHeight),
        );
        canvas.width = Math.max(1, Math.round(video.videoWidth * scale));
        canvas.height = Math.max(1, Math.round(video.videoHeight * scale));
        const ctx = canvas.getContext("2d");
        if (!ctx) throw new Error("Canvas 2D context unavailable");
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const thumbnailDataUrl = canvas.toDataURL("image/jpeg", 0.7);
        settled = true;
        const meta: VideoMeta = {
          durationSeconds: video.duration,
          width: video.videoWidth,
          height: video.videoHeight,
          thumbnailDataUrl,
        };
        cleanup();
        resolve(meta);
      } catch (err) {
        fail(err as Error);
      }
    };
  });
}
