#!/usr/bin/env node
/**
 * search.js — Keyword search over the skill's references/ directory.
 *
 * ESSAY LINK: This script is the runtime implementation of the "knowledge
 * access" layer. Agents call this before generating output so their responses
 * are grounded in approved organisational documentation, not hallucination.
 *
 * HOW IT WORKS:
 *   1. Reads every .md and .txt file in references/
 *   2. Counts occurrences of each query term per file (term frequency scoring)
 *   3. Returns the top 3 matches with scores, sorted by relevance
 *
 * TRADE-OFF: Term frequency is fast and transparent but not semantic.
 *   Replace this with an OpenAI embeddings call + cosine similarity for
 *   production-grade retrieval. The interface (stdin args → stdout results)
 *   stays the same — only the scoring logic changes.
 *
 * Usage:
 *   node search.js <query terms...>
 *   node search.js "IAM policy aws"
 *   node search.js vpc cidr design
 */
const fs   = require("fs");
const path = require("path");

const query = process.argv.slice(2).join(" ").toLowerCase().trim();

if (!query) {
  console.error("Usage: search.js <query terms>");
  console.error("Example: search.js IAM policy aws");
  process.exit(1);
}

// References live alongside this script, one level up
const refsDir = path.join(__dirname, "..", "references");

if (!fs.existsSync(refsDir)) {
  console.log("No references/ directory found. Add .md or .txt files to enable search.");
  process.exit(0);
}

const files = fs.readdirSync(refsDir).filter(f => f.endsWith(".md") || f.endsWith(".txt"));

if (!files.length) {
  console.log("references/ is empty. Add documents to enable knowledge retrieval.");
  process.exit(0);
}

const terms = query.split(/\s+/).filter(Boolean);

// Score each file by counting how many times each query term appears
const results = files.map(file => {
  const content = fs.readFileSync(path.join(refsDir, file), "utf-8").toLowerCase();
  const score   = terms.reduce((acc, term) => acc + (content.split(term).length - 1), 0);
  return { file, score };
})
.filter(r => r.score > 0)
.sort((a, b) => b.score - a.score);

if (!results.length) {
  console.log(`No matches found for: "${query}"`);
  console.log(`Available documents: ${files.join(", ")}`);
} else {
  console.log(`Knowledge retrieval results for: "${query}"\n`);
  results.slice(0, 3).forEach((r, i) => {
    const fullPath = path.join(refsDir, r.file);
    const preview  = fs.readFileSync(fullPath, "utf-8").split("\n").slice(0, 3).join(" ").slice(0, 120);
    console.log(`  ${i + 1}. [score: ${r.score}] ${r.file}`);
    console.log(`     ${preview}...\n`);
  });
}
