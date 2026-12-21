import path from "node:path";

import {
  realpath,
  lstat,
  stat,
  open,
} from "node:fs/promises";

export const MAX_FILE_BYTES = 512 * 1024;

export const allowedRoots = [
  "apps/web/src",
  "apps/api/src",
  "packages/shared/src",
] as const;

const blockedSegments = new Set([
  ".git",
  "node_modules",
  "dist",
  "coverage",
  "generated",
]);

const allowedExtensions = new Set([
  ".ts",
  ".tsx",
  ".js",
  ".jsx",
  ".css",
  ".html",
  ".json",
]);

export class AuditError extends Error {
  constructor(
    readonly code: string,
    message: string,
  ) {
    super(message);
  }
}

export function isInside(
  root: string,
  target: string,
) {
  const relative = path.relative(root, target);

  return (
    relative === "" ||
    (
      relative !== ".." &&
      !relative.startsWith(`..${path.sep}`) &&
      !path.isAbsolute(relative)
    )
  );
}

export async function resolveSafeFile(
  root: string,
  relativeFile: string,
  writable = false,
) {
  if (
    path.isAbsolute(relativeFile) ||
    relativeFile.includes("\\") ||
    relativeFile.includes(":") ||
    relativeFile.includes("\0")
  ) {
    throw new AuditError(
      "INVALID_PATH",
      "Only relative project paths are allowed",
    );
  }

  const segments = relativeFile.split("/");

  if (
    segments.some(segment =>
      segment === ".." ||
      segment === "." ||
      segment === "" ||
      segment.startsWith(".") ||
      blockedSegments.has(segment.toLowerCase()) || /(?:service[-_]?account|credentials|private[-_]?key|secrets?)\.(json|ts|js)$/i.test(segment),
    )
  ) {
    throw new AuditError(
      "FORBIDDEN_PATH",
      "Restricted filesystem path",
    );
  }

  const scopes = writable
    ? ["apps/web/src"]
    : allowedRoots;

  if (
    !scopes.some(scope =>
      relativeFile.startsWith(`${scope}/`),
    )
  ) {
    throw new AuditError(
      "FORBIDDEN_PATH",
      "Path is outside the permitted source directories",
    );
  }

  const extension = path.extname(relativeFile);

  if (
    !allowedExtensions.has(extension) ||
    (
      writable &&
      ![".tsx", ".jsx", ".css", ".html"]
        .includes(extension)
    )
  ) {
    throw new AuditError(
      "FORBIDDEN_FILE_TYPE",
      "Unsupported file type",
    );
  }

  const canonicalRoot = await realpath(root);

  let current = canonicalRoot;

  for (const segment of segments) {
    current = path.join(current, segment);

    const info = await lstat(current);

    if (info.isSymbolicLink()) {
      throw new AuditError(
        "SYMLINK_DENIED",
        "Symbolic links are not permitted",
      );
    }
  }

  const target = await realpath(current);

  if (!isInside(canonicalRoot, target)) {
    throw new AuditError(
      "FORBIDDEN_PATH",
      "Path escapes project root",
    );
  }

  const info = await stat(target);

  if (
    !info.isFile() ||
    info.size > MAX_FILE_BYTES ||
    info.nlink > 1
  ) {
    throw new AuditError(
      "INVALID_FILE",
      "File cannot be inspected safely",
    );
  }

  return target;
}

export async function readSafeFile(
  root: string,
  relativeFile: string,
  writable = false,
) {
  const file = await resolveSafeFile(
    root,
    relativeFile,
    writable,
  );

  const handle = await open(file, "r");
  let content: string;
  try {
    const info = await handle.stat();
    const current = await lstat(file);
    if (!info.isFile() || info.nlink !== 1 || info.size > MAX_FILE_BYTES || current.isSymbolicLink() || current.ino !== info.ino || current.dev !== info.dev) throw new AuditError("INVALID_FILE", "File changed during inspection");
    const buffer = Buffer.alloc(MAX_FILE_BYTES + 1);
    let bytesRead = 0;
    while (bytesRead < buffer.length) {
      const chunk = await handle.read(buffer, bytesRead, buffer.length - bytesRead, bytesRead);
      if (!chunk.bytesRead) break;
      bytesRead += chunk.bytesRead;
    }
    if (bytesRead > MAX_FILE_BYTES) throw new AuditError("INVALID_FILE", "File exceeds size limit");
    content = buffer.subarray(0, bytesRead).toString("utf8");
  } finally { await handle.close(); }

  return { file, content };
}
