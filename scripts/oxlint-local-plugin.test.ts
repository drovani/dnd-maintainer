import { spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

interface Diagnostic {
  readonly code?: string;
  readonly filename: string;
}

const REPO_ROOT: string = path.resolve(import.meta.dirname, '..');

const BANNED: readonly (readonly [name: string, rule: string, code: string])[] = [
  ['as never cast', 'no-as-never', 'export const x = id as never;'],
  [
    'dangerouslySetInnerHTML JSX attribute',
    'no-dangerously-set-inner-html',
    'export const x = <p dangerouslySetInnerHTML={{ __html: html }} />;',
  ],
  [
    'dangerouslySetInnerHTML object key',
    'no-dangerously-set-inner-html',
    'export const x = { dangerouslySetInnerHTML: { __html: html } };',
  ],
  [
    'dangerouslySetInnerHTML quoted object key',
    'no-dangerously-set-inner-html',
    "export const x = { 'dangerouslySetInnerHTML': { __html: html } };",
  ],
  ['innerHTML assignment', 'no-html-sink', 'el.innerHTML = html;'],
  ['outerHTML assignment', 'no-html-sink', 'el.outerHTML = html;'],
  ['innerHTML compound assignment', 'no-html-sink', 'el.innerHTML += html;'],
  ['innerHTML string-key assignment', 'no-html-sink', "el['innerHTML'] = html;"],
  ['outerHTML string-key assignment', 'no-html-sink', "el['outerHTML'] = html;"],
  ['innerHTML template-key assignment', 'no-html-sink', 'el[`innerHTML`] = html;'],
  ['Object.assign with innerHTML', 'no-html-sink', 'Object.assign(el, { innerHTML: html });'],
  ['Object.assign with quoted innerHTML', 'no-html-sink', "Object.assign(el, { 'innerHTML': html });"],
  ['insertAdjacentHTML call', 'no-html-sink', "el.insertAdjacentHTML('beforeend', html);"],
  ['insertAdjacentHTML optional call', 'no-html-sink', "el?.insertAdjacentHTML('beforeend', html);"],
  ['insertAdjacentHTML string-key call', 'no-html-sink', "el['insertAdjacentHTML']('beforeend', html);"],
  ['document.write call', 'no-html-sink', 'document.write(html);'],
  ['document.writeln call', 'no-html-sink', 'document.writeln(html);'],
];

const ALLOWED: readonly (readonly [name: string, code: string])[] = [
  ['textContent assignment', 'el.textContent = html;'],
  ['reading innerHTML', 'export const x = el.innerHTML;'],
  ['a variable key that happens to be named innerHTML', 'el[innerHTML] = html;'],
  ['Object.assign without an HTML property', 'Object.assign(el, { title: html });'],
  ['destructuring dangerouslySetInnerHTML', 'export const { dangerouslySetInnerHTML } = props;'],
  ['a cast to another type', 'export const x = id as string;'],
];

const localRulesByFile = new Map<string, readonly string[]>();
let workspace: string;

const localRules = (file: string): readonly string[] => localRulesByFile.get(file) ?? [];

// Lints every snippet in one run, through the real config, so a dropped rule or override fails here too.
beforeAll(() => {
  workspace = mkdtempSync(path.join(tmpdir(), 'oxlint-local-'));
  mkdirSync(path.join(workspace, 'src'));
  mkdirSync(path.join(workspace, 'scripts'));
  symlinkSync(path.join(REPO_ROOT, 'node_modules'), path.join(workspace, 'node_modules'));
  for (const file of ['.oxlintrc.json', 'scripts/oxlint-local-plugin.mjs']) {
    cpSync(path.join(REPO_ROOT, file), path.join(workspace, file));
  }
  BANNED.forEach(([, , code], i) => {
    writeFileSync(path.join(workspace, `src/banned-${i}.tsx`), code);
    writeFileSync(path.join(workspace, `src/banned-${i}.test.tsx`), code);
  });
  ALLOWED.forEach(([, code], i) => writeFileSync(path.join(workspace, `src/allowed-${i}.tsx`), code));

  const oxlint = path.join(REPO_ROOT, 'node_modules/oxlint/bin/oxlint');
  const result = spawnSync(process.execPath, [oxlint, 'src', '--format', 'json'], {
    cwd: workspace,
    encoding: 'utf8',
  });
  if (!result.stdout.trimStart().startsWith('{')) {
    throw new Error(`oxlint did not return JSON (exit ${result.status}): ${result.stdout}${result.stderr}`);
  }
  const report = JSON.parse(result.stdout) as { diagnostics: Diagnostic[]; number_of_files: number };
  // Guards the "allowed" and "exempt" cases, which would pass if nothing were linted.
  expect(report.number_of_files).toBe(BANNED.length * 2 + ALLOWED.length);
  for (const { code, filename } of report.diagnostics) {
    const rule = /^local\((.+)\)$/.exec(code ?? '')?.[1];
    if (!rule) continue;
    const file = path.basename(filename);
    localRulesByFile.set(file, [...localRules(file), rule]);
  }
}, 30_000);

afterAll(() => {
  rmSync(workspace, { recursive: true, force: true });
});

describe('oxlint local plugin', () => {
  it.each(BANNED.map(([name, rule], i) => ({ name, rule, i })))('reports $name via $rule', ({ rule, i }) => {
    expect(localRules(`banned-${i}.tsx`)).toEqual([rule]);
  });

  it.each(BANNED.map(([name], i) => ({ name, i })))('exempts $name in test files', ({ i }) => {
    expect(localRules(`banned-${i}.test.tsx`)).toEqual([]);
  });

  it.each(ALLOWED.map(([name], i) => ({ name, i })))('allows $name', ({ i }) => {
    expect(localRules(`allowed-${i}.tsx`)).toEqual([]);
  });
});
