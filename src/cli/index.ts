#!/usr/bin/env node
/**
 * cli/index.ts
 * ─────────────────────────────────────────────────────────────────────────────
 * Entry point for the `skills` CLI.
 *
 * COMMANDS:
 *   skills list                         — discover all installed skills
 *   skills install <path> [--scope]     — install from a local folder
 *   skills uninstall <id> [--scope]     — remove an installed skill
 *   skills info <id>                    — print full metadata + instructions
 *   skills run <id> <script> [args...]  — execute a skill script
 *
 * ESSAY LINK: The CLI is the developer-facing interface to the centralized
 * skill platform described in the essay. `list` enables discovery, `install`
 * enables distribution, `run` demonstrates bounded execution, and `info`
 * exposes the full SKILL.md instructions so agents (and developers) understand
 * exactly what a skill does before running it — transparency as governance.
 * ─────────────────────────────────────────────────────────────────────────────
 */
import { Command } from "commander";
import chalk from "chalk";
import path from "path";
import { discoverSkills, findSkillById } from "../discovery";
import { installSkill, uninstallSkill } from "../install";
import { executeSkill } from "../execution";

const program = new Command();

program
  .name("skills")
  .description("Local skill manager for AI coding agents (Codex-compatible)")
  .version("1.0.0");

// ── LIST ─────────────────────────────────────────────────────────────────────
program
  .command("list")
  .description("List all discovered skills (local scope first, then user-global)")
  .action(() => {
    const skills = discoverSkills();

    if (!skills.length) {
      console.log(chalk.yellow("No skills found."));
      console.log(chalk.dim("Install one with:  skills install ./skills/knowledge-retrieval"));
      return;
    }

    console.log(chalk.bold("\n  ID                             VERSION  RISK      DESCRIPTION"));
    console.log(chalk.dim("  " + "─".repeat(90)));

    for (const s of skills) {
      const risk = s.metadata.risk ?? "low";
      // Risk tiers are colour-coded so reviewers can see blast-radius at a glance
      const riskLabel =
        risk === "high"   ? chalk.red(`[${risk}]`) :
        risk === "medium" ? chalk.yellow(`[${risk}]`) :
                            chalk.green(`[${risk}]`);

      const id      = s.id.padEnd(32);
      const version = (s.metadata.version ?? "1.0.0").padEnd(9);
      const desc    = s.metadata.description.slice(0, 60);

      console.log(`  ${chalk.bold(id)} ${chalk.dim(version)} ${riskLabel.padEnd(14)} ${desc}`);
    }
    console.log();
  });

// ── INSTALL ───────────────────────────────────────────────────────────────────
program
  .command("install <sourcePath>")
  .description("Install a skill from a local folder into .agents/skills/")
  .option("--scope <scope>", "Where to install: local (project) or user (global)", "local")
  .option("--force", "Overwrite if already installed", false)
  .action((sourcePath: string, opts: { scope: "user" | "local"; force: boolean }) => {
    try {
      const resolved = path.resolve(sourcePath);
      const installedAt = installSkill(resolved, { scope: opts.scope, force: opts.force });
      console.log(chalk.green(`✔ Skill installed → ${installedAt}`));
    } catch (e: any) {
      console.error(chalk.red(`✘ Install failed: ${e.message}`));
      process.exit(1);
    }
  });

// ── UNINSTALL ─────────────────────────────────────────────────────────────────
program
  .command("uninstall <id>")
  .description("Remove an installed skill by ID")
  .option("--scope <scope>", "Scope to remove from: local or user", "local")
  .action((id: string, opts: { scope: "user" | "local" }) => {
    try {
      uninstallSkill(id, opts.scope);
      console.log(chalk.green(`✔ '${id}' removed from ${opts.scope} scope.`));
    } catch (e: any) {
      console.error(chalk.red(`✘ Uninstall failed: ${e.message}`));
      process.exit(1);
    }
  });

// ── INFO ──────────────────────────────────────────────────────────────────────
program
  .command("info <id>")
  .description("Show full metadata and SKILL.md instructions for a skill")
  .action((id: string) => {
    const skill = findSkillById(id);
    if (!skill) {
      console.error(chalk.red(`Skill '${id}' not found. Run 'skills list' to see installed skills.`));
      process.exit(1);
    }

    // Full transparency: show everything the agent sees before deciding to use the skill
    console.log(chalk.bold("\n── Metadata ────────────────────────────────────────────────────"));
    console.log(`  ID           ${chalk.cyan(skill.id)}`);
    console.log(`  Name         ${skill.metadata.name}`);
    console.log(`  Version      ${skill.metadata.version ?? "1.0.0"}`);
    console.log(`  Author       ${skill.metadata.author ?? "—"}`);
    console.log(`  Risk         ${skill.metadata.risk ?? "low"}`);
    console.log(`  Tags         ${(skill.metadata.tags ?? []).join(", ") || "—"}`);
    console.log(`  Scripts      ${skill.hasScripts ? chalk.green("yes") : chalk.dim("no")}`);
    console.log(`  References   ${skill.hasReferences ? chalk.green("yes") : chalk.dim("no")}`);
    console.log(`  Path         ${chalk.dim(skill.path)}`);
    console.log(chalk.bold("\n── Instructions (SKILL.md body) ────────────────────────────────"));
    console.log(skill.instructions);
    console.log();
  });

// ── RUN ───────────────────────────────────────────────────────────────────────
program
  .command("run <id> <script> [args...]")
  .description("Execute a script inside a skill's scripts/ directory")
  .action((id: string, script: string, args: string[]) => {
    const skill = findSkillById(id);
    if (!skill) {
      console.error(chalk.red(`Skill '${id}' not found. Run 'skills list' to see installed skills.`));
      process.exit(1);
    }

    console.log(chalk.dim(`Running ${id}/${script}...\n`));
    const result = executeSkill(skill, script, args);

    if (result.success) {
      console.log(result.output);
      console.log(chalk.dim(`\nCompleted in ${result.durationMs}ms`));
    } else {
      console.error(chalk.red(`✘ Execution failed: ${result.error}`));
      process.exit(1);
    }
  });

program.parse(process.argv);
