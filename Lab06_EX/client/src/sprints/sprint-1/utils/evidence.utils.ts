export const MAX_IMAGE_SIZE =
  5 * 1024 * 1024;

export const ALLOWED_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

interface EvidenceImageMetadata {
  type: string;
  size: number;
}

export function validateEvidenceImage(
  file: EvidenceImageMetadata
): string | null {
  const allowed = ALLOWED_IMAGE_TYPES.some(
    (type) => type === file.type
  );

  if (!allowed) {
    return "Only JPEG, PNG, and WebP images are allowed.";
  }

  if (file.size <= 0) {
    return "The selected file is empty.";
  }

  if (file.size > MAX_IMAGE_SIZE) {
    return "Image size must not exceed 5 MB.";
  }

  return null;
}

export function canVerifyEvidence(
  role: string | null
): boolean {
  return (
    role === "moderator" ||
    role === "admin"
  );
}
