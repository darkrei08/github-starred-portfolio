import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { classifyRepository, safeDefinitions, safeMembership } from '../scripts/classify-repository.mjs';

const definitions = JSON.parse(await readFile(new URL('../data/list-definitions.json', import.meta.url)));

const repository = (fullName, description, topics = []) => ({
  full_name: fullName,
  description,
  language: 'TypeScript',
  topics,
});

test('clear agent evidence produces a suggested primary list', () => {
  const result = classifyRepository(
    repository('acme/agent-kit', 'MCP agent runtime for coordinating assistants', ['mcp']),
    definitions,
  );

  assert.equal(result.list_id, 'ai-agents');
  assert.equal(result.status, 'suggested');
  assert.equal(result.needs_review, undefined);
  assert.equal(result.function, 'agent-orchestration');
  assert.deepEqual(result.audience, ['AI/ML developers', 'automation engineers', 'agent builders']);
  assert.ok(result.arguments.includes('mcp'));
  assert.ok(result.evidence.some(({ keyword }) => keyword === 'agent'));
});

test('missing or weak evidence stays in needs_review', () => {
  const result = classifyRepository(repository('acme/quiet-tool', 'A useful tool.'), definitions);

  assert.equal(result.list_id, null);
  assert.equal(result.status, 'needs_review');
  assert.match(result.reason, /No configured signal|Evidence is weak/);
});

test('missing descriptions and topics are safe inputs', () => {
  const result = classifyRepository({ full_name: 'acme/工具', description: null, language: null }, definitions);

  assert.equal(result.repository, 'acme/工具');
  assert.ok(Array.isArray(result.arguments));
  assert.equal(result.status, 'needs_review');
});

test('mixed-language metadata still uses explicit topics', () => {
  const result = classifyRepository({
    full_name: 'acme/automazione',
    description: 'Herramientas para el flujo de desarrollo',
    language: 'TypeScript',
    topics: ['workflow'],
  }, definitions);

  assert.equal(result.list_id, 'skills-and-workflows');
  assert.equal(result.function, 'workflow-automation');
});

test('generic substrings do not count as evidence', () => {
  const result = classifyRepository(repository('acme/happy', 'A useful tool.'), definitions);

  assert.equal(result.list_id, null);
  assert.equal(result.status, 'needs_review');
});

test('malformed membership data degrades to no accepted assignments', () => {
  assert.deepEqual(safeMembership('{not json'), { version: 1, assignments: {} });
  assert.deepEqual(safeMembership({ version: 1, assignments: { good: 'list', bad: 42 } }), {
    version: 1,
    assignments: {},
  });
  assert.deepEqual(safeMembership({ version: 1, assignments: { good: { list_id: 'list', status: 'needs_review' } } }), {
    version: 1,
    assignments: {},
  });
});

test('malformed definitions are filtered without crashing', () => {
  const safe = safeDefinitions({
    version: 1,
    lists: [null, { id: 'valid', name: 'Valid', signals: [{ keyword: 'agent', weight: 2 }] }, { id: 'broken', name: 'Broken', signals: [null] }],
  });
  assert.deepEqual(safe.lists.map(({ id }) => id), ['valid']);
  assert.equal(safe.lists[0].macroTopic, null);
  assert.deepEqual(safe.lists[0].audiences, []);

  const unsafeKeyword = safeDefinitions({
    version: 1,
    lists: [{ id: 'unsafe', name: 'Unsafe', signals: [{ keyword: '(', weight: 2 }] }],
  });
  assert.doesNotThrow(() => classifyRepository(repository('acme/unsafe', 'ordinary tool'), unsafeKeyword));
});

test('human-approved membership outranks heuristic suggestions', () => {
  const result = classifyRepository(
    repository('acme/agent-kit', 'MCP agent runtime for coordinating assistants', ['mcp']),
    definitions,
    { assignments: { 'acme/agent-kit': 'skills-and-workflows' } },
  );

  assert.deepEqual({ list_id: result.list_id, status: result.status, confidence: result.confidence }, {
    list_id: 'skills-and-workflows',
    status: 'approved',
    confidence: 1,
  });
});
