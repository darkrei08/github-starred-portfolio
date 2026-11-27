#!/usr/bin/env node

import { lstat, readFile, realpath, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { classifyRepository, safeDefinitions, safeMembership } from './classify-repository.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dataPath = path.join(root, 'data', 'starred-repositories.json');
const overridesPath = path.join(root, 'data', 'curation-overrides.json');
const definitionsPath = path.join(root, 'data', 'list-definitions.json');
const membershipPath = path.join(root, 'data', 'list-membership.json');
const outputPath = path.join(root, 'docs', 'starred-catalog.md');
const rootReal = await realpath(root);

function assertInsideRepository(filePath, label) {
  return realpath(filePath).then((resolved) => {
    if (resolved !== rootReal && !resolved.startsWith(`${rootReal}${path.sep}`)) throw new Error(`${label} resolves outside the repository`);
    return resolved;
  });
}

const outputParent = await assertInsideRepository(path.dirname(outputPath), 'catalog output directory');
try {
  if ((await lstat(outputPath)).isSymbolicLink()) throw new Error('catalog output must not be a symlink');
} catch (error) {
  if (error.code !== 'ENOENT') throw error;
}

const dataReal = await assertInsideRepository(dataPath, 'starred snapshot');
const overridesReal = await assertInsideRepository(overridesPath, 'curation overrides');
const definitionsReal = await assertInsideRepository(definitionsPath, 'list definitions');
const membershipReal = await assertInsideRepository(membershipPath, 'list membership');

async function readJsonOr(file, fallback) {
  try {
    return JSON.parse(await readFile(file, 'utf8'));
  } catch {
    return fallback;
  }
}

const repositories = await readJsonOr(dataReal, null);
const overrides = await readJsonOr(overridesReal, {});
const definitions = safeDefinitions(await readJsonOr(definitionsReal, { version: 1, lists: [] }));
const membership = safeMembership(await readJsonOr(membershipReal, { version: 1, assignments: {} }));
if (!Array.isArray(repositories)) throw new Error('starred-repositories.json must contain an array');

function markdownCell(value) {
  return String(value ?? '—').replaceAll('|', '\\|').replaceAll(/\s+/g, ' ').trim();
}

function compareText(left, right) {
  return left < right ? -1 : left > right ? 1 : 0;
}

const classified = repositories
  .map((repo) => {
    const classification = classifyRepository(repo, definitions, membership, overrides[repo.full_name] ?? {});
    return {
      repo,
      category: classification.list_name ?? 'Needs review',
      function: classification.function ?? 'Unclassified',
      audience: classification.audience.join(', '),
      macroTopic: classification.macro_topic ?? 'Needs review',
    };
  })
  .sort((a, b) => compareText(a.macroTopic, b.macroTopic) || compareText(a.category, b.category) || compareText(a.function, b.function) || compareText(a.repo.full_name, b.repo.full_name));

const byMacro = new Map();
for (const item of classified) {
  if (!byMacro.has(item.macroTopic)) byMacro.set(item.macroTopic, []);
  byMacro.get(item.macroTopic).push(item);
}

const lines = [
  '# Starred repository catalog',
  '',
  `Snapshot: \`data/starred-repositories.json\` (${repositories.length} repositories).`,
  'Classification is deterministic and can be corrected per repository in `data/curation-overrides.json`.',
  '',
  '## Navigation',
  '',
  ...[...byMacro.keys()].map((macro) => `- [${macro}](#${macro.toLowerCase().replaceAll(/[^a-z0-9]+/g, '-')})`),
  '',
];

for (const [macro, items] of byMacro) {
  lines.push(`## ${macro}`, '', `_${items.length} repositories_`, '');
  const byCategory = new Map();
  for (const item of items) {
    if (!byCategory.has(item.category)) byCategory.set(item.category, []);
    byCategory.get(item.category).push(item);
  }
  for (const [category, categoryItems] of byCategory) {
    lines.push(`### ${category}`, '', '| Repository | Function | Audience | Language | Stars | Description |', '| --- | --- | --- | --- | ---: | --- |');
    for (const { repo, function: repositoryFunction, audience } of categoryItems) {
      lines.push(`| [${markdownCell(repo.full_name)}](${repo.html_url}) | ${markdownCell(repositoryFunction)} | ${markdownCell(audience)} | ${markdownCell(repo.language)} | ${Number(repo.stargazers_count ?? 0).toLocaleString('en-US')} | ${markdownCell(repo.description)} |`);
    }
    lines.push('');
  }
}

await writeFile(outputPath, `${lines.join('\n').trimEnd()}\n`, { flag: 'w' });
console.log(`Wrote ${outputPath} with ${repositories.length} repositories in ${byMacro.size} macro topics.`);
