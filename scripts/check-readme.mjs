#!/usr/bin/env node

import { readFile, realpath } from 'node:fs/promises';
import path from 'node:path';

const root = path.resolve(new URL('..', import.meta.url).pathname);
const targets = process.argv.slice(2);
if (targets.length === 0) targets.push('README.md', 'profile/README.md');

const rootReal = await realpath(root);
const failures = [];
for (const relative of targets) {
  if (path.isAbsolute(relative) || relative.split(/[\\/]+/).includes('..')) {
    failures.push(`${relative}: target must stay inside the repository`);
    continue;
  }
  const file = path.resolve(root, relative);
  const fileReal = await realpath(file);
  if (fileReal !== rootReal && !fileReal.startsWith(`${rootReal}${path.sep}`)) {
    failures.push(`${relative}: target resolves outside the repository`);
    continue;
  }
  const text = await readFile(fileReal, 'utf8');
  const headings = [...text.matchAll(/^(#{1,6})\s+.+$/gm)].map((match) => match[1].length);
  if (headings.length === 0 || headings[0] !== 1) failures.push(`${relative}: first heading must be level 1`);
  if (headings.slice(1).some((level, index) => level > headings[index] + 1)) failures.push(`${relative}: heading levels skip a level`);
  let mermaidOpen = false;
  for (const line of text.split('\n')) {
    if (line.trim() === '```mermaid') mermaidOpen = !mermaidOpen;
    else if (mermaidOpen && line.trim() === '```') mermaidOpen = false;
  }
  if (mermaidOpen) failures.push(`${relative}: Mermaid fence count is not balanced`);
  if (/<svg\b/i.test(text)) failures.push(`${relative}: inline SVG is not allowed; use a reviewed raster asset or Mermaid`);
  for (const image of text.matchAll(/<img\b[^>]*>/gi)) {
    if (!/\balt\s*=\s*["'][^"']+\S[^"']*["']/i.test(image[0])) failures.push(`${relative}: every image needs descriptive alt text`);
  }
  if (/data:image\//i.test(text)) failures.push(`${relative}: data URI images are not allowed`);
}

if (failures.length > 0) {
  console.error(failures.join('\n'));
  process.exit(1);
}
console.log(`README checks passed for ${targets.length} file(s).`);
