import type { ReactNode } from "react";

import * as Sentry from "@sentry/react";

import Button from "./Button";

interface Props {
  children: ReactNode;
}

export default function AppErrorBoundary({
  children,
}: Props) {
  return (
    <Sentry.ErrorBoundary
      fallback={({ resetError }) => (
        <main id="main-content">
          <section role="alert">
            <h1>Something went wrong</h1>

            <p>
              An unexpected application error occurred.
              Please try again.
            </p>

            <Button onClick={resetError}>
              Try again
            </Button>

            <Button
              variant="secondary"
              onClick={() => {
                window.location.assign("/");
              }}
            >
              Return to home
            </Button>
          </section>
        </main>
      )}
    >
      {children}
    </Sentry.ErrorBoundary>
  );
}
