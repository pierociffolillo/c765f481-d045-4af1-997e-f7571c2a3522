/**
 * Parses a skill directory into a typed Skill object.
 * Reads SKILL.md frontmatter for metadata and the body for instructions.
 */
import fs from "fs";
import path from "path";
import matter from "gray-matter";
import { Skill, SkillMetadata } from "./types";

export function parseSkill(skillPath: string): Skill {
  const skillMdPath = path.join(skillPath, "SKILL.md");

  if (!fs.existsSync(skillMdPath)) {
    throw new Error(`No SKILL.md found at: ${skillMdPath}`);
  }

  const raw = fs.readFileSync(skillMdPath, "utf-8");
  const { data, content } = matter(raw);

  const metadata = data as SkillMetadata;

  if (!metadata.name || typeof metadata.name !== "string") {
    throw new Error(`SKILL.md at ${skillPath} is missing a required 'name' field`);
  }
  if (!metadata.description || typeof metadata.description !== "string") {
    throw new Error(`SKILL.md at ${skillPath} is missing a required 'description' field`);
  }

  return {
    id: path.basename(skillPath),
    path: skillPath,
    metadata,
    instructions: content.trim(),
    hasScripts: fs.existsSync(path.join(skillPath, "scripts")),
    hasReferences: fs.existsSync(path.join(skillPath, "references")),
  };
}
