import type { ReviewEvidence } from "./review.schemas.js";

export function compareEvidence(head: ReviewEvidence, base?: ReviewEvidence): string[] {
  if (!base) return ["Baseline unavailable. Regression comparison unavailable."];
  const findings: string[] = [];
  for (const route of head.routes) {
    const previous = base.routes.find(item => item.route === route.route);
    if (!previous) { findings.push(route.route + " baseline unavailable."); continue; }
    for (const violation of route.accessibilityViolations) {
      const old = previous.accessibilityViolations.find(item => item.id === violation.id)?.count ?? 0;
      if (violation.count > old) findings.push(route.route + " accessibility " + violation.id + ": " + old + " -> " + violation.count);
    }
    for (const metric of ["consoleErrorCount","failedRequestCount","horizontalOverflow"] as const) {
      if (route[metric] > previous[metric]) findings.push(route.route + " " + metric + ": " + previous[metric] + " -> " + route[metric]);
    }
    for (const metric of ["lcpMs","cls","inpMs"] as const) {
      const before = previous.performance[metric]; const after = route.performance[metric];
      if (before === null || after === null) findings.push(route.route + " " + metric + " NOT MEASURED");
      else if (after > before) findings.push(route.route + " " + metric + " observed increase: " + before + " -> " + after);
    }
  }
  return findings.length ? findings : ["No increase observed in comparable evidence."];
}
