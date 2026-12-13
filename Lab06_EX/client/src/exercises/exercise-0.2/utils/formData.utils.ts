import { postDraftSchema } from "../schemas/post.schema";

import type { PostDraft } from "../types/post.types";

export function createPostFormData(
  draft: PostDraft,
  media?: File
): FormData {
  const validated = postDraftSchema.parse(draft);

  const formData = new FormData();

  formData.append(
    "caption",
    validated.caption
  );

  if (media) {
    formData.append("media", media);
  }

  return formData;
}
