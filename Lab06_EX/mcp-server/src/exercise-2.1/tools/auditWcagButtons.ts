// TypeScript 7 (native) has no JS compiler API; typescript6 is an npm alias of typescript@6.
import ts from "typescript6";

import type { AuditFinding, AuditInput, AuditOutput } from "../schemas/audit.schema.js";

import { collectWorkspaceFiles } from "../security/workspace.js";

import { buildAuditOutput } from "../utils/toolResult.js";

type JsxOpening = ts.JsxOpeningElement | ts.JsxSelfClosingElement;

const NON_SEMANTIC_TAGS = new Set(["div", "span", "li", "p"]);

function getAttribute(node: JsxOpening, name: string): ts.JsxAttribute | undefined {
  return node.attributes.properties.find(
    (property): property is ts.JsxAttribute => ts.isJsxAttribute(property) && property.name.getText() === name
  );
}

function hasSpreadAttributes(node: JsxOpening): boolean {
  return node.attributes.properties.some((property) => ts.isJsxSpreadAttribute(property));
}

function isNonEmptyLiteral(expression: ts.Expression): boolean | null {
  if (ts.isStringLiteral(expression) || ts.isNoSubstitutionTemplateLiteral(expression)) {
    return Boolean(expression.text.trim());
  }

  return null;
}

function hasAttributeValue(node: JsxOpening, name: string): boolean {
  const initializer = getAttribute(node, name)?.initializer;

  if (!initializer) {
    return false;
  }

  if (ts.isStringLiteral(initializer)) {
    return Boolean(initializer.text.trim());
  }

  if (ts.isJsxExpression(initializer)) {
    if (!initializer.expression) {
      return false;
    }

    // Dynamic values cannot be resolved statically; assume they provide a value.
    return isNonEmptyLiteral(initializer.expression) ?? true;
  }

  return true;
}

function hasTextContent(node: ts.JsxElement): boolean {
  return node.children.some((child) => {
    if (ts.isJsxText(child)) {
      return Boolean(child.getText().trim());
    }

    if (ts.isJsxExpression(child)) {
      return child.expression ? (isNonEmptyLiteral(child.expression) ?? true) : false;
    }

    if (ts.isJsxElement(child)) {
      return hasTextContent(child);
    }

    return false;
  });
}

export function scanButtonSource(file: string, source: string): AuditFinding[] {
  const findings: AuditFinding[] = [];

  const sourceFile = ts.createSourceFile(
    file,
    source,
    ts.ScriptTarget.Latest,
    true,
    file.endsWith(".tsx") ? ts.ScriptKind.TSX : ts.ScriptKind.JSX
  );

  function addFinding(node: ts.Node, rule: string, message: string) {
    const { line } = sourceFile.getLineAndCharacterOfPosition(node.getStart(sourceFile));

    findings.push({
      file,
      line: line + 1,
      rule,
      severity: "warning",
      message,
      evidence: "[SOURCE OMITTED]",
    });
  }

  function inspectOpening(node: JsxOpening) {
    const tagName = node.tagName.getText(sourceFile);

    if (getAttribute(node, "onClick") && NON_SEMANTIC_TAGS.has(tagName)) {
      addFinding(node, "non-semantic-click", "Prefer a semantic button for interactive actions.");
    }

    // Spread props may supply type or a label, which static analysis cannot see.
    if (tagName !== "button" || hasSpreadAttributes(node)) {
      return;
    }

    if (!getAttribute(node, "type")) {
      addFinding(
        node,
        "missing-button-type",
        "Declare button type explicitly to avoid unintended form submission."
      );
    }

    const labelled = hasAttributeValue(node, "aria-label") || hasAttributeValue(node, "aria-labelledby");

    const visibleText = ts.isJsxElement(node.parent) && hasTextContent(node.parent);

    if (!labelled && !visibleText) {
      addFinding(node, "missing-accessible-name", "Button may not have an accessible name.");
    }
  }

  function visit(node: ts.Node) {
    if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
      inspectOpening(node);
    }

    ts.forEachChild(node, visit);
  }

  visit(sourceFile);

  return findings;
}

export async function auditWcagButtons(input: AuditInput): Promise<AuditOutput> {
  const files = await collectWorkspaceFiles(input.directory);

  const jsxFiles = files.filter((file) => /\.(tsx|jsx)$/i.test(file.relativePath));

  const findings = jsxFiles.flatMap((file) => scanButtonSource(file.relativePath, file.source));

  return buildAuditOutput("audit_wcag_buttons", input, jsxFiles.length, findings, "Button accessibility audit completed.");
}
