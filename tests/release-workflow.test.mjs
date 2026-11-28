import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const workflowPath = new URL('../.github/workflows/release.yml', import.meta.url);
const workflow = () => readFileSync(workflowPath, 'utf8');

test('release workflow triggers only on pushed semantic-version tags', () => {
  const source = workflow();
  const trigger = source.match(/^on:\n([\s\S]*?)(?=^permissions:)/m)?.[1] ?? '';
  assert.match(trigger, /^  push:\n    tags:\n      - 'v\*\.\*\.\*'\s*$/m);
  assert.doesNotMatch(source, /^\s*branches:/m);
  assert.doesNotMatch(source, /\b(workflow_dispatch|schedule|cron)\b/);
});

test('release workflow has contents: write and no other permissions', () => {
  const source = workflow();
  const permissions = source.match(/^permissions:\n([\s\S]*?)(?=^jobs:)/m)?.[1] ?? '';
  assert.equal(permissions.trim(), 'contents: write');
});

test('release workflow is limited to the production repository', () => {
  assert.match(
    workflow(),
    /^\s*if: github\.repository == 'darkrei08\/github-starred-portfolio'$/m,
  );
});

test('release workflow uses only GITHUB_TOKEN', () => {
  const source = workflow();
  assert.match(source, /GH_TOKEN: \$\{\{ secrets\.GITHUB_TOKEN \}\}/);
  assert.doesNotMatch(source, /secrets\.(?!GITHUB_TOKEN)/);
  assert.match(source, /no custom secret is required/i);
});

test('release workflow validates the pushed tag with a strict semver regex', () => {
  const source = workflow();
  assert.ok(
    source.includes(String.raw`^v(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)$`),
    'expected a strict vX.Y.Z regex',
  );
  assert.ok(source.includes('$GITHUB_REF_NAME'), 'expected the pushed tag name to be read');
});

test('release workflow creates the release idempotently with gh CLI', () => {
  const source = workflow();
  assert.ok(source.includes('gh release view "$tag"'), 'expected an existing-release check');
  assert.ok(
    source.includes('gh release create "$tag" --title "$tag" --verify-tag --generate-notes'),
    'expected gh release create with tag title, --verify-tag and --generate-notes',
  );
});

test('gh release commands resolve the target repository explicitly', () => {
  const calls = workflow().match(/gh release (?:view|create)[^\n]*/g) ?? [];
  assert.equal(calls.length, 2);
  for (const call of calls) assert.match(call, /--repo darkrei08\/github-starred-portfolio/);
});

test('release workflow never commits, pushes or tags', () => {
  const source = workflow();
  assert.doesNotMatch(source, /\bgit (commit|push|tag)\b/);
  assert.doesNotMatch(source, /uses: actions\/checkout/);
});
