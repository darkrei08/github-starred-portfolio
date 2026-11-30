import test from 'node:test';
import assert from 'node:assert/strict';
import { chmod, copyFile, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);
const repositoryRoot = path.resolve(new URL('..', import.meta.url).pathname);
const writeJson = (file, value) => writeFile(file, `${JSON.stringify(value, null, 2)}\n`);

async function createFakeGh(binDirectory, script) {
  const file = path.join(binDirectory, 'gh');
  await writeFile(file, `#!/usr/bin/env node\n${script}`);
  await chmod(file, 0o755);
}

test('sync-github-lists removes stale Personal membership while preserving other lists', async () => {
  const fixtureRoot = await mkdtemp(path.join(os.tmpdir(), 'portfolio-personal-'));
  const dataDirectory = path.join(fixtureRoot, 'data');
  const scriptsDirectory = path.join(fixtureRoot, 'scripts');
  const binDirectory = path.join(fixtureRoot, 'bin');
  await Promise.all([dataDirectory, scriptsDirectory, binDirectory].map((directory) => mkdir(directory, { recursive: true })));
  try {
    await Promise.all([
      copyFile(path.join(repositoryRoot, 'scripts', 'sync-github-lists.mjs'), path.join(scriptsDirectory, 'sync-github-lists.mjs')),
      copyFile(path.join(repositoryRoot, 'scripts', 'classify-repository.mjs'), path.join(scriptsDirectory, 'classify-repository.mjs')),
      writeJson(path.join(dataDirectory, 'starred-repositories.json'), [
        { full_name: 'acme/keep', description: 'keep', language: 'JavaScript', topics: [] },
        { full_name: 'acme/stale', description: 'stale', language: 'JavaScript', topics: [] },
      ]),
      writeJson(path.join(dataDirectory, 'list-definitions.json'), { version: 1, lists: [] }),
      writeJson(path.join(dataDirectory, 'list-membership.json'), { version: 1, assignments: {} }),
      writeJson(path.join(dataDirectory, 'curation-overrides.json'), {}),
      writeJson(path.join(dataDirectory, 'personal-manifest.json'), { version: 1, repositories: ['acme/keep'] }),
    ]);
    const logFile = path.join(fixtureRoot, 'gh-calls.jsonl');
    await createFakeGh(binDirectory, `
import { appendFileSync } from 'node:fs';
const args = process.argv.slice(2);
const query = args.find((value) => value.startsWith('query='))?.slice('query='.length) ?? '';
const fields = args.filter((_, index) => args[index - 1] === '-F');
const id = fields.find((value) => value.startsWith('id='))?.slice(3);
const listIds = fields.filter((value) => value.startsWith('input[listIds][]=')).map((value) => value.slice('input[listIds][]='.length));
const log = (value) => appendFileSync(process.env.GH_LOG, JSON.stringify(value) + '\\n');
if (query.includes('viewer { lists')) {
  log({ kind: 'lists' });
  process.stdout.write(JSON.stringify({ data: { viewer: { login: 'darkrei08', lists: { nodes: [
    { id: 'list-personal', name: 'Personal', slug: 'personal', description: '', isPrivate: false },
    { id: 'list-existing', name: 'Existing', slug: 'existing', description: '', isPrivate: false },
  ], pageInfo: { hasNextPage: false, endCursor: null } } } } }));
} else if (query.includes('... on UserList')) {
  log({ kind: 'items', id });
  const items = id === 'list-personal' ? [{ nameWithOwner: 'acme/keep' }, { nameWithOwner: 'acme/stale' }] : [{ nameWithOwner: 'acme/stale' }];
  process.stdout.write(JSON.stringify({ data: { node: { items: { nodes: items, pageInfo: { hasNextPage: false, endCursor: null } } } } }));
} else if (query.includes('repository(owner:')) {
  log({ kind: 'repository' });
  const owner = fields.find((value) => value.startsWith('owner='))?.slice('owner='.length);
  const name = fields.find((value) => value.startsWith('name='))?.slice('name='.length);
  process.stdout.write(JSON.stringify({ data: { repository: { id: 'repo-' + name, nameWithOwner: owner + '/' + name } } }));
} else if (query.includes('updateUserListsForItem')) {
  log({ kind: 'update', listIds });
  process.stdout.write(JSON.stringify({ data: { updateUserListsForItem: { lists: listIds.map((value) => ({ id: value, name: value, slug: value })), item: { nameWithOwner: 'acme/stale' } } } }));
} else {
  console.error(JSON.stringify({ args, query }));
  process.exit(1);
}
`);

    const result = await execFileAsync('node', [path.join(scriptsDirectory, 'sync-github-lists.mjs'), '--apply'], {
      cwd: fixtureRoot,
      env: { ...process.env, GH_LOG: logFile, PATH: `${binDirectory}${path.delimiter}${process.env.PATH}` },
    });
    const summary = JSON.parse(result.stdout);
    assert.equal(summary.personal_added, 0);
    assert.equal(summary.personal_removed, 1);
    assert.equal(summary.changed_memberships, 1);
    assert.deepEqual(summary.missing_repositories, []);
    const calls = (await readFile(logFile, 'utf8')).trim().split('\n').map(JSON.parse);
    const update = calls.find(({ kind }) => kind === 'update');
    assert.deepEqual(update.listIds, ['list-existing']);
  } finally {
    await rm(fixtureRoot, { recursive: true, force: true });
  }
});
