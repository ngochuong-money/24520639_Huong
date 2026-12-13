import type { AuditFinding, AuditInput, AuditOutput } from "../schemas/audit.schema.js";

import { collectWorkspaceFiles } from "../security/workspace.js";

import { buildAuditOutput } from "../utils/toolResult.js";

const secretAssignment =
  /\b(?:[A-Z0-9_]*(?:SECRET|PASSWORD|PRIVATE_KEY|ACCESS_TOKEN|SECRET_ACCESS_KEY)[A-Z0-9_]*|apiSecret|privateKey|clientSecret|accessToken|password)\b\s*[:=]\s*["'`]([^"'`\r\n]+)["'`]/i;

const privateKeyPattern = /-----BEGIN (?:RSA |EC |OPENSSH |ENCRYPTED )?PRIVATE KEY-----/;

// VITE_* values are bundled into the browser, so secrets must never use that prefix.
const exposedViteSecret = /\bVITE_[A-Z0-9_]*(?:SECRET|PRIVATE_KEY|PASSWORD|ACCESS_TOKEN)[A-Z0-9_]*\b/;

const placeholderPattern = /^(?:your[_-]|example[_-]|placeholder|changeme|replace[_-]|<)/i;

export function scanEnvSource(file: string, source: string): AuditFinding[] {
  const findings: AuditFinding[] = [];

  source.split(/\r?\n/).forEach((line, index) => {
    const addFinding = (rule: string, message: string) => {
      findings.push({
        file,
        line: index + 1,
        rule,
        severity: "error",
        message,
        evidence: "[REDACTED]",
      });
    };

    if (privateKeyPattern.test(line)) {
      addFinding("private-key-marker", "Potential private key embedded in source.");
      return;
    }

    if (exposedViteSecret.test(line)) {
      addFinding("client-exposed-secret", "Sensitive VITE environment variable may be exposed to the browser.");
      return;
    }

    const value = line.match(secretAssignment)?.[1];

    if (value && !placeholderPattern.test(value)) {
      addFinding("hardcoded-secret", "Potential hardcoded credential.");
    }
  });

  return findings;
}

export async function checkEnvLeaks(input: AuditInput): Promise<AuditOutput> {
  const files = await collectWorkspaceFiles(input.directory);

  const findings = files.flatMap((file) => scanEnvSource(file.relativePath, file.source));

  return buildAuditOutput("check_env_leaks", input, files.length, findings, "Environment leak audit completed.");
}
