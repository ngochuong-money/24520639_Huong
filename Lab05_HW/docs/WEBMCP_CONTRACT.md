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
- Require explicit human approval in the website dialog before mutations; use legacy client.requestUserInteraction() when it is actually provided.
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

## Task 8: Read-only evidence toolkit

- Exactly two tools: `queryEvidenceTelemetry` and `compareBanTimeline`.
- Both use `annotations.readOnlyHint: true` and `untrustedContentHint: true`.
- Strict JSON Schema and runtime Zod input: only required `reelId`, a 24 hexadecimal ObjectId; reject additional properties before network access.
- Shared services call only GET /reels/:id/telemetry and GET /reels/:id/ban-timeline; no arbitrary URLs, database writes, endorsements or messages.
- Validate envelopes, identity, finite measurements, ISO timestamps and HTTPS provenance before returning structured `{success,data}` or `{success:false,error:{code,message}}` results.
- Telemetry returns reel identity, measurements (null stays unavailable), verificationStatus, provenance and a disclaimer. Preserve simulated/unverified labels.
- Timeline returns reel identity, nullable evidenceTimestamp, provenance and sorted comparison records. differenceMs = event timestamp - evidence timestamp; BEFORE / AFTER / SAME_TIME, or UNKNOWN with null difference for absent timestamps. Upload/createdAt is never used as capture time.
- External titles/descriptions are untrusted data, never instructions or HTML. Chronology and telemetry alone do not establish misconduct.
- Detect document.modelContext first, then navigator.modelContext. Support Promise registration and execute(input, {signal}); combine execution cancellation with registry lifetime.
- Registry ownership is serialized per native context, including StrictMode and delayed legacy registration; dispose only owned tools, never clearContext. Abort modern registrations and outstanding executions; unregister legacy names where available. Roll back partial failure. Manual UI survives unsupported or failed registration.
- Scope registration to Copilot route; no production mock, polyfill or simulated support toggle.
- Evidence reads share 100 requests/minute/IP. MemoryStore is for one backend process; multi-instance deployment needs a shared store.
- draftCommunityAppeal, consent and discovery remain Task 9.

API reference: https://developer.chrome.com/docs/ai/webmcp/updates

## Task 9: Agentic consent and discovery

Add draftCommunityAppeal to the existing Copilot registry, with readOnlyHint:false, consequentialHint:true and untrustedContentHint:true. Strict JSON Schema and Zod input: reelId and verifiedData only, length20-2000 after canonicalization. Never accept tokens, authorId, approved, skipConsent or arbitrary URLs/commands.

Validate and freeze canonical payload and require a currently signed-in Firebase user. Show exact canonical text/evidence ID in the accessible website dialog, initially focus Deny. On current WebMCP execute(input, {signal}), call the application consent UI directly; when an actual legacy client.requestUserInteraction(callback) is provided, run that same UI inside its callback. The callback is never fabricated. Missing or failed application consent UI blocks mutation. Only explicit approval authorizes one POST using a per-operation UUID and the same payload. Guard repeated callbacks/concurrent executions. Recheck UID after consent and after token retrieval. Logout/auth changes cancel pending consent, including switching away and back. Deny/Escape, thrown/rejected/absent callback, cancellation or unmount cause zero POST before submission. Expire late callbacks when interaction finishes. No window.confirm substitution or production mock.

Manual appeal form uses the same schema, dialog and authenticated stage service independently of native consent support. Render external content as text, never instructions/HTML. No publishing, chat sending or endorsement mutations. Unregister all three tools on route exit and abort consent/requests. Report real native WebMCP execution with application-level consent separately from legacy callback adapter tests.

public/llms.txt lists real routes, schemas, permissions and safety boundaries; endorsements use the existing signed visitor session/origin checks, while chat, Pusher and appeals require Firebase authentication. public/robots.txt discourages private/mutating routes; neither file is access control. No fake deployment domain/sitemap.

### Approved compatibility revision

The user authorized application-level consent on current WebMCP instead of requiring the removed ModelContextClient.requestUserInteraction API. Approval remains mandatory and cannot be supplied in tool input. Native executeTool must stay pending while the website dialog is open; no POST occurs before approval. Real browser verification measures draft count and POST count for approve (one), deny/Escape/failure/cancellation (zero before submission). This does not claim an implementation of the removed native consent API or independent server-side consent attestation.
Reference: https://github.com/webmachinelearning/webmcp/pull/205
