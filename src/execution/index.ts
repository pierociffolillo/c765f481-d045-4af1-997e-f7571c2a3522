/**
 * execution/index.ts
 * ─────────────────────────────────────────────────────────────────────────────
 * Executes named scripts within a skill's scripts/ directory.
 *
 * ESSAY LINK: This module embodies the "bounded execution" governance principle
 * from the essay. Scripts run with the skill folder as their working directory
 * (cwd = skill.path), so they cannot easily reach outside their own context.
 * In a production system this would be replaced with a sandboxed container
 * or AWS Lambda invocation per risk tier.
 *
 * DESIGN DECISION — named scripts over a single entrypoint:
 *   Each skill can expose multiple scripts (e.g., search.js, summarise.js).
 *   The agent selects the right script based on intent described in SKILL.md.
 *   This is more composable than a single run() method and mirrors how Codex
 *   reads SKILL.md to decide what to call.
 *
 * TRADE-OFF: execSync is synchronous — fine for CLI use, blocking for a server.
 *   A production version would use execFile with a Promise wrapper and a
 *   configurable timeout per risk tier (low: 10s, medium: 60s, high: requires
 *   human approval before execution starts).
 * ─────────────────────────────────────────────────────────────────────────────
 */
import path from "path";
import fs from "fs";
import { execSync } from "child_process";
import { Skill, ExecutionResult } from "../core/types";

/** Maximum execution time per script in milliseconds (configurable per risk tier) */
const TIMEOUT_MS: Record<string, number> = {
  low: 10_000,
  medium: 60_000,
  high: 0, // 0 = not allowed without explicit approval (future gate)
};

/**
 * Executes a named script inside a skill's scripts/ directory.
 *
 * @param skill       The resolved Skill object (must have hasScripts = true)
 * @param scriptName  Filename inside scripts/ (e.g., "search.js")
 * @param args        Additional CLI arguments passed to the script
 * @returns           ExecutionResult with output, success flag, and duration
 */
export function executeSkill(
  skill: Skill,
  scriptName: string,
  args: string[] = []
): ExecutionResult {
  const start = Date.now();

  // Guard: skill must have a scripts/ directory
  if (!skill.hasScripts) {
    return {
      skillId: skill.id,
      success: false,
      error: `Skill '${skill.id}' has no scripts/ directory. Add scripts to enable execution.`,
      durationMs: Date.now() - start,
    };
  }

  const scriptPath = path.join(skill.path, "scripts", scriptName);

  // Guard: the named script must exist
  if (!fs.existsSync(scriptPath)) {
    return {
      skillId: skill.id,
      success: false,
      error: `Script '${scriptName}' not found in ${skill.id}/scripts/.\nAvailable: ${listScripts(skill)}`,
      durationMs: Date.now() - start,
    };
  }

  // Guard: high-risk skills require explicit approval (not implemented here — future gate)
  const risk = skill.metadata.risk ?? "low";
  if (risk === "high") {
    return {
      skillId: skill.id,
      success: false,
      error: `Skill '${skill.id}' is marked risk=high. Execution requires human approval.`,
      durationMs: Date.now() - start,
    };
  }

  try {
    const output = execSync(`node "${scriptPath}" ${args.map(a => `"${a}"`).join(" ")}`, {
      encoding: "utf-8",
      cwd: skill.path,             // Scope execution to the skill's own folder
      timeout: TIMEOUT_MS[risk],   // Enforce per-risk timeout
    });

    return {
      skillId: skill.id,
      success: true,
      output: output.trim(),
      durationMs: Date.now() - start,
    };
  } catch (e: any) {
    return {
      skillId: skill.id,
      success: false,
      error: e.stderr?.trim() || e.message,
      durationMs: Date.now() - start,
    };
  }
}

/** Helper: list available script filenames in a skill */
function listScripts(skill: Skill): string {
  const scriptsDir = path.join(skill.path, "scripts");
  if (!fs.existsSync(scriptsDir)) return "none";
  return fs.readdirSync(scriptsDir).join(", ") || "none";
}
