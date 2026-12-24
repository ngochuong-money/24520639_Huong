/// <reference types="vite/client" />
import * as Sentry from "@sentry/react";
import { z } from "zod";

type TransactionEvent = Parameters<NonNullable<NonNullable<Parameters<typeof Sentry.init>[0]>["beforeSendTransaction"]>>[0];

const configSchema = z.object({
  dsn: z.string().startsWith("https://").pipe(z.url()),
  environment: z.enum(["development", "staging", "production"]),
  release: z.string().regex(/^[a-f0-9]{40}$/).optional(),
  tracesSampleRate: z.coerce.number().min(0).max(1),
});

const staticRoutes = new Set(["/", "/justice", "/justice/reels", "/justice/dossiers",
  "/football", "/football/matches", "/football/standings", "/football/reactions",
  "/login", "/register", "/profile", "/media", "/admin/audit"]);

export function sanitizeRoute(value: string, origin = window.location.origin) {
  try {
    const url = new URL(value, origin);
    if (url.origin !== origin) return "/external";
    if (staticRoutes.has(url.pathname)) return url.pathname;
    return /^\/dossier\/[a-f0-9]{24}$/i.test(url.pathname) ? "/dossier/:id" : "/other";
  } catch { return "/unknown"; }
}

export function sanitizeErrorEvent(event: Sentry.ErrorEvent, origin = window.location.origin): Sentry.ErrorEvent {
  const safe: Sentry.ErrorEvent = {
    type: undefined,
    ...(event.event_id ? { event_id: event.event_id } : {}),
    ...(event.timestamp ? { timestamp: event.timestamp } : {}),
    ...(event.release && /^[a-f0-9]{40}$/.test(event.release) ? { release: event.release } : {}),
    ...(event.environment ? { environment: event.environment } : {}),
    platform: "javascript",
    level: "error",
    message: "Application error",
    ...(event.transaction ? { transaction: sanitizeRoute(event.transaction, origin) } : {}),
  };
  const images = (event.debug_meta?.images ?? []).flatMap(image => {
    if (image.type !== "sourcemap" || !/^[a-f0-9-]{36}$/i.test(image.debug_id)) return [];
    const codeFile = image.code_file.split(/[?#]/)[0]?.match(/\/assets\/[a-zA-Z0-9_.-]+\.js$/)?.[0];
    return codeFile ? [{type:"sourcemap" as const,code_file:codeFile,debug_id:image.debug_id}] : [];
  });
  if (images.length) safe.debug_meta = { images };
  if (event.exception?.values) {
    safe.exception = { values: event.exception.values.map(exception => ({
      type: "Error",
      value: "Application exception",
      stacktrace: { frames: (exception.stacktrace?.frames ?? []).map(frame => {
        const filename = frame.filename?.split(/[?#]/)[0];
        const asset = filename?.match(/\/assets\/[a-zA-Z0-9_.-]+\.js$/)?.[0];
        return {
          filename: asset ?? "[redacted]",
          ...(frame.lineno !== undefined ? { lineno: frame.lineno } : {}),
          ...(frame.colno !== undefined ? { colno: frame.colno } : {}),
          in_app: true,
        };
      }) },
    })) };
  }
  return safe;
}

export function sanitizeTransaction(event: TransactionEvent, origin = window.location.origin): TransactionEvent {
  const trace = event.contexts?.trace;
  const measurements = Object.fromEntries(Object.entries(event.measurements ?? {}).filter(([name, value]) =>
    ["lcp", "inp", "cls", "fcp", "ttfb"].includes(name) && Number.isFinite(value.value)));
  return {
    type: "transaction",
    transaction: sanitizeRoute(event.transaction ?? "/unknown", origin),
    ...(event.event_id ? { event_id: event.event_id } : {}),
    ...(event.start_timestamp !== undefined ? { start_timestamp: event.start_timestamp } : {}),
    ...(event.timestamp !== undefined ? { timestamp: event.timestamp } : {}),
    ...(event.release && /^[a-f0-9]{40}$/.test(event.release) ? { release: event.release } : {}),
    ...(event.environment ? { environment: event.environment } : {}),
    ...(trace ? { contexts: { trace: { trace_id: trace.trace_id, span_id: trace.span_id, op: trace.op === "navigation" ? "navigation" : "pageload" } } } : {}),
    measurements,
    spans: [],
    platform: "javascript",
  };
}

const config = configSchema.safeParse({
  dsn: import.meta.env.VITE_SENTRY_DSN,
  environment: import.meta.env.VITE_SENTRY_ENVIRONMENT ?? "development",
  release: import.meta.env.VITE_SENTRY_RELEASE || undefined,
  tracesSampleRate: import.meta.env.VITE_SENTRY_TRACES_SAMPLE_RATE ?? (import.meta.env.VITE_SENTRY_ENVIRONMENT === "staging" ? 1 : 0.1),
});

if (import.meta.env.MODE !== "test" && config.success && config.data.environment !== "development") {
  Sentry.init({
    dsn: config.data.dsn,
    environment: config.data.environment,
    ...(config.data.release ? {release:config.data.release} : {}),
    integrations: defaults => [...defaults.filter(integration => integration.name !== "BrowserSession"), Sentry.browserTracingIntegration({
      shouldCreateSpanForRequest: () => false,
      beforeStartSpan: options => ({...options, name:sanitizeRoute(options.name)}),
    })],
    traceLifecycle: "static",
    tracesSampleRate: config.data.tracesSampleRate,
    sampleRate: 1,
    dataCollection: { userInfo:false, cookies:false, httpHeaders:false, httpBodies:[], urlQueryParams:false, frameContextLines:0 },
    tracePropagationTargets: [],
    replaysSessionSampleRate: 0,
    replaysOnErrorSampleRate: 0,

    beforeBreadcrumb: () => null,
    beforeSend: event => sanitizeErrorEvent(event),
    beforeSendTransaction: event => sanitizeTransaction(event),
  });
}
