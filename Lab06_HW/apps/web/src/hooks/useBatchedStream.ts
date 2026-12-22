import {
  useCallback,
  useEffect,
  useRef,
  useState,
  startTransition,
} from "react";

export function useBatchedStream() {
  const [text, setText] = useState("");

  const buffer = useRef("");
  const completeText = useRef("");

  const frame = useRef<number | null>(
    null,
  );

  const generation = useRef(0);

  const flush = useCallback(() => {
    if (frame.current !== null) {
      cancelAnimationFrame(frame.current);
      frame.current = null;
    }

    if (!buffer.current) return;

    completeText.current += buffer.current;

    buffer.current = "";

    const snapshot = completeText.current;
    const version = generation.current;

    startTransition(() => {
      setText(previous =>
        generation.current === version
          ? snapshot
          : previous,
      );
    });
  }, []);

  const append = useCallback(
    (chunk: string) => {
      buffer.current += chunk;

      if (frame.current === null) {
        frame.current =
          requestAnimationFrame(flush);
      }
    },
    [flush],
  );

  const reset = useCallback(() => {
    generation.current++;

    if (frame.current !== null) {
      cancelAnimationFrame(frame.current);
      frame.current = null;
    }

    buffer.current = "";
    completeText.current = "";

    setText("");
  }, []);

  const cancelPending = useCallback(() => {
    generation.current++;
    if (frame.current !== null) {
      cancelAnimationFrame(frame.current);
      frame.current = null;
    }
    buffer.current = "";
  }, []);
  useEffect(() => cancelPending, [cancelPending]);

  return {
    text,
    append,
    flush,
    reset,
  };
}
