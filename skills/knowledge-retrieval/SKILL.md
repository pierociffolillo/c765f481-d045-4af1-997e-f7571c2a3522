---
name: knowledge-retrieval
description: Retrieves relevant knowledge from local documentation. Use when the agent needs to look up internal standards, architecture decisions, runbooks, or coding guidelines before generating output.
version: 1.0.0
author: platform-team
tags: [knowledge, retrieval, search, documentation, aws]
risk: low
---

## Purpose

Ground agent output in curated internal documentation before generating code or answering architecture questions.
This skill is the implementation of the **centralized knowledge layer** concept: agents should never guess organisation-specific
conventions — they should retrieve them.

## When to Use

- Before suggesting an IAM policy, fetch the org's IAM standards.
- Before scaffolding a new service, fetch the landing-zone conventions.
- Before answering "how do we tag resources?", retrieve the tagging policy doc.

## Workflow

1. Identify the topic or query from the current task.
2. Run `scripts/search.js <query terms>` — it scans the `references/` directory and ranks documents by relevance.
3. Read the highest-ranked document.
4. Summarise the relevant sections and include them as grounding context in your response.
5. Always cite the source document so the developer knows where the answer came from.

## Constraints

- Only reads files inside `references/`. It cannot access external URLs or the wider filesystem.
- Matching is keyword-based (frequency scoring). For semantic similarity, replace `search.js` with an embeddings call.
- If no match is found, state that clearly — do not hallucinate an answer.
- Do not modify reference files. This skill is read-only.

## Extending

Add `.md` or `.txt` files to `references/` to expand the knowledge base.
In a production setup, `references/` would be populated automatically from an approved knowledge pipeline
(e.g., synced from Confluence, AWS Well-Architected reviews, or internal ADR repositories).
