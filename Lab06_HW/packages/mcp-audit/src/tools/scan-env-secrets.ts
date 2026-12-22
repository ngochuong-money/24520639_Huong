import path from "node:path";
import { readdir, lstat, realpath } from "node:fs/promises";
import ts from "typescript";

import * as z from "zod/v4";

import {
  scanInputSchema,
  secretFindingSchema,
} from "../schemas.js";

import {
  allowedRoots, isInside,
  readSafeFile,
} from "../security/filesystem.js";

type Finding = z.infer<
  typeof secretFindingSchema
>;

type Scope = z.infer<
  typeof scanInputSchema
>["scope"];

const MAX_FILES = 2000;
const MAX_FINDINGS = 500;

const secretName =
  /(?:secret|password|private.?key|access.?token|api.?key|database.?url|mongodb.?uri)/i;

const publicFirebaseNames =
  /^VITE_FIREBASE_(API_KEY|AUTH_DOMAIN|PROJECT_ID|STORAGE_BUCKET|MESSAGING_SENDER_ID|APP_ID)$/;

const regexRules = [
  {
    name: "PRIVATE_KEY",
    pattern: /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/g,
  },
  {
    name: "AWS_ACCESS_KEY",
    pattern: /\b(?:AKIA|ASIA)[A-Z0-9]{16}\b/g,
  },
  {
    name: "GITHUB_TOKEN",
    pattern: /\b(?:ghp_|github_pat_)[a-zA-Z0-9_]{20,}\b/g,
  },
  {
    name: "DATABASE_CREDENTIALS",
    pattern: /(?:mongodb(?:\+srv)?|postgres(?:ql)?):\/\/[^:\s]+:[^@\s]+@/g,
  },
];

function isPlaceholder(value: string) {
  return (
    value.length === 0 ||
    /^(?:your[_-]|example|placeholder|changeme|<|\$\{)/i
      .test(value)
  );
}

export function scanSource(
  file: string,
  source: string,
): Finding[] {
  const findings: Finding[] = [];

  const frontend = file.startsWith(
    "apps/web/src/",
  );

  function add(
    line: number,
    rule: string,
    severity: "HIGH" | "MEDIUM",
  ) {
    findings.push({
      file,
      line,
      rule,
      severity,
      evidence: "[REDACTED]",
    });
  }

  const ast = ts.createSourceFile(
    file,
    source,
    ts.ScriptTarget.Latest,
    true,
  );

  function visit(node: ts.Node) {
    if (
      ts.isVariableDeclaration(node) ||
      ts.isPropertyAssignment(node)
    ) {
      const name = node.name.getText(ast)
        .replace(/^["']|["']$/g, "");

      const value = node.initializer;

      if (
        secretName.test(name) &&
        value &&
        (
          ts.isStringLiteral(value) ||
          ts.isNoSubstitutionTemplateLiteral(value)
        ) &&
        !isPlaceholder(value.text) &&
        !publicFirebaseNames.test(name)
      ) {
        const line =
          ast.getLineAndCharacterOfPosition(
            node.getStart(ast),
          ).line + 1;

        add(
          line,
          "HARDCODED_CREDENTIAL",
          "HIGH",
        );
      }
    }

    if (
      frontend &&
      ts.isPropertyAccessExpression(node)
    ) {
      const name = node.name.text;
      const expression =
        node.expression.getText(ast);

      if (
        expression === "import.meta.env" &&
        name.startsWith("VITE_") &&
        secretName.test(name) &&
        !publicFirebaseNames.test(name)
      ) {
        const line =
          ast.getLineAndCharacterOfPosition(
            node.getStart(ast),
          ).line + 1;

        add(
          line,
          "CLIENT_EXPOSED_SECRET",
          "HIGH",
        );
      }
    }

    ts.forEachChild(node, visit);
  }

  visit(ast);

  for (const rule of regexRules) {
    for (
      const match of source.matchAll(rule.pattern)
    ) {
      const line =
        source.slice(0, match.index)
          .split("\n").length;

      add(line, rule.name, "HIGH");
    }
  }

  return [
    ...new Map(
      findings.map(finding => [
        `${finding.file}:${finding.line}:${finding.rule}`,
        finding,
      ]),
    ).values(),
  ];
}

export async function scanEnvSecrets(
  root: string,
  scope: Scope,
  signal?: AbortSignal,
) {
  const scopes =
    scope === "all"
      ? [...allowedRoots]
      : scope === "frontend"
        ? ["apps/web/src"]
        : scope === "backend"
          ? ["apps/api/src"]
          : ["packages/shared/src"];

  const findings: Finding[] = [];

  let scannedFiles = 0;
  let truncated = false;

  async function walk(directory: string) {
    signal?.throwIfAborted();
    const canonical = await realpath(root);
    let current = canonical;
    for (const segment of directory.split("/")) {
      current = path.join(current, segment);
      const info = await lstat(current).catch(() => undefined);
      if (!info?.isDirectory() || info.isSymbolicLink()) return;
    }
    if (!isInside(canonical, await realpath(current))) return;

    const entries = await readdir(
      path.join(root, directory),
      { withFileTypes: true },
    );

    for (const entry of entries) {
      signal?.throwIfAborted();
      if (
        scannedFiles >= MAX_FILES ||
        findings.length >= MAX_FINDINGS
      ) {
        truncated = true;
        return;
      }

      if (
        entry.name.startsWith(".") ||
        entry.isSymbolicLink() ||
        [
          "node_modules",
          "dist",
          "generated",
          "coverage",
        ].includes(entry.name)
      ) {
        continue;
      }

      const relative =
        `${directory}/${entry.name}`;

      if (entry.isDirectory()) {
        await walk(relative);
        continue;
      }

      if (
        !entry.isFile() ||
        !/\.(ts|tsx|js|jsx|json)$/
          .test(entry.name)
      ) {
        continue;
      }

      const source = await readSafeFile(root, relative).catch(() => undefined);
      if (!source) { truncated = true; continue; }
      const { content } = source;

      scannedFiles++;

      const detected = scanSource(
        relative,
        content,
      );

      if (
        findings.length + detected.length >
        MAX_FINDINGS
      ) {
        truncated = true;
      }

      findings.push(
        ...detected.slice(
          0,
          MAX_FINDINGS - findings.length,
        ),
      );
    }
  }

  for (const directory of scopes) {
    await walk(directory);
  }

  return {
    scannedFiles,
    findings,
    truncated,
  };
}
