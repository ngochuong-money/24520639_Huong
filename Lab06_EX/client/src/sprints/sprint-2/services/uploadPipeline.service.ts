import { z } from "zod";

import {
  postSchema,
  postDraftSchema,
} from "../../../exercises/exercise-0.2/schemas/post.schema";

import type { Post } from "../../../exercises/exercise-0.2/types/post.types";

import {
  ALLOWED_IMAGE_TYPES,
  MAX_IMAGE_SIZE,
  validateEvidenceImage,
} from "../../sprint-1/utils/evidence.utils";

import type { UploadProgress } from "../types/upload.types";

const API_URL = (
  import.meta.env.VITE_API_URL ?? "http://localhost:5000"
).replace(/\/+$/, "");

const mimeSchema = z.enum(ALLOWED_IMAGE_TYPES);

const signedUploadSchema = z.object({
  uploadId: z.uuid(),
  uploadUrl: z.url(),
  method: z.literal("PUT"),
  headers: z.object({
    "Content-Type": mimeSchema,
  }),
  expiresAt: z.iso.datetime(),
});

const completedUploadSchema = z.object({
  uploadId: z.uuid(),
  mediaUrl: z.url(),
  mimeType: mimeSchema,
  size: z.number().int().positive().max(MAX_IMAGE_SIZE),
});

type SignedUpload = z.infer<typeof signedUploadSchema>;

interface PublishOptions {
  caption: string;
  file: File | null;
  /** Idempotency key: the same value on every retry of one draft. */
  requestId: string;
  getToken: () => Promise<string>;
  signal: AbortSignal;
  onProgress: (progress: UploadProgress) => void;
}

const HTTP_ERROR_MESSAGES: Record<number, string> = {
  400: "Invalid submission data.",
  401: "Please sign in again.",
  403: "Permission denied.",
  404: "Media upload was not found.",
  409: "This media may already be published.",
  410: "Upload session has expired.",
  429: "Too many requests. Try again later.",
};

export function calculateUploadProgress(
  loaded: number,
  total: number
): number {
  if (total <= 0) {
    return 0;
  }

  return Math.max(0, Math.min(100, Math.round((loaded / total) * 100)));
}

export function validateSignedUpload(input: unknown): SignedUpload {
  const signed = signedUploadSchema.parse(input);

  const url = new URL(signed.uploadUrl);

  if (
    url.protocol !== "https:" ||
    !url.hostname.endsWith(".r2.cloudflarestorage.com") ||
    url.username ||
    url.password
  ) {
    throw new Error("Untrusted storage upload URL.");
  }

  if (Date.parse(signed.expiresAt) <= Date.now()) {
    throw new Error("Signed upload URL has expired.");
  }

  return signed;
}

async function authenticatedPost(
  path: string,
  body: unknown,
  getToken: () => Promise<string>,
  signal: AbortSignal
): Promise<unknown> {
  signal.throwIfAborted();

  const token = await getToken();

  signal.throwIfAborted();

  const response = await fetch(`${API_URL}${path}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
    signal,
    credentials: "omit",
    redirect: "error",
  });

  if (!response.ok) {
    throw new Error(
      HTTP_ERROR_MESSAGES[response.status] ??
        `Request failed (${response.status}).`
    );
  }

  return response.json();
}

function abortError(): DOMException {
  return new DOMException("Upload cancelled.", "AbortError");
}

/**
 * Direct binary PUT to R2. XMLHttpRequest is used because fetch
 * has no upload progress events. No Firebase token, no FormData.
 */
function uploadBinary(
  file: File,
  signed: SignedUpload,
  signal: AbortSignal,
  onProgress: (progress: number) => void
): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) {
      reject(abortError());
      return;
    }

    if (file.type !== signed.headers["Content-Type"]) {
      reject(new Error("Image MIME type mismatch."));
      return;
    }

    const xhr = new XMLHttpRequest();

    function abortUpload() {
      xhr.abort();
    }

    function cleanup() {
      signal.removeEventListener("abort", abortUpload);
      xhr.upload.onprogress = null;
      xhr.onload = null;
      xhr.onerror = null;
      xhr.onabort = null;
      xhr.ontimeout = null;
    }

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) {
        onProgress(calculateUploadProgress(event.loaded, event.total));
      }
    };

    xhr.onload = () => {
      const success = xhr.status >= 200 && xhr.status < 300;

      cleanup();

      if (success) {
        onProgress(100);
        resolve();
      } else {
        reject(new Error(`Cloud upload failed (${xhr.status}).`));
      }
    };

    xhr.onerror = () => {
      cleanup();
      reject(new Error("Network error during image upload."));
    };

    xhr.onabort = () => {
      cleanup();
      reject(abortError());
    };

    xhr.ontimeout = () => {
      cleanup();
      reject(new Error("Image upload timed out."));
    };

    try {
      xhr.open("PUT", signed.uploadUrl);
      xhr.timeout = 120_000;
      xhr.withCredentials = false;
      xhr.setRequestHeader("Content-Type", signed.headers["Content-Type"]);
      signal.addEventListener("abort", abortUpload, { once: true });
      xhr.send(file);
    } catch (error) {
      cleanup();
      reject(error);
    }
  });
}

export async function publishEvidence({
  caption,
  file,
  requestId,
  getToken,
  signal,
  onProgress,
}: PublishOptions): Promise<Post> {
  const draft = postDraftSchema.parse({ caption });

  let uploadId: string | undefined;

  if (file) {
    const validationError = validateEvidenceImage(file);

    if (validationError) {
      throw new Error(validationError);
    }

    onProgress({ phase: "signing", progress: 0 });

    const signed = validateSignedUpload(
      await authenticatedPost(
        "/api/v2/media/sign",
        { mimeType: file.type, size: file.size },
        getToken,
        signal
      )
    );

    onProgress({ phase: "uploading", progress: 0 });

    await uploadBinary(file, signed, signal, (progress) => {
      onProgress({ phase: "uploading", progress });
    });

    onProgress({ phase: "verifying", progress: 100 });

    const completed = completedUploadSchema.parse(
      await authenticatedPost(
        "/api/v2/media/complete",
        { uploadId: signed.uploadId },
        getToken,
        signal
      )
    );

    if (
      completed.uploadId !== signed.uploadId ||
      completed.mimeType !== file.type ||
      completed.size !== file.size
    ) {
      throw new Error("Upload verification mismatch.");
    }

    uploadId = completed.uploadId;
  }

  signal.throwIfAborted();

  onProgress({ phase: "publishing", progress: file ? 100 : 0 });

  const response = await authenticatedPost(
    "/api/v2/posts",
    {
      caption: draft.caption,
      ...(uploadId ? { uploadId } : {}),
      clientRequestId: requestId,
    },
    getToken,
    signal
  );

  return postSchema.parse(response);
}
