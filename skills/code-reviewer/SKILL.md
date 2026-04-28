---
name: code-reviewer
description: Reviews a code file for quality, security, and compliance issues. Use before raising a pull request or merging agent-generated code. Returns structured findings by severity.
version: 1.0.0
author: platform-team
tags: [review, quality, security, governance, compliance]
risk: low
---

## Purpose

Provide structured, consistent code review feedback so that agent-generated code meets the same standards
as human-authored code before it enters a review or production pipeline.

This skill is the implementation of the **governance layer** from the essay: all agent output that touches
code should pass through a review gate before being promoted. This skill is that gate at the local level.

## Review Dimensions

1. **Security** — Hardcoded secrets, injection risks, overly broad IAM permissions.
2. **Quality**  — Console statements left in, unresolved TODOs, TypeScript `any` overuse.
3. **Compliance** — Naming conventions, approved patterns, documentation requirements.

## Workflow

1. Accept a file path as input.
2. Run `scripts/lint-check.js <filepath>` — it scans the file and reports findings.
3. Group findings by severity: CRITICAL → WARNING → INFO.
4. For each finding, provide an actionable suggestion (not just a description of the problem).
5. Never auto-apply fixes. This skill reports and suggests — humans (or a separate agent) apply changes.

## Output Format

```
SEVERITY   | LINE | ISSUE                          | SUGGESTION
CRITICAL   | L12  | Hardcoded secret detected      | Move to AWS Secrets Manager
WARNING    | L45  | console.log left in production  | Replace with structured logger
INFO       | L78  | TypeScript 'any' type used      | Replace with explicit interface
```

## Constraints

- Read-only. It never modifies the file it reviews.
- High-severity findings (CRITICAL) should block the PR until resolved.
- INFO findings are advisory — they should not block merges.
- This is a baseline check, not a substitute for ESLint, Semgrep, or Snyk.

## Extending

Add new pattern checks to `scripts/lint-check.js`. Each check needs:
  - A regex pattern
  - A severity level (CRITICAL | WARNING | INFO)
  - A short issue description
  - An actionable suggestion
