#!/usr/bin/env node

import { lstat, readFile, realpath, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dataPath = path.join(root, 'data', 'starred-repositories.json');
const overridesPath = path.join(root, 'data', 'curation-overrides.json');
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
const repositories = JSON.parse(await readFile(dataReal, 'utf8'));
const overrides = JSON.parse(await readFile(overridesReal, 'utf8'));
if (!Array.isArray(repositories)) throw new Error('starred-repositories.json must contain an array');

const rules = {
  agent: /\b(agent|assistant|copilot|autonomous|llm|chatbot|crew|swarm|mcp)\b/i,
  skill: /\b(skill|skills|prompt|workflow|wayfinder)\b/i,
  framework: /\b(framework|sdk|runtime|react|vue|svelte|next\.js|django|laravel|rails|astro)\b/i,
  security: /\b(security|privacy|auth|credential|malware|firewall|vpn|tailscale|crowdsec)\b/i,
  infrastructure: /\b(infra|docker|kubernetes|k8s|cloudflare|terraform|ansible|proxy|server|stack|deploy)\b/i,
  data: /\b(data|database|etl|research|search|vector|knowledge|analytics|scrap|crawl)\b/i,
  mobile: /\b(android|ios|mobile|swift|flutter|react native|chromecast)\b/i,
  reference: /\b(awesome|list|catalog|collection|resources|roadmap|book|papers)\b/i,
  cli: /\b(cli|terminal|shell|command[- ]line)\b/i,
  library: /\b(lib|library|utils?|toolkit|extension|plugin)\b/i,
};

function textFor(repo) {
  return [repo.full_name, repo.description, repo.language, ...(repo.topics ?? [])]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();
}

function firstMatch(text, entries) {
  return entries.find(([, pattern]) => pattern.test(text))?.[0];
}

function classify(repo) {
  const override = overrides[repo.full_name] ?? {};
  const text = textFor(repo);
  const category = override.category ?? firstMatch(text, [
    ['AI agents', rules.agent],
    ['Skills', rules.skill],
    ['Frameworks', rules.framework],
    ['Security', rules.security],
    ['Infrastructure', rules.infrastructure],
    ['Data and research', rules.data],
    ['Mobile and desktop', rules.mobile],
    ['Reference and curation', rules.reference],
    ['Developer tools', rules.cli],
    ['Libraries', rules.library],
  ]) ?? 'Applications and projects';
  const type = override.type ?? firstMatch(text, [
    ['Collection', rules.reference],
    ['Agent', rules.agent],
    ['Skill', rules.skill],
    ['Framework', rules.framework],
    ['CLI', rules.cli],
    ['Service', rules.infrastructure],
    ['Library', rules.library],
  ]) ?? 'Application';
  const macroTopic = override.macro_topic ?? firstMatch(text, [
    ['AI and automation', rules.agent],
    ['Developer experience', rules.skill],
    ['Web development', rules.framework],
    ['Cloud and infrastructure', rules.infrastructure],
    ['Data and research', rules.data],
    ['Security and privacy', rules.security],
    ['Mobile and desktop', rules.mobile],
    ['Reference and curation', rules.reference],
  ]) ?? 'Software and projects';
  return { category, type, macroTopic };
}

function markdownCell(value) {
  return String(value ?? '—').replaceAll('|', '\\|').replaceAll(/\s+/g, ' ').trim();
}

function compareText(left, right) {
  return left < right ? -1 : left > right ? 1 : 0;
}

const classified = repositories
  .map((repo) => ({ repo, ...classify(repo) }))
  .sort((a, b) => compareText(a.macroTopic, b.macroTopic) || compareText(a.category, b.category) || compareText(a.type, b.type) || compareText(a.repo.full_name, b.repo.full_name));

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
    lines.push(`### ${category}`, '', '| Repository | Type | Language | Stars | Description |', '| --- | --- | --- | ---: | --- |');
    for (const { repo, type } of categoryItems) {
      lines.push(`| [${markdownCell(repo.full_name)}](${repo.html_url}) | ${markdownCell(type)} | ${markdownCell(repo.language)} | ${Number(repo.stargazers_count ?? 0).toLocaleString('en-US')} | ${markdownCell(repo.description)} |`);
    }
    lines.push('');
  }
}

await writeFile(outputPath, `${lines.join('\n').trimEnd()}\n`, { flag: 'w' });
console.log(`Wrote ${outputPath} with ${repositories.length} repositories in ${byMacro.size} macro topics.`);
