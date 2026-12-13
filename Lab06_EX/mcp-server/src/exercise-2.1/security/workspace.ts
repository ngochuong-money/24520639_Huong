import { lstat, readdir, readFile, realpath } from "node:fs/promises";

import path from "node:path";

import { fileURLToPath } from "node:url";

import type { AuditInput } from "../schemas/audit.schema.js";

const moduleDirectory = path.dirname(fileURLToPath(import.meta.url));

// src|dist/exercise-2.1/security -> Lab06_EX. Fixed: the agent cannot pick a root.
const workspaceRoot = path.resolve(moduleDirectory, "../../../..");

const MAX_FILE_SIZE = 512 * 1024;
const MAX_FILES = 2000;

const allowedExtensions = new Set([".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs", ".html", ".css"]);

// Test folders hold synthetic defects; scanning them would report fixtures as real issues.
const excludedDirectories = new Set([
  "node_modules",
  ".git",
  "dist",
  "build",
  "coverage",
  ".firebase",
  ".vite",
  "playwright-report",
  "test-results",
  "tests",
  "__tests__",
  "fixtures",
]);

export interface WorkspaceFile {
  relativePath: string;
  source: string;
}

export function isInsideWorkspace(root: string, target: string): boolean {
  const relative = path.relative(root, target);

  return (
    relative === "" ||
    (relative !== ".." && !relative.startsWith(`..${path.sep}`) && !path.isAbsolute(relative))
  );
}

function isAllowedFile(name: string): boolean {
  if (name.startsWith(".") || /\.test\.|\.spec\./i.test(name)) {
    return false;
  }

  return allowedExtensions.has(path.extname(name).toLowerCase());
}

export async function collectWorkspaceFiles(directory: AuditInput["directory"]): Promise<WorkspaceFile[]> {
  const root = await realpath(workspaceRoot);

  const requested = path.resolve(root, directory);

  if (!isInsideWorkspace(root, requested)) {
    throw new Error("Workspace access denied.");
  }

  const start = await realpath(requested);

  if (!isInsideWorkspace(root, start)) {
    throw new Error("Workspace access denied.");
  }

  const files: WorkspaceFile[] = [];

  async function walk(current: string): Promise<void> {
    const entries = await readdir(current, { withFileTypes: true });

    entries.sort((a, b) => a.name.localeCompare(b.name));

    for (const entry of entries) {
      const fullPath = path.join(current, entry.name);

      // Dotfiles cover .env, .git and similar private files.
      if (entry.isSymbolicLink() || entry.name.startsWith(".")) {
        continue;
      }

      if (entry.isDirectory()) {
        if (excludedDirectories.has(entry.name)) {
          continue;
        }

        const resolved = await realpath(fullPath);

        if (isInsideWorkspace(root, resolved)) {
          await walk(resolved);
        }

        continue;
      }

      if (!entry.isFile() || !isAllowedFile(entry.name)) {
        continue;
      }

      const metadata = await lstat(fullPath);

      if (!metadata.isFile() || metadata.isSymbolicLink() || metadata.size > MAX_FILE_SIZE) {
        continue;
      }

      const resolved = await realpath(fullPath);

      if (!isInsideWorkspace(root, resolved)) {
        continue;
      }

      if (files.length >= MAX_FILES) {
        throw new Error("Workspace scan limit exceeded.");
      }

      files.push({
        relativePath: path.relative(root, resolved).split(path.sep).join("/"),
        source: await readFile(resolved, "utf8"),
      });
    }
  }

  await walk(start);

  return files;
}
