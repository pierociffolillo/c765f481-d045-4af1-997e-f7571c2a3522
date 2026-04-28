#!/usr/bin/env node
/**
 * lint-check.js — Static pattern analysis for common code quality issues.
 *
 * ESSAY LINK: This script is the practical implementation of the "governance"
 * principle from the essay. Rather than relying on developers to manually catch
 * security anti-patterns in agent-generated code, this skill runs a structured
 * sweep and surfaces issues by severity before the code is merged.
 *
 * HOW IT WORKS:
 *   1. Reads the target file line by line
 *   2. Tests each line against a set of configurable regex checks
 *   3. Reports findings in a structured table: SEVERITY | LINE | ISSUE | FIX
 *
 * TRADE-OFF: Regex pattern matching is fast and transparent but surface-level.
 *   False positives are possible (e.g., 'any' in a comment). A production
 *   version would use an AST parser (ts-morph, ESTree) for precise analysis.
 *   The interface is intentionally simple so the agent can parse output easily.
 *
 * Usage:
 *   node lint-check.js <filepath>
 *   node lint-check.js ./src/index.ts
 */
const fs   = require("fs");
const path = require("path");

const filePath = process.argv[2];

if (!filePath) {
  console.error("Usage: lint-check.js <filepath>");
  process.exit(1);
}

if (!fs.existsSync(filePath)) {
  console.error(`File not found: ${filePath}`);
  process.exit(1);
}

const content = fs.readFileSync(filePath, "utf-8");
const lines   = content.split("\n");

// ── Configurable check registry ───────────────────────────────────────────────
// Each check: { pattern, severity, issue, suggestion }
// Add new checks here — the rest of the script handles them automatically.
const CHECKS = [
  {
    pattern:    /(password|secret|api_key|access_key)\s*[:=]\s*['"][^'"]{4,}['"]/i,
    severity:   "CRITICAL",
    issue:      "Possible hardcoded credential",
    suggestion: "Move to AWS Secrets Manager or environment variable via Parameter Store",
  },
  {
    pattern:    /(['"`])(?:sk-|ghp_|AKIA)[A-Za-z0-9+/]{10,}/,
    severity:   "CRITICAL",
    issue:      "Possible API key or AWS access key in source",
    suggestion: "Revoke immediately and rotate. Store in AWS Secrets Manager",
  },
  {
    pattern:    /console\.(log|warn|error|debug)\(/,
    severity:   "WARNING",
    issue:      "console statement left in code",
    suggestion: "Replace with a structured logger (e.g., pino, winston) or remove",
  },
  {
    pattern:    /\b(TODO|FIXME|HACK|XXX)\b/,
    severity:   "WARNING",
    issue:      "Unresolved TODO/FIXME/HACK comment",
    suggestion: "Resolve before merging, or create a tracked issue and reference it",
  },
  {
    pattern:    /:\s*any(\s|,|>|;|\))/,
    severity:   "INFO",
    issue:      "TypeScript 'any' type — reduces type safety",
    suggestion: "Replace with an explicit interface, union, or 'unknown' with narrowing",
  },
  {
    pattern:    /eval\s*\(/,
    severity:   "CRITICAL",
    issue:      "eval() usage detected — injection risk",
    suggestion: "Remove eval(). Use JSON.parse() or a safe alternative",
  },
  {
    pattern:    /require\(['"`]fs['"`]\)/,
    severity:   "INFO",
    issue:      "Direct fs module usage",
    suggestion: "Ensure file access is scoped within expected directories to prevent path traversal",
  },
];
// ─────────────────────────────────────────────────────────────────────────────

const findings = [];

lines.forEach((line, i) => {
  // Skip blank lines and pure comments for less noise
  const trimmed = line.trim();
  if (!trimmed || trimmed.startsWith("//") || trimmed.startsWith("*")) return;

  for (const check of CHECKS) {
    if (check.pattern.test(line)) {
      findings.push({
        severity:   check.severity,
        line:       i + 1,
        issue:      check.issue,
        suggestion: check.suggestion,
      });
    }
  }
});

// ── Output ────────────────────────────────────────────────────────────────────
const fileName = path.basename(filePath);

if (!findings.length) {
  console.log(`✔ No issues detected in ${fileName}`);
  process.exit(0);
}

// Sort: CRITICAL first, then WARNING, then INFO
const ORDER = { CRITICAL: 0, WARNING: 1, INFO: 2 };
findings.sort((a, b) => ORDER[a.severity] - ORDER[b.severity]);

const criticals = findings.filter(f => f.severity === "CRITICAL").length;
const warnings  = findings.filter(f => f.severity === "WARNING").length;
const infos     = findings.filter(f => f.severity === "INFO").length;

console.log(`Code review: ${fileName}`);
console.log(`${findings.length} finding(s) — ${criticals} CRITICAL, ${warnings} WARNING, ${infos} INFO\n`);
console.log(`${"SEVERITY".padEnd(12)} ${"LINE".padEnd(6)} ${"ISSUE".padEnd(40)} SUGGESTION`);
console.log("─".repeat(110));

findings.forEach(f => {
  const sev  = f.severity.padEnd(12);
  const line = `L${f.line}`.padEnd(6);
  const issue = f.issue.padEnd(40);
  console.log(`${sev} ${line} ${issue} ${f.suggestion}`);
});

// Exit with error code if any CRITICALs found — useful in CI pipelines
if (criticals > 0) process.exit(1);
