import type {
  MediaSignResponse,
} from "../types/media.types";

export async function uploadMediaDirectly(
  file: File,
  signedUpload: MediaSignResponse,
  signal?: AbortSignal
): Promise<void> {
  const expiration = Date.parse(
    signedUpload.expiresAt
  );

  if (
    !Number.isFinite(expiration) ||
    expiration <= Date.now()
  ) {
    throw new Error(
      "Signed upload URL has expired."
    );
  }

  if (
    file.type !==
    signedUpload.headers["Content-Type"]
  ) {
    throw new Error(
      "File MIME type does not match."
    );
  }

  if (
    file.size <= 0 ||
    file.size > 5 * 1024 * 1024
  ) {
    throw new Error("Invalid file size.");
  }

  const url = new URL(
    signedUpload.uploadUrl
  );

  if (
    url.protocol !== "https:" ||
    !url.hostname.endsWith(
      ".r2.cloudflarestorage.com"
    )
  ) {
    throw new Error(
      "Invalid storage upload URL."
    );
  }

  const response = await fetch(url, {
    method: "PUT",

    headers: {
      "Content-Type":
        signedUpload.headers["Content-Type"],
    },

    body: file,

    credentials: "omit",

    redirect: "error",

    ...(signal ? { signal } : {}),
  });

  if (!response.ok) {
    throw new Error(
      `Direct upload failed: ${response.status}`
    );
  }
}
