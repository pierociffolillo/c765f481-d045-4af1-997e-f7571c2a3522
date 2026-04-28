/**
 * install/index.ts
 * ─────────────────────────────────────────────────────────────────────────────
 * Installs or removes skills from the local filesystem.
 *
 * ESSAY LINK: This module is the "skill distribution" layer described in the
 * essay. A skill is validated before installation (parseSkill throws on bad
 * SKILL.md), so the catalog is always structurally sound — mirroring the
 * "approval gate before publishing" governance principle.
 *
 * DESIGN DECISION — two scopes:
 *   - "local"  → project-scoped (.agents/skills/ in CWD). Committed to VCS,
 *                shared with the whole team. Use for project-specific agents.
 *   - "user"   → global (~/.agents/skills/). Persistent across projects.
 *                Use for personal productivity skills.
 *
 * TRADE-OFF: No remote registry in this implementation. A production version
 * would add `installFromRegistry(id, version)` fetching from a central store
 * (e.g., an S3 bucket or internal npm-like registry). The local-copy approach
 * here keeps the demo zero-dependency and offline-first.
 * ─────────────────────────────────────────────────────────────────────────────
 */
import fs from "fs";
import path from "path";
import { InstallOptions } from "../core/types";
import { parseSkill } from "../core/parser";

/**
 * Resolves the installation base directory for a given scope.
 */
function getInstallBase(scope: "user" | "local"): string {
  return scope === "user"
    ? path.join(process.env.HOME || "~", ".agents", "skills")
    : path.join(process.cwd(), ".agents", "skills");
}

/**
 * Installs a skill from a source directory.
 * Validates the skill structure first, then copies it to the target scope.
 *
 * @param sourcePath  Absolute path to the skill folder (must contain SKILL.md)
 * @param options     Scope ("user" | "local") and optional force flag
 * @returns           The resolved installation path
 * @throws            If SKILL.md is missing/invalid, or skill exists without --force
 */
export function installSkill(sourcePath: string, options: InstallOptions): string {
  // Validate before copying — fail fast, never install broken skills
  const skill = parseSkill(sourcePath);

  const base = getInstallBase(options.scope);
  const targetPath = path.join(base, skill.id);

  if (fs.existsSync(targetPath) && !options.force) {
    throw new Error(
      `Skill '${skill.id}' already installed at ${targetPath}.\n` +
      `Use --force to overwrite.`
    );
  }

  // Ensure the skills directory exists before copying
  fs.mkdirSync(base, { recursive: true });
  fs.cpSync(sourcePath, targetPath, { recursive: true });

  return targetPath;
}

/**
 * Removes an installed skill by ID from a given scope.
 *
 * @param id     Skill folder name (same as skill.id)
 * @param scope  "user" or "local"
 * @throws       If the skill is not found in the given scope
 */
export function uninstallSkill(id: string, scope: "user" | "local"): void {
  const targetPath = path.join(getInstallBase(scope), id);

  if (!fs.existsSync(targetPath)) {
    throw new Error(`Skill '${id}' not found in ${scope} scope at ${targetPath}.`);
  }

  fs.rmSync(targetPath, { recursive: true, force: true });
}
