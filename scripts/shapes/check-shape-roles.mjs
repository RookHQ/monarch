/**
 * `npm run shapes:check` (part of `npm run verify`).
 *
 * One corner rule on web, iOS and Android (docs/guides/theming.md (Shape)):
 * things you press or pick are pills, things you type into are 12, things
 * that hold content are 16, dialogs and sheets 20, rows 8.
 *
 * registry/shape-roles.json lists the components that carry each role. On the
 * web the listed rule must set `border-radius: var(--mn-shape-<role>)`; on
 * iOS and Android the listed file must use the role's shape.
 */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const contract = JSON.parse(readFileSync(join(root, 'registry/shape-roles.json'), 'utf8'));
const ROLES = new Set(['action', 'field', 'surface', 'overlay', 'row']);
const problems = [];

const read = (file) => {
  try {
    return readFileSync(join(root, file), 'utf8');
  } catch {
    problems.push(`${file}: missing`);
    return null;
  }
};

/** Every `border-radius` value set by a rule whose selector list is exactly `selector`. */
function radiiOf(css, selector) {
  const clean = css.replace(/\/\*[\s\S]*?\*\//g, ' ');
  const values = [];
  for (const m of clean.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    if (m[1].split(/\s+/).join(' ').trim() !== selector) continue;
    for (const d of m[2].matchAll(/border-radius\s*:\s*([^;]+);/g)) values.push(d[1].trim());
  }
  return values;
}

for (const { file, selector, role } of contract.web) {
  if (!ROLES.has(role)) problems.push(`${file}: unknown role ${role}`);
  const css = read(file);
  if (css === null) continue;
  const want = `var(--mn-shape-${role})`;
  const radii = radiiOf(css, selector);
  if (!radii.includes(want)) {
    problems.push(
      `${file} ${selector}: border-radius must be ${want} (found ${radii.join(', ') || 'none'})`,
    );
  }
}

for (const platform of ['ios', 'android']) {
  for (const { file, contains, role } of contract[platform]) {
    if (!ROLES.has(role)) problems.push(`${file}: unknown role ${role}`);
    const source = read(file);
    if (source !== null && !source.includes(contains)) {
      problems.push(`${file}: the ${role} shape must use ${contains}`);
    }
  }
}

if (problems.length > 0) {
  console.error(`Shape roles: ${problems.length} problem(s)\n  ${problems.join('\n  ')}`);
  process.exit(1);
}
const total = contract.web.length + contract.ios.length + contract.android.length;
console.log(`Shape roles: ${total} components follow the rule on web, iOS and Android.`);
