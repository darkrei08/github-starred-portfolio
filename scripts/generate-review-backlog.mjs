#!/usr/bin/env node

import { readFile, realpath, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { classifyRepository, safeDefinitions, safeMembership } from './classify-repository.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const rootReal = await realpath(root);
const files = {
  snapshot: path.join(root, 'data', 'starred-repositories.json'),
  definitions: path.join(root, 'data', 'list-definitions.json'),
  membership: path.join(root, 'data', 'list-membership.json'),
  overrides: path.join(root, 'data', 'curation-overrides.json'),
  output: path.join(root, 'docs', 'curation-backlog.md'),
  evidence: path.join(root, 'docs', 'classification-evidence.md'),
};

async function readJson(file, fallback) {
  try {
    const resolved = await realpath(file);
    if (resolved !== rootReal && !resolved.startsWith(`${rootReal}${path.sep}`)) throw new Error(`${file} resolves outside the repository`);
    return JSON.parse(await readFile(resolved, 'utf8'));
  } catch (error) {
    if (error.code === 'ENOENT') return fallback;
    throw error;
  }
}

const [repositories, rawDefinitions, rawMembership, overrides] = await Promise.all([
  readJson(files.snapshot, []),
  readJson(files.definitions, { version: 1, lists: [] }),
  readJson(files.membership, { version: 1, assignments: {} }),
  readJson(files.overrides, {}),
]);
if (!Array.isArray(repositories) || !overrides || typeof overrides !== 'object' || Array.isArray(overrides)) {
  throw new Error('Classification inputs are malformed; no backlog was written.');
}
const definitions = safeDefinitions(rawDefinitions);
const membership = safeMembership(rawMembership);
const rows = repositories.map((repository) => classifyRepository(
  repository,
  definitions,
  membership,
  overrides[repository.full_name] ?? {},
));
const review = rows.filter(({ status }) => status === 'needs_review')
  .sort((left, right) => left.repository.localeCompare(right.repository));
const assigned = rows.filter(({ status }) => status !== 'needs_review');

function cell(value) {
  return String(value ?? '—').replaceAll('|', '\\|').replaceAll(/\s+/g, ' ').trim();
}

const lines = [
  '# Curation backlog',
  '',
  'Generated from `data/starred-repositories.json` by `node scripts/generate-review-backlog.mjs`. Do not edit by hand.',
  '',
  `Snapshot repositories: ${repositories.length}. Assigned to at least one list: ${assigned.length}. Needs review: ${review.length}.`,
  '',
  'A row stays in review when no configured signal reaches the evidence threshold. Add a human decision to `data/curation-overrides.json` using `list_id` or `list_ids`, or add evidence-backed signals to `data/list-definitions.json`.',
  '',
  '## Needs review',
  '',
  '| Repository | Reason | Candidate lists | Evidence |',
  '| --- | --- | --- | --- |',
];
for (const row of review) {
  const candidates = (row.alternatives ?? []).map(({ list_name, score, matched_signals }) => `${list_name} (${score}: ${matched_signals.join(', ')})`).join('; ');
  const evidence = (row.evidence ?? []).map(({ keyword, fields }) => `${keyword}@${fields.join('/')}`).join('; ');
  lines.push(`| ${cell(row.repository)} | ${cell(row.reason)} | ${cell(candidates)} | ${cell(evidence)} |`);
}
lines.push('', '## Multi-list assignments', '');
const multi = assigned.filter(({ list_ids }) => list_ids.length > 1).sort((left, right) => left.repository.localeCompare(right.repository));
lines.push(`Repositories assigned to more than one list: ${multi.length}.`, '');
lines.push('| Repository | Lists | Scoring evidence |', '| --- | --- | --- |');
for (const row of multi) {
  const lists = row.list_names.join(', ');
  const evidence = (row.list_evidence ?? []).map(({ list_name, score, signals }) => `${list_name}=${score}(${signals.map(({ keyword }) => keyword).join(',')})`).join('; ');
  lines.push(`| ${cell(row.repository)} | ${cell(lists)} | ${cell(evidence)} |`);
}
lines.push('');

const evidenceCounts = new Map(definitions.lists.map((definition) => [definition.id, { name: definition.name, repositories: 0, signalScore: 0, keywords: new Map() }]));
for (const row of assigned) {
  for (const item of row.list_evidence ?? []) {
    const aggregate = evidenceCounts.get(item.list_id);
    if (!aggregate) continue;
    aggregate.repositories += 1;
    aggregate.signalScore += item.score;
    for (const { keyword, weight } of item.signals) aggregate.keywords.set(keyword, (aggregate.keywords.get(keyword) ?? 0) + weight);
  }
}
const evidenceLines = [
  '# Classification evidence',
  '',
  `Generated from \`data/starred-repositories.json\` by \`node scripts/generate-review-backlog.mjs\`. Snapshot: ${repositories.length} repositories; assigned: ${assigned.length}; needs review: ${review.length}.`,
  '',
  'This is deterministic evidence from repository name, description, language, and topics. It is not a claim about README content or runtime behavior.',
  '',
  '## List evidence',
  '',
  '| List | Repositories | Signal score | Strongest signals |',
  '| --- | ---: | ---: | --- |',
];
for (const [id, aggregate] of evidenceCounts) {
  const strongest = [...aggregate.keywords.entries()].sort((left, right) => right[1] - left[1] || left[0].localeCompare(right[0])).slice(0, 8).map(([keyword, weight]) => `${keyword} (${weight})`).join(', ');
  evidenceLines.push(`| ${cell(aggregate.name)} (${cell(id)}) | ${aggregate.repositories} | ${aggregate.signalScore} | ${cell(strongest)} |`);
}
evidenceLines.push(
  '',
  '## List order',
  '',
  '| # | List | ID | Purpose |',
  '| ---: | --- | --- | --- |',
);
const orderedDefinitions = [...definitions.lists].sort((left, right) => (left.order ?? 99) - (right.order ?? 99) || left.id.localeCompare(right.id));
for (const definition of orderedDefinitions) {
  evidenceLines.push(`| ${definition.order ?? 99} | ${cell(definition.name)} | ${cell(definition.id)} | ${cell(definition.purpose)} |`);
}
evidenceLines.push(
  '',
  '## Assignment evidence',
  '',
  '| Repository | Lists | Score and matched signals |',
  '| --- | --- | --- |',
);
for (const row of [...assigned].sort((left, right) => left.repository.localeCompare(right.repository))) {
  const lists = row.list_names.join(', ');
  const evidence = (row.list_evidence ?? []).map(({ list_name, score, signals }) => `${list_name}=${score}(${signals.map(({ keyword, weight }) => `${keyword}:${weight}`).join(',')})`).join('; ');
  evidenceLines.push(`| ${cell(row.repository)} | ${cell(lists)} | ${cell(evidence)} |`);
}
evidenceLines.push('');

const outputDirectoryReal = await realpath(path.dirname(files.output));
if (outputDirectoryReal !== rootReal && !outputDirectoryReal.startsWith(`${rootReal}${path.sep}`)) throw new Error('generated docs must stay inside the repository');
await writeFile(files.output, `${lines.join('\n')}\n`);
await writeFile(files.evidence, `${evidenceLines.join('\n')}\n`);
console.log(`Wrote ${files.output}: ${review.length} needs review, ${multi.length} multi-list.`);
console.log(`Wrote ${files.evidence}: ${assigned.length} classified repositories.`);
