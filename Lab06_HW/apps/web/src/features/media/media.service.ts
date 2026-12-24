import {
  signMediaSchema,
  signedUploadSchema,
  mediaResultSchema,
} from '@s3t/shared';

import type {
  SignedUpload,
} from '@s3t/shared';

import {
  authenticatedRequest,
  getCurrentFirebaseUser,
} from '../auth/auth.service';

export function signImage(
  file: File,
  signal: AbortSignal,
) {
  const payload = signMediaSchema.parse({
    contentType: file.type,
    size: file.size,
  });

  return authenticatedRequest(
    getCurrentFirebaseUser(),
    '/media/sign',
    signedUploadSchema,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
      signal,
    },
  );
}

export function uploadToMediaStorage(
  signed: SignedUpload,
  file: File,
  signal: AbortSignal,
  onProgress: (value: number) => void,
): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) {
      reject(new DOMException('Aborted', 'AbortError'));
      return;
    }

    if (Date.now() >= signed.expiresAt) {
      reject(new Error('Upload URL expired'));
      return;
    }

    const xhr = new XMLHttpRequest();

    const abort = () => xhr.abort();

    const cleanup = () => {
      signal.removeEventListener('abort', abort);
    };

    xhr.open('POST', signed.uploadUrl);

    xhr.timeout = 120_000;

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) {
        onProgress(
          Math.round(
            event.loaded / event.total * 100,
          ),
        );
      }
    };

    xhr.onload = () => {
      cleanup();

      if (xhr.status >= 200 && xhr.status < 300) {
        resolve();
      } else {
        reject(
          new Error(`Upload failed: ${xhr.status}`),
        );
      }
    };

    xhr.onerror = () => {
      cleanup();
      reject(
        new Error('Upload failed. Check your network and retry.'),
      );
    };

    xhr.ontimeout = () => {
      cleanup();
      reject(new Error('Upload timed out'));
    };

    xhr.onabort = () => {
      cleanup();
      reject(new DOMException('Aborted', 'AbortError'));
    };

    signal.addEventListener(
      'abort',
      abort,
      { once: true },
    );

    const form = new FormData();

    for (const [key, value] of Object.entries(signed.uploadFields)) {
      form.append(key, value);
    }

    form.append('file', file);

    xhr.send(form);
  });
}

export function completeImage(
  ticket: string,
  signal: AbortSignal,
) {
  return authenticatedRequest(
    getCurrentFirebaseUser(),
    '/media/complete',
    mediaResultSchema,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ ticket }),
      signal,
    },
  );
}

export function uploadAvatar(
  file: File,
  signal: AbortSignal,
) {
  signMediaSchema.parse({
    contentType: file.type,
    size: file.size,
  });

  const formData = new FormData();

  formData.append('avatar', file);

  return authenticatedRequest(
    getCurrentFirebaseUser(),
    '/media/avatar',
    mediaResultSchema,
    {
      method: 'POST',
      body: formData,
      signal,
    },
  );
}
