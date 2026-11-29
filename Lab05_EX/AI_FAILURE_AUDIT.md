# AI_FAILURE_AUDIT.md

## Exercise 0.1 — observed issues and corrections

- A copied Gallery integration test asserted the dialog's `open` attribute as
  soon as its lazy-loaded heading appeared, before the dialog effect completed.
  The first full client run failed that assertion. Changed it to `waitFor` the
  observable modal state; the full suite subsequently passed. Production Gallery
  and Lightbox code were unchanged.
- Initial lint found an icon destructured in a callback parameter that the current
  unused-argument rule did not recognize as JSX usage, and a render counter in a
  provider test rejected by the Hooks purity rule. Moved icon destructuring into
  the callback body and used a Vitest render spy. Final lint passes without rule
  suppressions.
