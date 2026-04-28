# skill-registry

A local skill manager for AI coding agents, compatible with OpenAI Codex folder-based skills (`SKILL.md` + `scripts/` + `references/`).

## Setup

```bash
npm install
npm run build
npm link        # makes `skills` available as a global CLI
```

## Usage

```bash
# Discover all installed skills
skills list

# Install a skill into the current project
skills install ./skills/knowledge-retrieval
skills install ./skills/code-reviewer

# Inspect a skill's metadata and instructions
skills info knowledge-retrieval

# Run a skill script
skills run knowledge-retrieval search.js "IAM policy aws"
skills run code-reviewer lint-check.js ./src/cli/index.ts

# Remove a skill
skills uninstall knowledge-retrieval

# Install user-globally (persists across projects)
skills install ./skills/knowledge-retrieval --scope user
```

## Skill Structure

Every skill is a folder containing at minimum a `SKILL.md` file:

```
my-skill/
├── SKILL.md          # Required — YAML frontmatter (name, description, risk) + markdown instructions
├── scripts/          # Optional — executable Node.js scripts invoked via `skills run`
├── references/       # Optional — .md / .txt documents searched at runtime
└── assets/           # Optional — templates, prompts, and static resources
```

### SKILL.md frontmatter fields

| Field         | Required | Type                        | Description                              |
|---------------|----------|-----------------------------|------------------------------------------|
| `name`        | ✔        | string                      | Display name (max 100 chars)             |
| `description` | ✔        | string                      | One-line summary used for discovery      |
| `version`     |          | string (semver)             | Defaults to `1.0.0`                      |
| `author`      |          | string                      | Owning team or individual                |
| `tags`        |          | string[]                    | Used for filtering                       |
| `risk`        |          | `low` \| `medium` \| `high` | Governance tier — defaults to `low`      |

## Discovery Paths

Skills are resolved in this order (local shadows global):

| Scope  | Path                         |
|--------|------------------------------|
| local  | `$CWD/.agents/skills/<id>/`  |
| user   | `$HOME/.agents/skills/<id>/` |

## Included Skills

| ID                    | Description                                                | Risk |
|-----------------------|------------------------------------------------------------|------|
| `knowledge-retrieval` | Keyword search over local reference documents              | low  |
| `code-reviewer`       | Static analysis for security, quality, and compliance      | low  |

## Trade-offs and Limitations

- **Keyword search** in `knowledge-retrieval` is fast and zero-dependency. Replace `scripts/search.js` with an embeddings call for semantic retrieval — the CLI interface stays identical.
- **Regex lint** in `code-reviewer` covers common patterns. Not a substitute for ESLint or Semgrep. Extend by adding entries to the `CHECKS` array in `lint-check.js`.
- **`risk: high` skills are blocked from execution** by design. This is the governance gate — a production system would route these through a human-approval workflow.
- **No remote registry** in this version. A production extension would add `skills install <name>@<version>` fetching from a central S3-backed or npm-style registry.
