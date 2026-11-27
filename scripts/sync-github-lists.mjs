#!/usr/bin/env node

import { readFile, realpath } from 'node:fs/promises';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';
import { classifyRepository, safeDefinitions, safeMembership } from './classify-repository.mjs';

const execFileAsync = promisify(execFile);
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const apply = process.argv.includes('--apply');
const snapshotPath = path.join(root, 'data', 'starred-repositories.json');
const definitionsPath = path.join(root, 'data', 'list-definitions.json');
const membershipPath = path.join(root, 'data', 'list-membership.json');
const overridesPath = path.join(root, 'data', 'curation-overrides.json');
const rootReal = await realpath(root);

async function assertInsideRepository(file, label) {
  const resolved = await realpath(file);
  if (resolved !== rootReal && !resolved.startsWith(`${rootReal}${path.sep}`)) {
    throw new Error(`${label} resolves outside the repository`);
  }
  return resolved;
}

const repositoryKey = (fullName) => String(fullName ?? '').trim().toLocaleLowerCase('en-US');

async function readJson(file, fallback) {
  try {
    return JSON.parse(await readFile(file, 'utf8'));
  } catch {
    return fallback;
  }
}

function fieldArgs(prefix, value) {
  if (Array.isArray(value)) return value.flatMap((item) => fieldArgs(`${prefix}[]`, item));
  if (value && typeof value === 'object') {
    return Object.entries(value).flatMap(([name, nested]) => fieldArgs(`${prefix}[${name}]`, nested));
  }
  if (value === null || value === undefined) return [];
  return ['-F', `${prefix}=${value}`];
}

async function graphql(query, variables = {}) {
  const variableArgs = Object.entries(variables).flatMap(([name, value]) => fieldArgs(name, value));
  const { stdout } = await execFileAsync('gh', [
    'api', 'graphql',
    '-f', `query=${query}`,
    ...variableArgs,
  ], { maxBuffer: 1024 * 1024 * 8 });
  const response = JSON.parse(stdout);
  if (response.errors?.length) throw new Error(response.errors.map(({ message }) => message).join('; '));
  return response.data;
}

async function loadNativeLists() {
  const lists = [];
  let after = null;
  do {
    const data = await graphql(`query($after:String){ viewer { lists(first:100, after:$after) { nodes { id name slug description isPrivate } pageInfo { hasNextPage endCursor } } } }`, { after });
    lists.push(...(data.viewer.lists.nodes ?? []));
    after = data.viewer.lists.pageInfo.hasNextPage ? data.viewer.lists.pageInfo.endCursor : null;
  } while (after);
  return lists;
}

async function loadListItems(listId) {
  const items = [];
  let after = null;
  do {
    const data = await graphql(`query($id:ID!,$after:String){ node(id:$id) { ... on UserList { items(first:100, after:$after) { nodes { ... on Repository { nameWithOwner } } pageInfo { hasNextPage endCursor } } } } }`, { id: listId, after });
    const connection = data.node?.items;
    if (!connection) throw new Error(`Could not read items for native list ${listId}; refusing to modify GitHub.`);
    items.push(...(connection.nodes ?? []).map(({ nameWithOwner }) => nameWithOwner).filter(Boolean));
    after = connection.pageInfo.hasNextPage ? connection.pageInfo.endCursor : null;
  } while (after);
  return items;
}

async function repositoryId(fullName) {
  const [owner, name] = fullName.split('/');
  if (!owner || !name) return null;
  const data = await graphql('query($owner:String!,$name:String!){ repository(owner:$owner,name:$name){ id nameWithOwner } }', { owner, name });
  return data.repository?.id ?? null;
}

async function createList(definition) {
  const data = await graphql('mutation($input:CreateUserListInput!){ createUserList(input:$input){ list { id name slug description isPrivate } } }', {
    input: { name: definition.name, description: definition.purpose, isPrivate: false },
  });
  return data.createUserList.list;
}

async function assignItem(itemId, listIds) {
  return graphql('mutation($input:UpdateUserListsForItemInput!){ updateUserListsForItem(input:$input){ lists { id name slug } item { ... on Repository { nameWithOwner } } } }', {
    input: { itemId, listIds },
  });
}

async function buildPlan() {
  const [snapshotReal, definitionsReal, membershipReal, overridesReal] = await Promise.all([
    assertInsideRepository(snapshotPath, 'starred snapshot'),
    assertInsideRepository(definitionsPath, 'list definitions'),
    assertInsideRepository(membershipPath, 'list membership'),
    assertInsideRepository(overridesPath, 'curation overrides'),
  ]);
  const [repositories, rawDefinitions, rawMembership, overrides] = await Promise.all([
    readJson(snapshotReal, null),
    readJson(definitionsReal, { version: 1, lists: [] }),
    readJson(membershipReal, { version: 1, assignments: {} }),
    readJson(overridesReal, {}),
  ]);
  if (!Array.isArray(repositories) || !overrides || typeof overrides !== 'object' || Array.isArray(overrides)) {
    throw new Error('Classifier input is malformed; no GitHub operation was attempted.');
  }
  const definitions = safeDefinitions(rawDefinitions);
  const membership = safeMembership(rawMembership);
  const rows = repositories.map((repository) => classifyRepository(
    repository,
    definitions,
    membership,
    overrides[repository.full_name] ?? {},
  ));
  const assignments = rows.filter((row) => row.list_id && row.status !== 'needs_review');
  return {
    repositories,
    definitions,
    rows,
    assignments,
    excluded: rows.filter((row) => !row.list_id || row.status === 'needs_review'),
  };
}

async function main() {
  const plan = await buildPlan();
  const counts = Object.fromEntries(plan.definitions.lists.map((definition) => [
    definition.id,
    plan.assignments.filter((row) => row.list_id === definition.id).length,
  ]));

  if (!apply) {
    console.log(JSON.stringify({
      mode: 'dry-run',
      snapshot_count: plan.repositories.length,
      assigned_count: plan.assignments.length,
      excluded_count: plan.excluded.length,
      category_counts: counts,
      assignments: plan.assignments.map(({ repository, list_id, list_name, status, confidence, evidence, alternatives }) => ({
        repository,
        list_id,
        list_name,
        status,
        confidence,
        evidence,
        alternatives,
      })),
      excluded_repositories: plan.excluded.map(({ repository, status, reason }) => ({ repository, status, reason })),
    }, null, 2));
    return;
  }

  const nativeLists = await loadNativeLists();
  const protectedList = nativeLists.find((list) => list.slug === 'hhh');
  if (!protectedList) throw new Error('Protected native list Hhh was not found; refusing to modify GitHub.');

  const listByName = new Map(nativeLists.map((list) => [list.name, list]));
  const existingMembership = new Map();
  for (const list of nativeLists) {
    for (const fullName of await loadListItems(list.id)) {
      const key = repositoryKey(fullName);
      if (!existingMembership.has(key)) existingMembership.set(key, new Set());
      existingMembership.get(key).add(list.id);
    }
  }

  const created = [];
  for (const definition of plan.definitions.lists) {
    let list = listByName.get(definition.name);
    if (!list) {
      list = await createList(definition);
      listByName.set(list.name, list);
      created.push(list);
    }
  }

  const changed = [];
  const missing = [];
  for (const row of plan.assignments) {
    const target = listByName.get(row.list_name);
    const itemId = await repositoryId(row.repository);
    if (!target || !itemId) {
      missing.push(row.repository);
      continue;
    }
    const key = repositoryKey(row.repository);
    const listIds = new Set(existingMembership.get(key) ?? []);
    listIds.add(target.id);
    const nextIds = [...listIds].sort();
    const previousIds = [...(existingMembership.get(key) ?? [])].sort();
    if (nextIds.join(',') === previousIds.join(',')) continue;
    await assignItem(itemId, nextIds);
    existingMembership.set(key, listIds);
    changed.push(row.repository);
  }

  console.log(JSON.stringify({
    mode: 'apply',
    protected_list: { name: protectedList.name, slug: protectedList.slug, id: protectedList.id },
    created_lists: created.map(({ name, slug, id }) => ({ name, slug, id })),
    category_counts: counts,
    assigned_count: plan.assignments.length - missing.length,
    excluded_count: plan.excluded.length,
    missing_repositories: missing,
    changed_memberships: changed.length,
  }, null, 2));
}

await main();
