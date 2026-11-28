import test from 'node:test';
import assert from 'node:assert/strict';
import { copyFile, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);
const repositoryRoot = path.resolve(new URL('..', import.meta.url).pathname);

test('review backlog generation records exclusions, overlap and evidence', async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), 'portfolio-backlog-'));
  try {
    await Promise.all([
      mkdir(path.join(root, 'data'), { recursive: true }),
      mkdir(path.join(root, 'docs'), { recursive: true }),
      mkdir(path.join(root, 'scripts'), { recursive: true }),
    ]);
    await Promise.all([
      copyFile(path.join(repositoryRoot, 'scripts/classify-repository.mjs'), path.join(root, 'scripts/classify-repository.mjs')),
      copyFile(path.join(repositoryRoot, 'scripts/generate-review-backlog.mjs'), path.join(root, 'scripts/generate-review-backlog.mjs')),
    ]);
    await Promise.all([
      writeFile(path.join(root, 'data/starred-repositories.json'), `${JSON.stringify([
        { full_name: 'acme/messaging-agent', description: 'WhatsApp MCP agent', topics: ['whatsapp', 'mcp'] },
        { full_name: 'acme/unclear', description: 'A useful tool', topics: [] },
      ])}\n`),
      copyFile(path.join(repositoryRoot, 'data/list-definitions.json'), path.join(root, 'data/list-definitions.json')),
      writeFile(path.join(root, 'data/list-membership.json'), '{"version":1,"assignments":{}}\n'),
      writeFile(path.join(root, 'data/curation-overrides.json'), '{}\n'),
    ]);

    await execFileAsync('node', [path.join(root, 'scripts/generate-review-backlog.mjs')], { cwd: root });
    const backlog = await readFile(path.join(root, 'docs/curation-backlog.md'), 'utf8');
    const evidence = await readFile(path.join(root, 'docs/classification-evidence.md'), 'utf8');
    assert.match(backlog, /acme\/unclear/);
    assert.match(backlog, /acme\/messaging-agent/);
    assert.match(evidence, /messaging-and-communication/);
    assert.match(evidence, /whatsapp:3/);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
