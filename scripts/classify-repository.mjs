#!/usr/bin/env node

import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const snapshotPath = path.join(root, 'data', 'starred-repositories.json');
const definitionsPath = path.join(root, 'data', 'list-definitions.json');
const membershipPath = path.join(root, 'data', 'list-membership.json');
const overridesPath = path.join(root, 'data', 'curation-overrides.json');

const normalize = (value) => String(value ?? '').trim().toLocaleLowerCase('en-US');

function repositoryFields(repository) {
  return {
    name: normalize(repository.full_name),
    description: normalize(repository.description),
    language: normalize(repository.language),
    topics: normalize(Array.isArray(repository.topics) ? repository.topics.join(' ') : ''),
  };
}

function approvedAssignment(membership, fullName) {
  const assignment = membership?.assignments?.[fullName];
  if (typeof assignment === 'string') return assignment;
  return typeof assignment?.list_id === 'string' ? assignment.list_id : '';
}

function matchesKeyword(value, keyword) {
  const regexCharacters = new Set(['\\\\', '^', '$', '.', '*', '+', '?', '(', ')', '[', ']', '{', '}', '|']);
  const escaped = [...normalize(keyword)]
    .map((character) => regexCharacters.has(character) ? `\\\\${character}` : character)
    .join('')
    .replaceAll(/\\s+/g, '\\s+');
  try {
    return new RegExp(`(?:^|[^a-z0-9])${escaped}(?:$|[^a-z0-9])`, 'i').test(value);
  } catch {
    return false;
  }
}

function evidenceForSignal(fields, keyword) {
  return Object.entries(fields)
    .filter(([, value]) => matchesKeyword(value, keyword))
    .map(([field]) => field);
}

function confidenceFor(score, runnerUpScore) {
  if (score === 0) return 0;
  const base = Math.min(0.96, 0.5 + score * 0.1);
  return Math.max(0, Math.round((base - (score - runnerUpScore < 2 ? 0.12 : 0)) * 100) / 100);
}

export function classifyRepository(repository, definitions, membership = {}, override = {}) {
  const fields = repositoryFields(repository);
  const fullName = repository.full_name;
  const listDefinitions = Array.isArray(definitions?.lists)
    ? definitions.lists.filter((definition) => definition && typeof definition === 'object' && typeof definition.id === 'string' && typeof definition.name === 'string' && Array.isArray(definition.signals))
    : [];
  const approved = approvedAssignment(membership, fullName) || override.list_id || '';
  const approvedDefinition = listDefinitions.find((definition) => definition.id === approved);

  if (approvedDefinition) {
    return {
      repository: fullName,
      list_id: approvedDefinition.id,
      list_name: approvedDefinition.name,
      status: 'approved',
      confidence: 1,
      evidence: [{ source: approvedAssignment(membership, fullName) ? 'human membership' : 'curation override', list_id: approvedDefinition.id }],
      alternatives: [],
      reason: 'A human-approved assignment takes precedence over heuristic suggestions.',
    };
  }

  const ranked = listDefinitions.map((definition) => {
    const matches = definition.signals.flatMap((signal) => {
      const fieldsMatched = evidenceForSignal(fields, signal.keyword);
      return fieldsMatched.length > 0
        ? [{ keyword: signal.keyword, weight: signal.weight, fields: fieldsMatched }]
        : [];
    });
    const score = matches.reduce((total, match) => total + match.weight, 0);
    return { definition, score, matches };
  }).sort((left, right) => right.score - left.score || left.definition.id.localeCompare(right.definition.id));

  const best = ranked[0];
  const runnerUpScore = ranked[1]?.score ?? 0;
  const score = best?.score ?? 0;
  const confidence = confidenceFor(score, runnerUpScore);
  const needsReview = !best || score < 2 || score - runnerUpScore < 2;
  const alternatives = ranked
    .filter((item) => item.score > 0)
    .slice(0, 3)
    .map(({ definition, score: alternativeScore, matches }) => ({
      list_id: definition.id,
      list_name: definition.name,
      score: alternativeScore,
      matched_signals: matches.map(({ keyword }) => keyword),
    }));

  return {
    repository: fullName,
    list_id: needsReview ? null : best.definition.id,
    list_name: needsReview ? null : best.definition.name,
    status: needsReview ? 'needs_review' : 'suggested',
    confidence,
    evidence: best?.matches ?? [],
    alternatives,
    reason: !best || score === 0
      ? 'No configured signal matched. Read the repository README before assigning a list.'
      : needsReview
        ? 'Evidence is weak or overlaps with another list. A human or LLM review is required.'
        : 'The strongest configured signals support this list; verify the README before accepting it.',
  };
}

async function loadJson(file, fallback = null) {
  try {
    return JSON.parse(await readFile(file, 'utf8'));
  } catch {
    return fallback;
  }
}

export function safeMembership(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value) || value.version !== 1 || !value.assignments || typeof value.assignments !== 'object' || Array.isArray(value.assignments)) {
    return { version: 1, assignments: {} };
  }
  const entries = Object.entries(value.assignments);
  const valid = entries.every(([repository, assignment]) => (
    typeof repository === 'string' && repository
    && ((typeof assignment === 'string' && assignment)
      || (assignment && typeof assignment === 'object' && !Array.isArray(assignment)
        && Object.keys(assignment).length === 1
        && typeof assignment.list_id === 'string' && assignment.list_id))
  ));
  if (!valid) return { version: 1, assignments: {} };
  return { version: 1, assignments: Object.fromEntries(entries) };
}

export function safeDefinitions(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value) || value.version !== 1 || !Array.isArray(value.lists)) {
    return { version: 1, lists: [] };
  }
  const lists = value.lists.flatMap((definition) => {
    if (!definition || typeof definition !== 'object' || typeof definition.id !== 'string' || !definition.id || typeof definition.name !== 'string' || !definition.name || !Array.isArray(definition.signals)) return [];
    const signals = definition.signals.filter((signal) => (
      signal && typeof signal.keyword === 'string' && signal.keyword
      && Number.isFinite(signal.weight) && signal.weight > 0
    ));
    return signals.length ? [{ ...definition, signals }] : [];
  });
  return { version: 1, lists };
}

function printHelp() {
  console.log('Usage: node scripts/classify-repository.mjs <owner/repository>');
  console.log('       node scripts/classify-repository.mjs --all');
  console.log('Outputs a deterministic suggestion. It never writes list membership.');
}

async function main() {
  const argument = process.argv[2];
  if (!argument || argument === '--help') {
    printHelp();
    return;
  }
  const [repositories, rawDefinitions, rawMembership, overrides] = await Promise.all([
    loadJson(snapshotPath, []),
    loadJson(definitionsPath, { version: 1, lists: [] }),
    loadJson(membershipPath, { version: 1, assignments: {} }),
    loadJson(overridesPath, {}),
  ]);
  const definitions = safeDefinitions(rawDefinitions);
  if (!Array.isArray(repositories) || !overrides || typeof overrides !== 'object') {
    console.error('Classifier input is malformed; no suggestion was produced.');
    process.exitCode = 1;
    return;
  }
  const membership = safeMembership(rawMembership);
  const selected = argument === '--all'
    ? repositories
    : repositories.filter((repository) => repository.full_name === argument);
  if (!selected.length) {
    console.error(`Repository not found in the snapshot: ${argument}`);
    process.exitCode = 2;
    return;
  }
  const result = selected.map((repository) => classifyRepository(
    repository,
    definitions,
    membership,
    overrides[repository.full_name] ?? {},
  ));
  console.log(JSON.stringify(argument === '--all' ? result : result[0], null, 2));
}

const scriptPath = process.argv[1] ? path.resolve(process.argv[1]) : '';
if (scriptPath === fileURLToPath(import.meta.url)) await main();
