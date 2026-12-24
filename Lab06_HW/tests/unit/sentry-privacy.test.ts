import { describe, expect, it } from "vitest";
import { sanitizeErrorEvent, sanitizeRoute, sanitizeTransaction } from "../../apps/web/src/config/sentry.js";

const origin = "https://example.test";
const secret = "synthetic-secret-value";
const release = "a".repeat(40);

describe("Sentry privacy", () => {
  it("normalizes routes and removes query parameters and identifiers", () => {
    expect(sanitizeRoute(origin + "/justice?token=" + secret, origin)).toBe("/justice");
    expect(sanitizeRoute("/dossier/" + "a".repeat(24), origin)).toBe("/dossier/:id");
    expect(sanitizeRoute("https://other.example/path", origin)).toBe("/external");
  });

  it("keeps release and sanitized stack frames without sensitive payloads", () => {
    const result = sanitizeErrorEvent({
      type: undefined, release, environment:"staging", message:secret,
      user:{email:secret}, request:{url:origin+"?token="+secret,data:secret},
      extra:{data:secret}, breadcrumbs:[{message:secret}],
      exception:{values:[{value:secret,stacktrace:{frames:[{filename:origin+"/assets/index-abc.js?token="+secret,vars:{token:secret},context_line:secret,lineno:4}]}}]},
    }, origin);
    expect(JSON.stringify(result)).not.toContain(secret);
    expect(result.release).toBe(release);
    expect(result.exception?.values?.[0]?.stacktrace?.frames?.[0]?.filename).toBe("/assets/index-abc.js");
  });

  it("retains measured vitals with no request or child-span contents", () => {
    const result = sanitizeTransaction({type:"transaction",transaction:"/football?token="+secret,
      release, environment:"production", user:{email:secret}, extra:{token:secret},
      measurements:{lcp:{value:856,unit:"millisecond"},inp:{value:56,unit:"millisecond"},cls:{value:0,unit:"none"}},
      spans:[],
    }, origin);
    expect(JSON.stringify(result)).not.toContain(secret);
    expect(result.transaction).toBe("/football");
    expect(result.measurements?.inp?.value).toBe(56);
  });
});

it("keeps Sentry disabled when DSN is blank", async () => {
  const Sentry = await import("@sentry/react");
  expect(Sentry.getClient()?.getOptions().dsn || undefined).toBeUndefined();
});

it("serializes an actual SDK envelope with the privacy filter", async () => {
  const Sentry = await import("@sentry/react");
  const envelopes: unknown[] = [];
  Sentry.init({
    dsn: "https://synthetic@example.test/1",
    defaultIntegrations: false,
    transport: () => ({
      send: async envelope => { envelopes.push(envelope); return {statusCode:200}; },
      flush: async () => true,
    }),
    beforeSend: event => sanitizeErrorEvent(event, origin),
  });
  try {
    Sentry.captureException(new Error(secret), {extra:{token:secret},user:{email:secret}});
    expect(await Sentry.flush(5000)).toBe(true);
    expect(envelopes.length).toBeGreaterThan(0);
    const serialized=JSON.stringify(envelopes);
    expect(serialized).toContain("Application exception");
    expect(serialized).not.toContain(secret);
  } finally {await Sentry.close(5000);}
});
