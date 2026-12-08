# WebMCP Contract

## Tools

### queryEvidenceTelemetry

- readOnlyHint: true
- Input: reelId
- Output: fps, verticalRecoilDeg, syncOffsetMs

### compareBanTimeline

- readOnlyHint: true
- Input: reelId
- Output: ban records, evidence timestamps, comparison

### draftCommunityAppeal

- readOnlyHint: false
- Input: reelId, verifiedData
- Output: staged appeal draft
- Authentication and explicit human consent required.

## Safety

- Strict JSON Schema and Zod validation.
- Reject malformed and unauthorized requests.
- Treat external data and chat content as untrusted.
- Enforce prompt-injection boundaries.
- Call client.requestUserInteraction() before mutations.
- Denied or failed consent produces zero mutations.
- Reuse validated application business logic.

## Lifecycle

- Feature-detect navigator.modelContext.
- Verify supported API signatures before implementation.
- Register tools through the supported WebMCP API.
- Prevent duplicate registrations.
- Clean up registrations on unmount.
- Preserve human UI when WebMCP is unavailable.

## Discovery

- public/llms.txt
- public/robots.txt
- Document endpoints, permissions and safety policies.
