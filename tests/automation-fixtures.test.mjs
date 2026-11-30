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
  return file;
}

async function withPath(binDirectory, extra = {}) {
  return {
    ...process.env,
    ...extra,
    PATH: `${binDirectory}${path.delimiter}${process.env.PATH}`,
  };
}

const apiRepositories = {
  base: {
    full_name: 'acme/base',
    html_url: 'https://github.com/acme/base',
    description: 'Base repository',
    language: 'JavaScript',
    stargazers_count: 1,
    topics: [],
    owner: { login: 'acme' },
    fork: false,
    updated_at: '2026-01-01T00:00:00Z',
  },
  added: {
    full_name: 'acme/added',
    html_url: 'https://github.com/acme/added',
    description: 'Added repository',
    language: 'Rust',
    stargazers_count: 2,
    topics: ['testing'],
    owner: { login: 'acme' },
    fork: false,
    updated_at: '2026-01-02T00:00:00Z',
  },
};

function normalizedRepository(repository) {
  return {
    full_name: repository.full_name,
    html_url: repository.html_url,
    description: repository.description,
    language: repository.language,
    stargazers_count: repository.stargazers_count,
    topics: repository.topics,
    owner: repository.owner.login,
    fork: repository.fork,
    updated_at: repository.updated_at,
  };
}

test('update-starred refreshes additions and removals from complete snapshots', async () => {
  const fixtureRoot = await mkdtemp(path.join(os.tmpdir(), 'portfolio-refresh-'));
  const dataDirectory = path.join(fixtureRoot, 'data');
  const scriptsDirectory = path.join(fixtureRoot, 'scripts');
  const docsDirectory = path.join(fixtureRoot, 'docs');
  const binDirectory = path.join(fixtureRoot, 'bin');
  await Promise.all([dataDirectory, scriptsDirectory, docsDirectory, binDirectory].map((directory) => mkdir(directory, { recursive: true })));
  try {
    await Promise.all([
      copyFile(path.join(repositoryRoot, 'scripts', 'update-starred.sh'), path.join(scriptsDirectory, 'update-starred.sh')),
      copyFile(path.join(repositoryRoot, 'scripts', 'generate-catalog.mjs'), path.join(scriptsDirectory, 'generate-catalog.mjs')),
      copyFile(path.join(repositoryRoot, 'scripts', 'classify-repository.mjs'), path.join(scriptsDirectory, 'classify-repository.mjs')),
      writeJson(path.join(dataDirectory, 'list-definitions.json'), { version: 1, lists: [] }),
      writeJson(path.join(dataDirectory, 'list-membership.json'), { version: 1, assignments: {} }),
      writeJson(path.join(dataDirectory, 'curation-overrides.json'), {}),
      writeJson(path.join(dataDirectory, 'starred-repositories.json'), [normalizedRepository(apiRepositories.base)]),
    ]);
    await createFakeGh(binDirectory, `
import { readFileSync } from 'node:fs';
const args = process.argv.slice(2);
if (args[0] === 'auth' && args[1] === 'status') process.exit(0);
if (args[0] === 'api' && args[1] === 'user/starred') {
  process.stdout.write(readFileSync(process.env.STARRED_FIXTURE, 'utf8'));
  process.exit(0);
}
console.error(JSON.stringify({ args }));
process.exit(1);
`);

    const before = path.join(fixtureRoot, 'before.json');
    const after = path.join(fixtureRoot, 'after.json');
    await writeJson(before, [apiRepositories.base]);
    await writeJson(after, [apiRepositories.base, apiRepositories.added]);
    const env = await withPath(binDirectory, { STARRED_FIXTURE: before });

    await execFileAsync('bash', [path.join(scriptsDirectory, 'update-starred.sh')], { cwd: fixtureRoot, env });
    const refreshedAfterAdd = JSON.parse(await readFile(path.join(dataDirectory, 'starred-repositories.json'), 'utf8'));
    assert.deepEqual(refreshedAfterAdd.map(({ full_name }) => full_name), ['acme/base']);

    env.STARRED_FIXTURE = after;
    await execFileAsync('bash', [path.join(scriptsDirectory, 'update-starred.sh')], { cwd: fixtureRoot, env });
    const refreshedAfterStar = JSON.parse(await readFile(path.join(dataDirectory, 'starred-repositories.json'), 'utf8'));
    assert.deepEqual(refreshedAfterStar.map(({ full_name }) => full_name).sort(), ['acme/added', 'acme/base']);

    env.STARRED_FIXTURE = before;
    await execFileAsync('bash', [path.join(scriptsDirectory, 'update-starred.sh')], { cwd: fixtureRoot, env });
    const refreshedAfterUnstar = JSON.parse(await readFile(path.join(dataDirectory, 'starred-repositories.json'), 'utf8'));
    assert.deepEqual(refreshedAfterUnstar.map(({ full_name }) => full_name), ['acme/base']);
  } finally {
    await rm(fixtureRoot, { recursive: true, force: true });
  }
});

test('sync-github-lists preserves existing memberships when adding a target list', async () => {
  const fixtureRoot = await import('node:fs/promises').then(({ mkdtemp }) => mkdtemp(path.join(os.tmpdir(), 'portfolio-sync-')));
  const dataDirectory = path.join(fixtureRoot, 'data');
  const scriptsDirectory = path.join(fixtureRoot, 'scripts');
  const binDirectory = path.join(fixtureRoot, 'bin');
  await Promise.all([dataDirectory, scriptsDirectory, binDirectory].map((directory) => mkdir(directory, { recursive: true })));
  try {
    await Promise.all([
      copyFile(path.join(repositoryRoot, 'scripts', 'sync-github-lists.mjs'), path.join(scriptsDirectory, 'sync-github-lists.mjs')),
      copyFile(path.join(repositoryRoot, 'scripts', 'classify-repository.mjs'), path.join(scriptsDirectory, 'classify-repository.mjs')),
      writeJson(path.join(dataDirectory, 'starred-repositories.json'), [{
        full_name: 'acme/agent-kit',
        html_url: 'https://github.com/acme/agent-kit',
        description: 'An agent runtime',
        language: 'JavaScript',
        topics: [],
        owner: 'acme',
        fork: false,
        updated_at: '2026-01-01T00:00:00Z',
      }]),
      writeJson(path.join(dataDirectory, 'list-definitions.json'), {
        version: 1,
        lists: [{
          id: 'ai-agents',
          name: 'AI Agents',
          purpose: 'Agent tools',
          signals: [{ keyword: 'agent', weight: 2 }],
        }],
      }),
      writeJson(path.join(dataDirectory, 'list-membership.json'), { version: 1, assignments: {} }),
      writeJson(path.join(dataDirectory, 'curation-overrides.json'), {}),
    ]);
    const logFile = path.join(fixtureRoot, 'gh-calls.jsonl');
    await createFakeGh(binDirectory, `
import { appendFileSync } from 'node:fs';
const args = process.argv.slice(2);
const query = args.find((value) => value.startsWith('query='))?.slice('query='.length) ?? '';
const fields = args.filter((_, index) => args[index - 1] === '-F');
const listIds = fields.filter((value) => value.startsWith('input[listIds][]=')).map((value) => value.slice('input[listIds][]='.length));
const log = (value) => appendFileSync(process.env.GH_LOG, JSON.stringify(value) + '\\n');
if (query.includes('viewer { lists')) {
  log({ kind: 'lists' });
  process.stdout.write(JSON.stringify({ data: { viewer: { login: 'darkrei08', lists: { nodes: [{ id: 'list-existing', name: 'Existing', slug: 'existing', description: '', isPrivate: false }], pageInfo: { hasNextPage: false, endCursor: null } } } } }));
} else if (query.includes('... on UserList')) {
  log({ kind: 'items' });
  process.stdout.write(JSON.stringify({ data: { node: { items: { nodes: [{ nameWithOwner: 'acme/agent-kit' }], pageInfo: { hasNextPage: false, endCursor: null } } } } }));
} else if (query.includes('createUserList')) {
  log({ kind: 'create' });
  process.stdout.write(JSON.stringify({ data: { createUserList: { list: { id: 'list-ai', name: 'AI Agents', slug: 'ai-agents', description: 'Agent tools', isPrivate: false } } } }));
} else if (query.includes('repository(owner:')) {
  log({ kind: 'repository' });
  process.stdout.write(JSON.stringify({ data: { repository: { id: 'repo-node', nameWithOwner: 'acme/agent-kit' } } }));
} else if (query.includes('updateUserListsForItem')) {
  log({ kind: 'update', listIds });
  process.stdout.write(JSON.stringify({ data: { updateUserListsForItem: { lists: listIds.map((id) => ({ id, name: id, slug: id })), item: { nameWithOwner: 'acme/agent-kit' } } } }));
} else {
  console.error(JSON.stringify({ args, query }));
  process.exit(1);
}
`);

    const result = await execFileAsync('node', [path.join(scriptsDirectory, 'sync-github-lists.mjs'), '--apply'], {
      cwd: fixtureRoot,
      env: await withPath(binDirectory, { GH_LOG: logFile }),
    });
    const summary = JSON.parse(result.stdout);
    assert.equal(summary.changed_memberships, 1);
    assert.deepEqual(summary.missing_repositories, []);
    const calls = (await readFile(logFile, 'utf8')).trim().split('\n').map(JSON.parse);
    const update = calls.find(({ kind }) => kind === 'update');
    assert.deepEqual(update.listIds.sort(), ['list-ai', 'list-existing']);
  } finally {
    await rm(fixtureRoot, { recursive: true, force: true });
  }
});

test('sync-github-lists sends an empty listIds field when removing the last managed membership', async () => {
  const fixtureRoot = await mkdtemp(path.join(os.tmpdir(), 'portfolio-sync-empty-'));
  const dataDirectory = path.join(fixtureRoot, 'data');
  const scriptsDirectory = path.join(fixtureRoot, 'scripts');
  const binDirectory = path.join(fixtureRoot, 'bin');
  await Promise.all([dataDirectory, scriptsDirectory, binDirectory].map((directory) => mkdir(directory, { recursive: true })));
  try {
    await Promise.all([
      copyFile(path.join(repositoryRoot, 'scripts', 'sync-github-lists.mjs'), path.join(scriptsDirectory, 'sync-github-lists.mjs')),
      copyFile(path.join(repositoryRoot, 'scripts', 'classify-repository.mjs'), path.join(scriptsDirectory, 'classify-repository.mjs')),
      writeJson(path.join(dataDirectory, 'starred-repositories.json'), []),
      writeJson(path.join(dataDirectory, 'list-definitions.json'), {
        version: 1,
        lists: [{
          id: 'managed',
          name: 'Managed',
          purpose: 'Managed repositories',
          signals: [{ keyword: 'agent', weight: 2 }],
        }],
      }),
      writeJson(path.join(dataDirectory, 'list-membership.json'), { version: 1, assignments: {} }),
      writeJson(path.join(dataDirectory, 'curation-overrides.json'), {}),
      writeFile(path.join(fixtureRoot, 'previous-starred.txt'), 'acme/obsolete\n'),
    ]);
    const logFile = path.join(fixtureRoot, 'gh-calls.jsonl');
    await createFakeGh(binDirectory, `
import { appendFileSync } from 'node:fs';
const args = process.argv.slice(2);
const query = args.find((value) => value.startsWith('query='))?.slice('query='.length) ?? '';
const fields = args.filter((_, index) => args[index - 1] === '-F');
const listIds = fields.filter((value) => value.startsWith('input[listIds][]=')).map((value) => value.slice('input[listIds][]='.length));
const log = (value) => appendFileSync(process.env.GH_LOG, JSON.stringify(value) + '\\n');
if (query.includes('viewer { lists')) {
  log({ kind: 'lists' });
  process.stdout.write(JSON.stringify({ data: { viewer: { login: 'darkrei08', lists: { nodes: [{ id: 'list-managed', name: 'Managed', slug: 'managed', description: '', isPrivate: false }], pageInfo: { hasNextPage: false, endCursor: null } } } } }));
} else if (query.includes('... on UserList')) {
  log({ kind: 'items' });
  process.stdout.write(JSON.stringify({ data: { node: { items: { nodes: [{ nameWithOwner: 'acme/obsolete' }], pageInfo: { hasNextPage: false, endCursor: null } } } } }));
} else if (query.includes('repository(owner:')) {
  log({ kind: 'repository' });
  process.stdout.write(JSON.stringify({ data: { repository: { id: 'repo-node', nameWithOwner: 'acme/obsolete' } } }));
} else if (query.includes('updateUserListsForItem')) {
  const hasEmptyList = query.includes('listIds:[]');
  log({ kind: 'update', fields, listIds, hasEmptyList });
  if (!hasEmptyList) {
    console.error('missing empty listIds field');
    process.exit(1);
  }
  process.stdout.write(JSON.stringify({ data: { updateUserListsForItem: { lists: [], item: { nameWithOwner: 'acme/obsolete' } } } }));
} else {
  console.error(JSON.stringify({ args, query }));
  process.exit(1);
}
`);

    const result = await execFileAsync('node', [
      path.join(scriptsDirectory, 'sync-github-lists.mjs'),
      '--apply',
      '--previous-starred-file',
      path.join(fixtureRoot, 'previous-starred.txt'),
    ], {
      cwd: fixtureRoot,
      env: await withPath(binDirectory, { GH_LOG: logFile }),
    });
    const summary = JSON.parse(result.stdout);
    assert.equal(summary.removed_memberships, 1);
    assert.deepEqual(summary.missing_repositories, []);
    const calls = (await readFile(logFile, 'utf8')).trim().split('\n').map(JSON.parse);
    const update = calls.find(({ kind }) => kind === 'update');
    assert.deepEqual(update.listIds, []);
    assert.equal(update.fields.includes('itemId=repo-node'), true);
    assert.equal(update.hasEmptyList, true);
  } finally {
    await rm(fixtureRoot, { recursive: true, force: true });
  }
});

test('sync treats a mismatched repository identity as missing without mutating lists', async () => {
  const fixtureRoot = await mkdtemp(path.join(os.tmpdir(), 'portfolio-sync-identity-'));
  const dataDirectory = path.join(fixtureRoot, 'data');
  const scriptsDirectory = path.join(fixtureRoot, 'scripts');
  const binDirectory = path.join(fixtureRoot, 'bin');
  await Promise.all([dataDirectory, scriptsDirectory, binDirectory].map((directory) => mkdir(directory, { recursive: true })));
  try {
    await Promise.all([
      copyFile(path.join(repositoryRoot, 'scripts', 'sync-github-lists.mjs'), path.join(scriptsDirectory, 'sync-github-lists.mjs')),
      copyFile(path.join(repositoryRoot, 'scripts', 'classify-repository.mjs'), path.join(scriptsDirectory, 'classify-repository.mjs')),
      writeJson(path.join(dataDirectory, 'starred-repositories.json'), [{
        full_name: 'acme/expected',
        html_url: 'https://github.com/acme/expected',
        description: 'Agent repository',
        language: 'JavaScript',
        topics: [],
        owner: 'acme',
        fork: false,
        updated_at: '2026-01-01T00:00:00Z',
      }]),
      writeJson(path.join(dataDirectory, 'list-definitions.json'), {
        version: 1,
        lists: [{ id: 'managed', name: 'Managed', purpose: 'Managed repositories', signals: [{ keyword: 'agent', weight: 2 }] }],
      }),
      writeJson(path.join(dataDirectory, 'list-membership.json'), { version: 1, assignments: {} }),
      writeJson(path.join(dataDirectory, 'curation-overrides.json'), {}),
    ]);
    const logFile = path.join(fixtureRoot, 'gh-calls.jsonl');
    await createFakeGh(binDirectory, `
import { appendFileSync } from 'node:fs';
const args = process.argv.slice(2);
const query = args.find((value) => value.startsWith('query='))?.slice('query='.length) ?? '';
appendFileSync(process.env.GH_LOG, JSON.stringify({ query }) + '\\n');
if (query.includes('viewer { lists')) {
  process.stdout.write(JSON.stringify({ data: { viewer: { login: 'darkrei08', lists: { nodes: [{ id: 'list-managed', name: 'Managed', slug: 'managed', description: '', isPrivate: false }], pageInfo: { hasNextPage: false, endCursor: null } } } } }));
} else if (query.includes('... on UserList')) {
  process.stdout.write(JSON.stringify({ data: { node: { items: { nodes: [], pageInfo: { hasNextPage: false, endCursor: null } } } } }));
} else if (query.includes('repository(owner:')) {
  process.stdout.write(JSON.stringify({ data: { repository: { id: 'repo-node', nameWithOwner: 'acme/other' } } }));
} else if (query.includes('updateUserListsForItem')) {
  process.exit(9);
} else {
  process.exit(1);
}
`);
    let result;
    try {
      result = await execFileAsync('node', [path.join(scriptsDirectory, 'sync-github-lists.mjs'), '--apply'], {
        cwd: fixtureRoot,
        env: await withPath(binDirectory, { GH_LOG: logFile }),
      });
      assert.fail('expected mismatched repository identity to be reported as missing');
    } catch (error) {
      result = error;
    }
    assert.equal(result.code, 1);
    const summary = JSON.parse(result.stdout);
    assert.deepEqual(summary.missing_repositories, ['acme/expected']);
    assert.deepEqual(summary.changed_repositories, []);
    assert.equal((await readFile(logFile, 'utf8')).includes('updateUserListsForItem'), false);
  } finally {
    await rm(fixtureRoot, { recursive: true, force: true });
  }
});

test('refresh workflow summarizes an empty apply result without masking the sync status', async () => {
  const workflow = await readFile(path.join(repositoryRoot, '.github', 'workflows', 'refresh-starred.yml'), 'utf8');
  assert.match(workflow, /native-list-apply\.json" 2> "\$RUNNER_TEMP\/native-list-apply\.stderr"/);
  assert.match(workflow, /GH_TOKEN: \$\{\{ secrets\.STARRED_REPOS_TOKEN \}\}/);
  assert.doesNotMatch(workflow, /GH_TOKEN: \$\{\{ secrets\.GITHUB_TOKEN \}\}/);
  assert.match(workflow, /set -euo pipefail/);
  assert.match(workflow, /if \[\[ -z "\$GH_TOKEN" \]\]; then/);
  assert.match(workflow, /Missing STARRED_REPOS_TOKEN/);
  assert.match(workflow, /account=\$\(gh api user --jq '\.login'\)/);
  assert.match(workflow, /if \[\[ "\$account" != 'darkrei08' \]\]; then/);
  assert.match(workflow, /Authenticated GitHub account .*darkrei08/);
  assert.doesNotMatch(workflow, /echo .*\$GH_TOKEN/);
  assert.doesNotMatch(workflow, /printf .*\$GH_TOKEN/);
  assert.match(workflow, /cp "\$RUNNER_TEMP\/starred-before\.txt" data\/\.starred-before\.txt/);
  assert.match(workflow, /--previous-starred-file data\/\.starred-before\.txt/);
  assert.match(workflow, /if \[\[ -s "\$RUNNER_TEMP\/native-list-apply\.json" \]\]; then/);
  assert.match(workflow, /Failure stage: \$\{clean\(result\.failure_stage\)\}/);
  assert.match(workflow, /Sync command returned no JSON result \(status: \$sync_status\)/);
  assert.match(workflow, /fi\n\s+exit "\$sync_status"/);
});

test('sync-github-lists emits structured failure context when apply mutation fails', async () => {
  const fixtureRoot = await mkdtemp(path.join(os.tmpdir(), 'portfolio-sync-failure-'));
  const dataDirectory = path.join(fixtureRoot, 'data');
  const scriptsDirectory = path.join(fixtureRoot, 'scripts');
  const binDirectory = path.join(fixtureRoot, 'bin');
  await Promise.all([dataDirectory, scriptsDirectory, binDirectory].map((directory) => mkdir(directory, { recursive: true })));
  try {
    await Promise.all([
      copyFile(path.join(repositoryRoot, 'scripts', 'sync-github-lists.mjs'), path.join(scriptsDirectory, 'sync-github-lists.mjs')),
      copyFile(path.join(repositoryRoot, 'scripts', 'classify-repository.mjs'), path.join(scriptsDirectory, 'classify-repository.mjs')),
      writeJson(path.join(dataDirectory, 'starred-repositories.json'), []),
      writeJson(path.join(dataDirectory, 'list-definitions.json'), {
        version: 1,
        lists: [{
          id: 'managed',
          name: 'Managed',
          purpose: 'Managed repositories',
          signals: [{ keyword: 'agent', weight: 2 }],
        }],
      }),
      writeJson(path.join(dataDirectory, 'list-membership.json'), { version: 1, assignments: {} }),
      writeJson(path.join(dataDirectory, 'curation-overrides.json'), {}),
      writeFile(path.join(fixtureRoot, 'previous-starred.txt'), 'acme/obsolete\n'),
    ]);
    await createFakeGh(binDirectory, `
const args = process.argv.slice(2);
const query = args.find((value) => value.startsWith('query='))?.slice('query='.length) ?? '';
if (query.includes('viewer { lists')) {
  process.stdout.write(JSON.stringify({ data: { viewer: { login: 'darkrei08', lists: { nodes: [{ id: 'list-managed', name: 'Managed', slug: 'managed', description: '', isPrivate: false }], pageInfo: { hasNextPage: false, endCursor: null } } } } }));
} else if (query.includes('... on UserList')) {
  process.stdout.write(JSON.stringify({ data: { node: { items: { nodes: [{ nameWithOwner: 'acme/obsolete' }], pageInfo: { hasNextPage: false, endCursor: null } } } } }));
} else if (query.includes('repository(owner:')) {
  process.stdout.write(JSON.stringify({ data: { repository: { id: 'repo-node', nameWithOwner: 'acme/obsolete' } } }));
} else if (query.includes('updateUserListsForItem')) {
  console.error('gh: native-list update denied');
  process.exit(1);
} else {
  console.error(JSON.stringify({ args, query }));
  process.exit(1);
}
`);

    let error;
    try {
      await execFileAsync('node', [
        path.join(scriptsDirectory, 'sync-github-lists.mjs'),
        '--apply',
        '--previous-starred-file',
        path.join(fixtureRoot, 'previous-starred.txt'),
      ], {
        cwd: fixtureRoot,
        env: await withPath(binDirectory),
      });
      assert.fail('expected native-list mutation to fail');
    } catch (caught) {
      error = caught;
    }
    const failure = JSON.parse(error.stdout);
    assert.equal(failure.status, 'failed');
    assert.equal(failure.failure_stage, 'remove obsolete membership');
    assert.equal(failure.failure_repository, 'acme/obsolete');
    assert.deepEqual(failure.changed_repositories, []);
    assert.match(failure.stderr, /native-list update denied/);
  } finally {
    await rm(fixtureRoot, { recursive: true, force: true });
  }
});
