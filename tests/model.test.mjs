import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addList,
  assignRepository,
  deleteList,
  getRepositoriesForView,
  loadState,
  reconcileState,
  serializeState,
  unassignRepository,
  updateList,
} from '../app/model.js';

const repositories = [
  { full_name: 'octo/one', html_url: 'https://github.com/octo/one' },
  { full_name: 'octo/two', html_url: 'https://github.com/octo/two' },
  { full_name: 'octo/three', html_url: 'https://github.com/octo/three' },
];
const names = repositories.map(({ full_name }) => full_name);
const fixedId = () => 'list-reading';

 test('list lifecycle keeps metadata and has a stable id', () => {
  let state = loadState(null, names);
  state = addList(state, {
    name: 'Reading queue',
    description: 'Repos to explore next',
    category: 'Research',
    type: 'Toolkit',
    macroTopic: 'Developer experience',
  }, fixedId);

  assert.equal(state.lists.length, 1);
  assert.deepEqual(state.lists[0], {
    id: 'list-reading',
    name: 'Reading queue',
    description: 'Repos to explore next',
    category: 'Research',
    type: 'Toolkit',
    macroTopic: 'Developer experience',
    repositories: [],
  });

  state = updateList(state, 'list-reading', { name: 'Explore later', macroTopic: 'Tools' });
  assert.equal(state.lists[0].name, 'Explore later');
  assert.equal(state.lists[0].macroTopic, 'Tools');
  assert.equal(state.lists[0].description, 'Repos to explore next');

  state = deleteList(state, 'list-reading');
  assert.deepEqual(state.lists, []);
});

test('assigning and unassigning changes only list membership', () => {
  let state = addList(loadState(null, names), { name: 'Featured' }, fixedId);
  state = assignRepository(state, 'list-reading', 'octo/one', names);
  state = assignRepository(state, 'list-reading', 'octo/one', names);
  state = assignRepository(state, 'list-reading', 'stale/repo', names);
  assert.deepEqual(state.lists[0].repositories, ['octo/one']);
  assert.deepEqual(getRepositoriesForView(repositories, state, 'all'), repositories);
  assert.deepEqual(getRepositoriesForView(repositories, state, 'list-reading'), [repositories[0]]);

  state = unassignRepository(state, 'list-reading', 'octo/one');
  assert.deepEqual(state.lists[0].repositories, []);
  assert.deepEqual(getRepositoriesForView(repositories, state, 'unlisted'), repositories);
});

test('reconcileState reports stale repositories while cleaning lists', () => {
  const raw = JSON.stringify({
    version: 1,
    lists: [{ id: 'reading', name: 'Reading', repositories: ['octo/one', 'removed/repo'] }],
  });
  const result = reconcileState(raw, names);

  assert.deepEqual(result.removedRepositoryNames, ['removed/repo']);
  assert.deepEqual(result.state.lists[0].repositories, ['octo/one']);
});

test('malformed and stale persisted data safely normalizes', () => {
  assert.deepEqual(loadState('{not json', names).lists, []);
  const raw = JSON.stringify({
    version: 1,
    lists: [
      { id: 'good', name: 'Valid', repositories: ['octo/one', 'missing'] },
      { id: 'bad', name: '', repositories: ['octo/two'] },
      { id: 'duplicate', name: 'Valid', repositories: ['octo/three'] },
      null,
    ],
  });
  const state = loadState(raw, names);
  assert.deepEqual(state.lists, []);
  assert.equal(JSON.parse(serializeState(state)).version, 1);
});
