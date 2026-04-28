/**
 * Skill discovery: scans known locations for installed skills.
 *
 * Resolution order (mirrors Codex conventions):
 *  1. Local project:  $CWD/.agents/skills/
 *  2. User global:    $HOME/.agents/skills/
 *
 * Each immediate subdirectory containing a SKILL.md is treated as a skill.
 */
import fs from "fs";
import path from "path";
import { parseSkill } from "../core/parser";
import { Skill } from "../core/types";

export function getSearchPaths(): string[] {
  return [
    path.join(process.cwd(), ".agents", "skills"),
    path.join(process.env.HOME || "~", ".agents", "skills"),
  ];
}

export function discoverSkills(extraPaths: string[] = []): Skill[] {
  const searchPaths = [...getSearchPaths(), ...extraPaths];
  const skills: Skill[] = [];
  const seen = new Set<string>();

  for (const searchPath of searchPaths) {
    if (!fs.existsSync(searchPath)) continue;

    const entries = fs.readdirSync(searchPath, { withFileTypes: true });

    for (const entry of entries) {
      if (!entry.isDirectory()) continue;
      const skillPath = path.join(searchPath, entry.name);
      if (seen.has(skillPath)) continue;

      const skillMd = path.join(skillPath, "SKILL.md");
      if (!fs.existsSync(skillMd)) continue;

      try {
        const skill = parseSkill(skillPath);
        skills.push(skill);
        seen.add(skillPath);
      } catch {
        // Skip malformed skills silently; surface with --verbose if needed
      }
    }
  }

  return skills;
}

export function findSkillById(id: string, extraPaths: string[] = []): Skill | undefined {
  return discoverSkills(extraPaths).find((s) => s.id === id);
}
