export type UploadPhase =
  | "idle"
  | "signing"
  | "uploading"
  | "verifying"
  | "publishing"
  | "completed"
  | "cancelled"
  | "error";

export interface UploadState {
  phase: UploadPhase;
  progress: number;
  error: string | null;
}

export interface UploadProgress {
  phase: UploadPhase;
  progress: number;
}

export const INITIAL_UPLOAD_STATE: UploadState = {
  phase: "idle",
  progress: 0,
  error: null,
};

export const UPLOAD_LABELS: Record<
  UploadPhase,
  string
> = {
  idle: "Ready to publish",
  signing: "Preparing secure upload...",
  uploading: "Uploading image...",
  verifying: "Verifying uploaded image...",
  publishing: "Publishing evidence...",
  completed: "Evidence published successfully.",
  cancelled: "Upload cancelled.",
  error: "Submission failed.",
};

export function isUploadBusy(
  phase: UploadPhase
): boolean {
  return (
    phase === "signing" ||
    phase === "uploading" ||
    phase === "verifying" ||
    phase === "publishing"
  );
}
