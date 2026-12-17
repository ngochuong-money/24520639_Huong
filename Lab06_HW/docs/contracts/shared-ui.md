# Shared UI, Routing & State Contract

## Routing

- Both storylines must use one shared application shell.
- Navigation must support direct URLs and browser history.
- Active navigation links must be identifiable.
- Invalid routes must render an accessible 404 page.
- Dynamic dossier identifiers must be validated.

## State

- Use Split Context for shared UI state and dispatch.
- Use a deterministic and immutable reducer.
- Keep transient component state local.
- Derive theme and navigation presentation from current state.
- Persist the selected theme preference locally.
- Cancel obsolete HTTP requests using AbortController.

## UI Components

- Button.
- Card.
- Native Dialog.
- Loading State.
- Empty State.
- Error State.
- Page Header.

## Accessibility

- Semantic HTML and landmarks.
- Skip-to-content navigation.
- Keyboard-accessible navigation and dialogs.
- Visible focus indicators.
- Accessible form labels and validation errors.
- Minimum 44x44 CSS pixel interactive targets.
- Minimum required text contrast of 4.5:1.
- Reduced-motion support.
- No unintended horizontal overflow.

## Responsive Layout

- Mobile: 375px.
- Tablet: 768px.
- Desktop: 1440px.
- Desktop sidebar and mobile navigation drawer.

## Scope

- Establish reusable application infrastructure.
- Do not fabricate business data or provider integrations.
- Unimplemented business features must display honest empty states.
- Authentication and business mutations belong to later tasks.
