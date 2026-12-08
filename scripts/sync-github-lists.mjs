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
const dryRun = process.argv.includes('--dry-run');
const previousStarredArgument = process.argv.indexOf('--previous-starred-file');
const previousStarredPath = previousStarredArgument === -1 ? null : process.argv[previousStarredArgument + 1];
const snapshotPath = path.join(root, 'data', 'starred-repositories.json');
const definitionsPath = path.join(root, 'data', 'list-definitions.json');
const membershipPath = path.join(root, 'data', 'list-membership.json');
const personalManifestPath = path.join(root, 'data', 'personal-manifest.json');
const overridesPath = path.join(root, 'data', 'curation-overrides.json');
const rootReal = await realpath(root);
const failureContext = { stage: 'initialization', repository: null, changedRepositories: [] };

function setFailureContext(stage, repository = null) {
  failureContext.stage = stage;
  failureContext.repository = repository;
}

function recordChangedRepository(repository) {
  if (repository && !failureContext.changedRepositories.includes(repository)) {
    failureContext.changedRepositories.push(repository);
  }
}

async function assertInsideRepository(file, label) {
  const resolved = await realpath(file);
  if (resolved !== rootReal && !resolved.startsWith(`${rootReal}${path.sep}`)) {
    throw new Error(`${label} resolves outside the repository`);
  }
  return resolved;
}

const repositoryKey = (fullName) => String(fullName ?? '').trim().toLocaleLowerCase('en-US');
const validRepositoryOrigin = (fullName) => {
  const parts = String(fullName ?? '').trim().split('/');
  if (parts.length !== 2) return false;
  const [owner, name] = parts;
  return Boolean(owner && name && /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})$/.test(owner) && /^[A-Za-z0-9][A-Za-z0-9_.-]{0,99}$/.test(name));
};

async function readJson(file, fallback) {
  try {
    return JSON.parse(await readFile(file, 'utf8'));
  } catch {
    return fallback;
  }
}

async function readRequiredJson(file, label) {
  try {
    return JSON.parse(await readFile(file, 'utf8'));
  } catch (error) {
    throw new Error(`${label} is missing or malformed: ${error.message}`);
  }
}

async function optionalRealpath(file, label) {
  try {
    return await assertInsideRepository(file, label);
  } catch (error) {
    if (error.code === 'ENOENT') return null;
    throw error;
  }
}

async function readPreviousStarredRepositories(file) {
  if (!file) return new Set();
  if (!file.trim()) throw new Error('Previous starred snapshot path is empty.');
  const resolved = await assertInsideRepository(file, 'Previous starred snapshot');
  const repositories = (await readFile(resolved, 'utf8')).split(/\r?\n/).map((value) => value.trim()).filter(Boolean);
  if (repositories.some((repository) => !validRepositoryOrigin(repository))) {
    throw new Error('Previous starred snapshot contains an invalid repository origin.');
  }
  return new Set(repositories.map(repositoryKey));
}

function safePersonalManifest(raw) {
  if (!raw || typeof raw !== 'object' || raw.version !== 1 || !Array.isArray(raw.repositories)) return null;
  if (raw.repositories.some((repository) => typeof repository !== 'string')) return null;
  const repositories = raw.repositories.map((repository) => repository.trim());
  if (repositories.some((repository) => !validRepositoryOrigin(repository))) return null;
  return new Map(repositories.map((repository) => [repositoryKey(repository), repository]));
}

function fieldArgs(prefix, value) {
  if (Array.isArray(value)) {
    if (value.length === 0) return ['-F', `${prefix}[]=`];
    return value.flatMap((item) => fieldArgs(`${prefix}[]`, item));
  }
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
    const data = await graphql(`query($after:String){ viewer { lists(first:100, after:$after) { nodes { id name slug description isPrivate } pageInfo { hasNextPage endCursor } } login } }`, { after });
    if (data.viewer?.login !== 'darkrei08') {
      throw new Error('Authenticated GitHub viewer is not darkrei08; refusing native-list writes.');
    }
    const connection = data.viewer.lists;
    if (!Array.isArray(connection?.nodes) || !connection.pageInfo || typeof connection.pageInfo.hasNextPage !== 'boolean') {
      throw new Error('Native list inventory is incomplete; refusing native-list writes.');
    }
    lists.push(...connection.nodes);
    if (connection.pageInfo.hasNextPage && !connection.pageInfo.endCursor) {
      throw new Error('Native list pagination is incomplete; refusing native-list writes.');
    }
    after = connection.pageInfo.hasNextPage ? connection.pageInfo.endCursor : null;
  } while (after);
  return lists;
}

async function loadListItems(listId) {
  const items = [];
  let after = null;
  do {
    const data = await graphql(`query($id:ID!,$after:String){ node(id:$id) { ... on UserList { items(first:100, after:$after) { nodes { ... on Repository { nameWithOwner } } pageInfo { hasNextPage endCursor } } } } }`, { id: listId, after });
    const connection = data.node?.items;
    if (!Array.isArray(connection?.nodes) || !connection.pageInfo || typeof connection.pageInfo.hasNextPage !== 'boolean') {
      throw new Error(`Could not read complete items for native list ${listId}; refusing to modify GitHub.`);
    }
    if (connection.nodes.some((node) => !node || typeof node.nameWithOwner !== 'string' || !node.nameWithOwner.trim())) {
      throw new Error(`Native list ${listId} contains an unverifiable item; refusing to modify GitHub.`);
    }
    items.push(...connection.nodes.map(({ nameWithOwner }) => nameWithOwner));
    if (connection.pageInfo.hasNextPage && !connection.pageInfo.endCursor) {
      throw new Error(`Native list item pagination is incomplete for ${listId}; refusing native-list writes.`);
    }
    after = connection.pageInfo.hasNextPage ? connection.pageInfo.endCursor : null;
  } while (after);
  return items;
}

async function repositoryId(fullName) {
  const [owner, name] = fullName.split('/');
  if (!owner || !name) return null;
  let data;
  try {
    data = await graphql('query($owner:String!,$name:String!){ repository(owner:$owner,name:$name){ id nameWithOwner } }', { owner, name });
  } catch (error) {
    // GitHub answers NOT_FOUND for a deleted or renamed repository. The callers already
    // report a null id as a missing origin, so it must not abort the whole reconciliation.
    if (/Could not resolve to a Repo/i.test(error?.message ?? '')) return null;
    throw error;
  }
  const repository = data.repository;
  if (!repository?.id || repositoryKey(repository.nameWithOwner) !== repositoryKey(fullName)) return null;
  return repository.id;
}

async function createList(definition) {
  const data = await graphql('mutation($input:CreateUserListInput!){ createUserList(input:$input){ list { id name slug description isPrivate } } }', {
    input: { name: definition.name, description: definition.purpose, isPrivate: false },
  });
  const list = data.createUserList?.list;
  if (!list?.id || list.name !== definition.name || list.slug !== definition.id || list.isPrivate) {
    throw new Error(`Created native list ${definition.name} did not match the approved definition.`);
  }
  return list;
}

async function assignItem(itemId, listIds) {
  const data = listIds.length === 0
    ? await graphql('mutation($itemId:ID!){ updateUserListsForItem(input:{itemId:$itemId,listIds:[]}){ lists { id name slug } item { ... on Repository { nameWithOwner } } } }', { itemId })
    : await graphql('mutation($input:UpdateUserListsForItemInput!){ updateUserListsForItem(input:$input){ lists { id name slug } item { ... on Repository { nameWithOwner } } } }', {
      input: { itemId, listIds },
    });
  const actualIds = (data.updateUserListsForItem.lists ?? []).map(({ id }) => id).sort();
  const expectedIds = [...listIds].sort();
  if (actualIds.join(',') !== expectedIds.join(',')) {
    throw new Error(`Native list read-back mismatch for ${itemId}; expected ${expectedIds.join(',')}, got ${actualIds.join(',')}.`);
  }
  return data;
}

async function buildPlan() {
  setFailureContext('build plan');
  const [snapshotReal, definitionsReal, membershipReal, personalManifestReal, overridesReal] = await Promise.all([
    assertInsideRepository(snapshotPath, 'starred snapshot'),
    assertInsideRepository(definitionsPath, 'list definitions'),
    assertInsideRepository(membershipPath, 'list membership'),
    optionalRealpath(personalManifestPath, 'Personal manifest'),
    assertInsideRepository(overridesPath, 'curation overrides'),
  ]);
  const [repositories, rawDefinitions, rawMembership, rawPersonalManifest, overrides] = await Promise.all([
    readRequiredJson(snapshotReal, 'Starred snapshot'),
    readRequiredJson(definitionsReal, 'List definitions'),
    readRequiredJson(membershipReal, 'List membership'),
    personalManifestReal ? readJson(personalManifestReal, null) : null,
    readRequiredJson(overridesReal, 'Curation overrides'),
  ]);
  if (!Array.isArray(repositories) || repositories.some((repository) => !repository || typeof repository !== 'object' || !validRepositoryOrigin(repository.full_name)) || !overrides || typeof overrides !== 'object' || Array.isArray(overrides)) {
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
  const assignments = rows.filter((row) => row.list_ids?.length && row.status !== 'needs_review');
  return {
    repositories,
    definitions,
    rows,
    assignments,
    personalRepositories: personalManifestReal ? safePersonalManifest(rawPersonalManifest) : null,
    excluded: rows.filter((row) => !row.list_id || row.status === 'needs_review'),
  };
}

async function main() {
  if (apply && dryRun) throw new Error('Choose either --dry-run or --apply, not both.');
  const plan = await buildPlan();
  let previousStarredRepositories = new Set();
  if (apply) {
    setFailureContext('load previous starred snapshot');
    previousStarredRepositories = await readPreviousStarredRepositories(previousStarredPath);
  }
  const currentStarredRepositories = new Set(plan.repositories.map(({ full_name }) => repositoryKey(full_name)));
  const counts = Object.fromEntries(plan.definitions.lists.map((definition) => [
    definition.id,
    plan.assignments.filter((row) => row.list_ids.includes(definition.id)).length,
  ]));

  if (!apply) {
    console.log(JSON.stringify({
      mode: 'dry-run',
      snapshot_count: plan.repositories.length,
      assigned_count: plan.assignments.length,
      excluded_count: plan.excluded.length,
      personal_manifest_count: plan.personalRepositories?.size ?? 0,
      category_counts: counts,
      assignments: plan.assignments.map(({ repository, list_id, list_name, list_ids, list_names, list_evidence, status, confidence, evidence, alternatives }) => ({
        repository,
        list_id,
        list_name,
        list_ids,
        list_names,
        list_evidence,
        status,
        confidence,
        evidence,
        alternatives,
      })),
      excluded_repositories: plan.excluded.map(({ repository, status, reason }) => ({ repository, status, reason })),
    }, null, 2));
    return;
  }

  setFailureContext('load native lists');
  const nativeLists = await loadNativeLists();
  const listByName = new Map(nativeLists.map((list) => [list.name, list]));
  const existingMembership = new Map();
  for (const list of nativeLists) {
    setFailureContext('read native list items', list.name);
    for (const fullName of await loadListItems(list.id)) {
      const key = repositoryKey(fullName);
      if (!existingMembership.has(key)) existingMembership.set(key, new Set());
      existingMembership.get(key).add(list.id);
    }
  }

  const created = [];
  const managedListIds = new Set();
  const managedListNames = new Set(plan.definitions.lists.map(({ name }) => name));
  if (managedListNames.has('Personal')) {
    throw new Error('Personal is reserved for the committed personal manifest and cannot be a taxonomy list.');
  }
  for (const definition of plan.definitions.lists) {
    setFailureContext('create native list', definition.name);
    let list = listByName.get(definition.name);
    if (list && (list.isPrivate || list.slug !== definition.id)) {
      throw new Error(`Protected or mismatched list ${definition.name} cannot be managed.`);
    }
    if (!list) {
      list = await createList(definition);
      listByName.set(list.name, list);
      created.push(list);
    }
    managedListIds.add(list.id);
  }
  const personalManaged = Boolean(plan.personalRepositories);
  const protectedListIds = new Set(nativeLists
    .filter(({ name }) => !managedListNames.has(name) && !(personalManaged && name === 'Personal'))
    .map(({ id }) => id));
  const assertProtectedMembershipsPreserved = (before, after) => {
    for (const id of before) {
      if (protectedListIds.has(id) && !after.has(id)) {
        throw new Error(`Protected list membership ${id} would be removed.`);
      }
    }
  };

  const plannedNativeMembership = new Map();
  for (const row of plan.assignments) {
    const key = repositoryKey(row.repository);
    if (!plannedNativeMembership.has(key)) plannedNativeMembership.set(key, new Set());
    for (const name of row.list_names) {
      const list = listByName.get(name);
      if (list) plannedNativeMembership.get(key).add(list.id);
    }
  }

  const removed = [];
  const removedRepositories = new Set();
  const originalNames = new Map();
  for (const list of nativeLists) {
    setFailureContext('read native list items', list.name);
    for (const fullName of await loadListItems(list.id)) {
      originalNames.set(repositoryKey(fullName), fullName);
    }
  }
  for (const [key, listIds] of existingMembership) {
    if (!previousStarredRepositories.has(key) || currentStarredRepositories.has(key)) continue;
    const desired = plannedNativeMembership.get(key) ?? new Set();
    const obsolete = [...listIds].filter((id) => managedListIds.has(id) && !desired.has(id));
    if (!obsolete.length) continue;
    const fullName = originalNames.get(key);
    if (!fullName) continue;
    setFailureContext('remove obsolete membership', fullName);
    const itemId = await repositoryId(fullName);
    if (!itemId) continue;
    const nextIds = new Set([...listIds].filter((id) => !obsolete.includes(id)));
    assertProtectedMembershipsPreserved(listIds, nextIds);
    await assignItem(itemId, [...nextIds].sort());
    existingMembership.set(key, nextIds);
    removed.push(fullName);
    removedRepositories.add(fullName);
    recordChangedRepository(fullName);
  }

  const changed = [];
  const verified = [];
  const missing = [];
  for (const row of plan.assignments) {
    setFailureContext('apply taxonomy membership', row.repository);
    const targets = row.list_names.map((name) => listByName.get(name)).filter(Boolean);
    const itemId = await repositoryId(row.repository);
    if (targets.length !== row.list_ids.length || !itemId) {
      missing.push(row.repository);
      continue;
    }
    const key = repositoryKey(row.repository);
    const listIds = new Set(existingMembership.get(key) ?? []);
    for (const target of targets) listIds.add(target.id);
    const nextIds = new Set(listIds);
    assertProtectedMembershipsPreserved(existingMembership.get(key) ?? new Set(), nextIds);
    const nextIdList = [...nextIds].sort();
    const previousIds = [...(existingMembership.get(key) ?? [])].sort();
    if (nextIdList.join(',') === previousIds.join(',')) continue;
    await assignItem(itemId, nextIdList);
    existingMembership.set(key, listIds);
    changed.push(row.repository);
    verified.push(row.repository);
    recordChangedRepository(row.repository);
  }

  const personalAdded = [];
  const personalRemoved = [];
  const personalMissing = [];
  if (plan.personalRepositories) {
    let personalList = listByName.get('Personal');
    if (personalList && (personalList.isPrivate || personalList.slug !== 'personal')) {
      throw new Error('Protected or mismatched list Personal cannot be managed.');
    }
    if (!personalList) {
      personalList = await createList({ name: 'Personal', purpose: 'Managed workspace repository origins.' });
      listByName.set(personalList.name, personalList);
      created.push(personalList);
    }
    setFailureContext('read Personal list', 'Personal');
    const currentPersonal = await loadListItems(personalList.id);
    for (const [key, fullName] of plan.personalRepositories) {
      setFailureContext('add Personal membership', fullName);
      const itemId = await repositoryId(fullName);
      if (!itemId) {
        personalMissing.push(fullName);
        continue;
      }
      const listIds = new Set(existingMembership.get(key) ?? []);
      if (listIds.has(personalList.id)) continue;
      listIds.add(personalList.id);
      assertProtectedMembershipsPreserved(existingMembership.get(key) ?? new Set(), listIds);
      await assignItem(itemId, [...listIds].sort());
      existingMembership.set(key, listIds);
      changed.push(fullName);
      verified.push(fullName);
      personalAdded.push(fullName);
      recordChangedRepository(fullName);
    }
    for (const fullName of currentPersonal) {
      setFailureContext('remove Personal membership', fullName);
      const key = repositoryKey(fullName);
      if (plan.personalRepositories.has(key)) continue;
      const itemId = await repositoryId(fullName);
      if (!itemId) {
        personalMissing.push(fullName);
        continue;
      }
      const listIds = new Set(existingMembership.get(key) ?? []);
      listIds.delete(personalList.id);
      assertProtectedMembershipsPreserved(existingMembership.get(key) ?? new Set(), listIds);
      await assignItem(itemId, [...listIds].sort());
      existingMembership.set(key, listIds);
      changed.push(fullName);
      verified.push(fullName);
      personalRemoved.push(fullName);
      recordChangedRepository(fullName);
    }
  }

  setFailureContext('complete');
  console.log(JSON.stringify({
    mode: 'apply',
    created_lists: created.map(({ name, slug, id }) => ({ name, slug, id })),
    category_counts: counts,
    assigned_count: plan.assignments.length - missing.length,
    excluded_count: plan.excluded.length,
    personal_manifest_count: plan.personalRepositories?.size ?? 0,
    personal_added: personalAdded.length,
    personal_removed: personalRemoved.length,
    removed_memberships: removed.length,
    removed_repositories: [...removedRepositories],
    missing_repositories: [...missing, ...personalMissing],
    changed_memberships: changed.length,
    changed_repositories: [...new Set(changed)],
    verified_memberships: verified.length,
    verified_repositories: [...new Set(verified)],
  }, null, 2));
  if (missing.length || personalMissing.length) process.exitCode = 1;
}

try {
  await main();
} catch (error) {
  const stderr = typeof error?.stderr === 'string' && error.stderr.trim() ? error.stderr.trim() : null;
  const failure = {
    mode: apply ? 'apply' : 'dry-run',
    status: 'failed',
    failure_stage: failureContext.stage,
    failure_repository: failureContext.repository,
    changed_repositories: failureContext.changedRepositories,
    error: error?.message ?? String(error),
    stderr,
  };
  console.log(JSON.stringify(failure, null, 2));
  console.error(stderr ?? failure.error);
  process.exitCode = 1;
}
