/**
 * Core type definitions for the skill system.
 * A Skill is a folder-based package compatible with OpenAI Codex conventions.
 */

export interface SkillMetadata {
  /** Display name of the skill (max 100 chars, single line) */
  name: string;
  /** Short description used for discovery and routing (max 500 chars, single line) */
  description: string;
  /** Semantic version */
  version?: string;
  /** Skill author or owning team */
  author?: string;
  /** Tags for filtering and categorization */
  tags?: string[];
  /** Risk tier: low | medium | high */
  risk?: "low" | "medium" | "high";
}

export interface Skill {
  /** Unique identifier derived from the folder name */
  id: string;
  /** Resolved absolute path to the skill folder */
  path: string;
  /** Parsed metadata from SKILL.md frontmatter */
  metadata: SkillMetadata;
  /** Full body content of SKILL.md (instructions) */
  instructions: string;
  /** Whether a scripts/ directory exists */
  hasScripts: boolean;
  /** Whether a references/ directory exists */
  hasReferences: boolean;
}

export interface InstallOptions {
  /** Target scope: user-global or local project */
  scope: "user" | "local";
  /** Override existing skill if already installed */
  force?: boolean;
}

export interface ExecutionResult {
  skillId: string;
  success: boolean;
  output?: string;
  error?: string;
  durationMs: number;
}
