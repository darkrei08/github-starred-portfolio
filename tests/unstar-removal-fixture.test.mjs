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

test('sync removes an obsolete taxonomy list after unstar while preserving other lists', async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), 'portfolio-unstar-'));
  try {
    await Promise.all([
      mkdir(path.join(root, 'data'), { recursive: true }),
      mkdir(path.join(root, 'scripts'), { recursive: true }),
      mkdir(path.join(root, 'bin'), { recursive: true }),
    ]);
    await Promise.all([
      copyFile(path.join(repositoryRoot, 'scripts/classify-repository.mjs'), path.join(root, 'scripts/classify-repository.mjs')),
      copyFile(path.join(repositoryRoot, 'scripts/sync-github-lists.mjs'), path.join(root, 'scripts/sync-github-lists.mjs')),
      writeJson(path.join(root, 'data/starred-repositories.json'), []),
      writeJson(path.join(root, 'data/list-definitions.json'), {
        version: 1,
        lists: [{ id: 'ai-agents', name: 'AI Agents', purpose: 'Agent tools', signals: [{ keyword: 'agent', weight: 2 }] }],
      }),
      writeJson(path.join(root, 'data/list-membership.json'), { version: 1, assignments: {} }),
      writeJson(path.join(root, 'data/curation-overrides.json'), {}),
      writeJson(path.join(root, 'data/personal-manifest.json'), { version: 1, repositories: [] }),
      writeFile(path.join(root, 'previous-starred.txt'), 'acme/removed\n'),
    ]);
    const ghPath = path.join(root, 'bin/gh');
    const log = path.join(root, 'gh-calls.jsonl');
    await writeFile(ghPath, `#!/usr/bin/env node
import { appendFileSync } from 'node:fs';
const args=process.argv.slice(2);
const query=args.find(a=>a.startsWith('query='))?.slice(7)??'';
const fields=args.filter((_,i)=>args[i-1]==='-F');
const id=fields.find(a=>a.startsWith('id='))?.slice(3);
const listIds=fields.filter(a=>a.startsWith('input[listIds][]=')).map(a=>a.slice('input[listIds][]='.length));
const record=v=>appendFileSync(process.env.GH_LOG,JSON.stringify(v)+'\\n');
if(query.includes('viewer { lists')){record({kind:'lists'});process.stdout.write(JSON.stringify({data:{viewer:{login:'darkrei08',lists:{nodes:[
 {id:'list-ai',name:'AI Agents',slug:'ai-agents',description:'',isPrivate:false},
 {id:'list-other',name:'Other',slug:'other',description:'',isPrivate:false},
 {id:'list-personal',name:'Personal',slug:'personal',description:'',isPrivate:false},
],pageInfo:{hasNextPage:false,endCursor:null}}}}}));}
else if(query.includes('... on UserList')){record({kind:'items',id});const items=id==='list-ai'?[{nameWithOwner:'acme/removed'}]:id==='list-other'||id==='list-personal'?[{nameWithOwner:'acme/removed'}]:[];process.stdout.write(JSON.stringify({data:{node:{items:{nodes:items,pageInfo:{hasNextPage:false,endCursor:null}}}}}));}
else if(query.includes('repository(owner:')){record({kind:'repository'});process.stdout.write(JSON.stringify({data:{repository:{id:'repo-node',nameWithOwner:'acme/removed'}}}));}
else if(query.includes('updateUserListsForItem')){record({kind:'update',listIds});process.stdout.write(JSON.stringify({data:{updateUserListsForItem:{lists:listIds.map(i=>({id:i,name:i,slug:i})),item:{nameWithOwner:'acme/removed'}}}}));}
else{console.error(JSON.stringify({args,query}));process.exit(1);}
`);
    await chmod(ghPath, 0o755);
    const result = await execFileAsync('node', [
      path.join(root, 'scripts/sync-github-lists.mjs'),
      '--apply',
      '--previous-starred-file',
      path.join(root, 'previous-starred.txt'),
    ], {
      cwd: root,
      env: { ...process.env, GH_LOG: log, PATH: `${path.join(root, 'bin')}${path.delimiter}${process.env.PATH}` },
    });
    const summary = JSON.parse(result.stdout);
    assert.equal(summary.removed_memberships, 1);
    assert.deepEqual(summary.removed_repositories, ['acme/removed']);
    const calls = (await readFile(log, 'utf8')).trim().split('\n').map(JSON.parse);
    const update = calls.find(({ kind }) => kind === 'update');
    assert.deepEqual(update.listIds.sort(), ['list-other', 'list-personal']);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
