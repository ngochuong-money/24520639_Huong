import { useEffect, useRef, useState } from "react";

import type { User } from "firebase/auth";

import type { Post } from "../../../exercises/exercise-0.2/types/post.types";

import { publishEvidence } from "../services/uploadPipeline.service";

import { INITIAL_UPLOAD_STATE, isUploadBusy } from "../types/upload.types";

import type { UploadPhase, UploadState } from "../types/upload.types";

export function useMediaUpload(user: User | null) {
  const [state, setState] = useState<UploadState>(INITIAL_UPLOAD_STATE);

  // Refs, not state: the guard must hold before React re-renders,
  // so a double click can never start a second pipeline.
  const controllerRef = useRef<AbortController | null>(null);
  const phaseRef = useRef<UploadPhase>("idle");

  // Abort on unmount and when the signed-in account changes.
  useEffect(() => {
    return () => {
      const controller = controllerRef.current;
      controllerRef.current = null;
      controller?.abort();
    };
  }, [user?.uid]);

  function update(next: UploadState) {
    phaseRef.current = next.phase;
    setState(next);
  }

  async function submit(
    caption: string,
    file: File | null,
    requestId: string
  ): Promise<Post | null> {
    if (controllerRef.current) {
      return null;
    }

    if (!user) {
      update({ phase: "error", progress: 0, error: "Please sign in first." });
      return null;
    }

    const controller = new AbortController();
    controllerRef.current = controller;

    const isCurrent = () => controllerRef.current === controller;

    update({ phase: "signing", progress: 0, error: null });

    try {
      const post = await publishEvidence({
        caption,
        file,
        requestId,
        getToken: () => user.getIdToken(),
        signal: controller.signal,
        onProgress: ({ phase, progress }) => {
          if (isCurrent()) {
            update({ phase, progress, error: null });
          }
        },
      });

      if (!isCurrent()) {
        return null;
      }

      update({ phase: "completed", progress: 100, error: null });

      return post;
    } catch (error) {
      if (!isCurrent()) {
        return null;
      }

      if (controller.signal.aborted) {
        update({ phase: "cancelled", progress: 0, error: null });
      } else {
        // The server may have saved the post even if the response was lost.
        const wasPublishing = phaseRef.current === "publishing";

        update({
          phase: "error",
          progress: 0,
          error: wasPublishing
            ? "Publishing could not be confirmed. Check the feed before retrying."
            : error instanceof Error
              ? error.message
              : "Unable to publish evidence.",
        });
      }

      return null;
    } finally {
      if (isCurrent()) {
        controllerRef.current = null;
      }
    }
  }

  function cancel() {
    // Aborting the publish request would not roll back MongoDB.
    if (phaseRef.current === "publishing") {
      return;
    }

    controllerRef.current?.abort();
  }

  function reset() {
    if (controllerRef.current) {
      return;
    }

    update(INITIAL_UPLOAD_STATE);
  }

  const busy = isUploadBusy(state.phase);

  return {
    state,
    submit,
    cancel,
    reset,
    busy,
    canCancel: busy && state.phase !== "publishing",
  };
}
