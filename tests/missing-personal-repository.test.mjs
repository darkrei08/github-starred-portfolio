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

test('sync-github-lists reports a deleted Personal repository as missing and keeps reconciling', async () => {
  const fixtureRoot = await mkdtemp(path.join(os.tmpdir(), 'portfolio-missing-personal-'));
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
        { full_name: 'acme/gone', description: 'gone', language: 'JavaScript', topics: [] },
      ]),
      writeJson(path.join(dataDirectory, 'list-definitions.json'), { version: 1, lists: [] }),
      writeJson(path.join(dataDirectory, 'list-membership.json'), { version: 1, assignments: {} }),
      writeJson(path.join(dataDirectory, 'curation-overrides.json'), {}),
      writeJson(path.join(dataDirectory, 'personal-manifest.json'), { version: 1, repositories: ['acme/keep', 'acme/gone'] }),
    ]);
    const logFile = path.join(fixtureRoot, 'gh-calls.jsonl');
    await writeFile(path.join(binDirectory, 'gh'), `#!/usr/bin/env node
import { appendFileSync } from 'node:fs';
const args = process.argv.slice(2);
const query = args.find((value) => value.startsWith('query='))?.slice('query='.length) ?? '';
const fields = args.filter((_, index) => args[index - 1] === '-F');
const id = fields.find((value) => value.startsWith('id='))?.slice(3);
const listIds = args.join(' ').includes('repo-keep') ? ['list-personal'] : [];
const log = (entry) => appendFileSync(process.env.GH_LOG, JSON.stringify(entry) + '\\n');
const personal = { id: 'list-personal', name: 'Personal', slug: 'personal', isPrivate: false };
if (query.includes('viewer { lists')) {
  log({ kind: 'lists' });
  process.stdout.write(JSON.stringify({ data: { viewer: { login: 'darkrei08', lists: { nodes: [personal], pageInfo: { hasNextPage: false, endCursor: null } } } } }));
} else if (query.includes('... on UserList')) {
  log({ kind: 'items', id });
  process.stdout.write(JSON.stringify({ data: { node: { items: { nodes: [], pageInfo: { hasNextPage: false, endCursor: null } } } } }));
} else if (query.includes('repository(owner:')) {
  const owner = fields.find((value) => value.startsWith('owner='))?.slice('owner='.length);
  const name = fields.find((value) => value.startsWith('name='))?.slice('name='.length);
  log({ kind: 'repository', name });
  if (name === 'gone') {
    process.stdout.write(JSON.stringify({ data: { repository: null }, errors: [{ type: 'NOT_FOUND', message: "Could not resolve to a Repository with the name 'acme/gone'." }] }));
  } else {
    process.stdout.write(JSON.stringify({ data: { repository: { id: 'repo-' + name, nameWithOwner: owner + '/' + name } } }));
  }
} else if (query.includes('updateUserListsForItem')) {
  log({ kind: 'update', listIds });
  process.stdout.write(JSON.stringify({ data: { updateUserListsForItem: { lists: listIds.map((value) => ({ id: value, name: value, slug: value })), item: { nameWithOwner: 'acme/keep' } } } }));
} else {
  console.error(JSON.stringify({ args, query }));
  process.exit(1);
}
`);
    await chmod(path.join(binDirectory, 'gh'), 0o755);

    const failure = await execFileAsync('node', [path.join(scriptsDirectory, 'sync-github-lists.mjs'), '--apply'], {
      cwd: fixtureRoot,
      env: { ...process.env, GH_LOG: logFile, PATH: `${binDirectory}${path.delimiter}${process.env.PATH}` },
    }).then(() => null, (error) => error);
    assert.ok(failure, 'a missing origin must still fail the run so the manifest gets fixed');
    assert.equal(failure.code, 1);
    const summary = JSON.parse(failure.stdout);
    assert.equal(summary.status, undefined, `a missing origin is reported, not raised as a failure stage: ${failure.stdout}`);
    assert.deepEqual(summary.missing_repositories, ['acme/gone']);
    assert.deepEqual(summary.changed_repositories, ['acme/keep']);
    assert.equal(summary.personal_added, 1);
    const calls = (await readFile(logFile, 'utf8')).trim().split('\n').map(JSON.parse);
    const update = calls.find(({ kind }) => kind === 'update');
    assert.deepEqual(update.listIds, ['list-personal']);
    assert.ok(!calls.some(({ kind, name }) => kind === 'update' && name === 'gone'), 'the missing repository is never written');
  } finally {
    await rm(fixtureRoot, { recursive: true, force: true });
  }
});
