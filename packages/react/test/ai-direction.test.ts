/**
 * Right-to-left rules for the AI components (docs/guides/ai-accessibility.md):
 * stylesheets use logical properties only, mirror with `:dir(rtl)` on the
 * element (which also works under `dir="auto"`) instead of a `[dir='rtl']`
 * ancestor, and every place a person types or model text is shown lets the
 * text pick its own direction with `dir="auto"`.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOTS = [
  join(__dirname, '../src/components/intelligence'),
  join(__dirname, '../src/patterns/intelligence'),
];

function stylesheets(): string[] {
  return ROOTS.flatMap((root) =>
    readdirSync(root, { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => join(root, entry.name, `${entry.name}.css`)),
  );
}

/** Physical sides: each has a logical property that follows the writing direction. */
const PHYSICAL =
  /(^|[\s;{])((margin|padding|border)-(left|right)(-[a-z]+)?|border-(top|bottom)-(left|right)-radius|left|right)\s*:|(text-align|float|clear)\s*:\s*(left|right)\b/;

describe('AI components: right-to-left', () => {
  it('no stylesheet uses a physical left or right property', () => {
    const found: string[] = [];
    for (const file of stylesheets()) {
      let css: string;
      try {
        css = readFileSync(file, 'utf8');
      } catch {
        continue;
      }
      css.split('\n').forEach((line, i) => {
        if (PHYSICAL.test(line)) found.push(`${file}:${i + 1}: ${line.trim()}`);
      });
    }
    expect(found).toEqual([]);
  });

  it('mirroring uses :dir(rtl) on the element, not a [dir] ancestor', () => {
    const found: string[] = [];
    for (const file of stylesheets()) {
      let css: string;
      try {
        css = readFileSync(file, 'utf8');
      } catch {
        continue;
      }
      css.split('\n').forEach((line, i) => {
        if (/\[dir=/.test(line)) found.push(`${file}:${i + 1}: ${line.trim()}`);
      });
    }
    expect(found).toEqual([]);
  });

  it.each([
    'ai-prompt-input',
    'ai-user-message-edit',
    'ai-inline-prompt',
    'ai-tool-call',
    'ai-reasoning',
    'ai-plan',
    'ai-starter-prompts',
    'ai-error-message',
    'ai-message',
    'ai-tool-approval',
  ])('%s marks typed or model text dir="auto"', (id) => {
    const source = readFileSync(join(ROOTS[0] as string, id, `${id}.tsx`), 'utf8');
    expect(source).toMatch(/dir=("auto"|\{[^}]*'auto'[^}]*\})/);
  });
});
