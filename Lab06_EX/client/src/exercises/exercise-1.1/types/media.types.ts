export type MediaMimeType =
  | "image/jpeg"
  | "image/png"
  | "image/webp";

export interface MediaSignRequest {
  mimeType: MediaMimeType;
  size: number;
}

export interface MediaSignResponse {
  uploadId: string;
  uploadUrl: string;
  method: "PUT";

  headers: {
    "Content-Type": MediaMimeType;
  };

  expiresAt: string;
}

export interface MediaCompleteResponse {
  uploadId: string;
  mediaUrl: string;
  mimeType: MediaMimeType;
  size: number;
}
