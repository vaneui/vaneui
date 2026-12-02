/**
 * @jest-environment node
 */
import { execFileSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import ts from 'typescript';

/**
 * The build prepends 'use client' to every module that imports React itself at runtime
 * (`useClientPlugin` in rollup.config.mjs): hooks, context and forwardRef come from there. A React
 * Server Component that reads `defaultTheme.<node>` (a docs site building its props tables, for
 * example) gets a client reference instead of the theme when the theme module, or a module it
 * imports, carries the directive. JSX alone does not count: `react/jsx-runtime` also runs in a
 * Server Component, so the icon parts (checkbox check, radio dot, select chevron, ...) may keep
 * their SVG in the theme module.
 */

const COMPONENTS_DIR = path.join(__dirname, '..');
const REPO_ROOT = path.join(__dirname, '..', '..', '..');
const RUNTIME_REACT_IMPORT = /^import\s+(?!type\b)[^;]*\bfrom\s+['"]react['"]/m;
const LOCAL_IMPORT = /^(?:import|export)\s+(?!type\b)[^;]*?\bfrom\s+['"](\.{1,2}\/[^'"]+)['"]/gm;

function themeModules(): string[] {
  const source = fs.readFileSync(path.join(COMPONENTS_DIR, 'defaultTheme.ts'), 'utf8');
  return [...source.matchAll(/from '\.\/(ui\/[^']+)'/g)].map(match => match[1]);
}

/** The source file of an import specifier, like the bundler resolves it */
function resolveModule(base: string): string {
  for (const candidate of [`${base}.ts`, `${base}.tsx`, path.join(base, 'index.ts'), path.join(base, 'index.tsx')]) {
    if (fs.existsSync(candidate)) return candidate;
  }
  throw new Error(`cannot resolve ${base}`);
}

/** The theme modules and every module they import at runtime, as source files */
function themeModuleGraph(): string[] {
  const seen = new Set<string>();
  const queue = themeModules().map(module => resolveModule(path.join(COMPONENTS_DIR, module)));
  while (queue.length > 0) {
    const file = queue.pop()!;
    if (seen.has(file)) continue;
    seen.add(file);
    for (const match of fs.readFileSync(file, 'utf8').matchAll(LOCAL_IMPORT)) {
      queue.push(resolveModule(path.join(path.dirname(file), match[1])));
    }
  }
  return [...seen].sort();
}

/** A module compiled one file at a time like the build does (`jsx: react-jsx`, type-only imports dropped) */
function compile(file: string): string {
  return ts.transpileModule(fs.readFileSync(file, 'utf8'), {
    fileName: file,
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2019, jsx: ts.JsxEmit.ReactJSX },
  }).outputText;
}

/** Runs the build's own 'use client' plugin from rollup.config.mjs on each chunk: true where it adds the directive */
function marksClient(chunks: string[]): boolean[] {
  const script = `
    import { readFileSync } from 'node:fs';
    const { default: configs } = await import('./rollup.config.mjs');
    const plugin = [configs].flat().flatMap(config => config.plugins).find(p => p && p.name === 'use-client');
    const chunks = JSON.parse(readFileSync(0, 'utf8'));
    process.stdout.write(JSON.stringify(chunks.map(code => plugin.renderChunk(code) != null)));
  `;
  const out = execFileSync(process.execPath, ['--input-type=module', '-e', script], {
    cwd: REPO_ROOT,
    input: JSON.stringify(chunks),
  });
  return JSON.parse(out.toString());
}

describe('theme modules stay readable from React Server Components', () => {
  const modules = themeModules();

  it('finds the theme modules that defaultTheme imports', () => {
    expect(modules.length).toBeGreaterThan(50);
    expect(modules).toContain('ui/avatar/defaultAvatarTheme');
    expect(modules).toContain('ui/checkbox/defaultCheckboxCheckTheme');
  });

  it.each(modules)('%s has no runtime React import', module => {
    const source = fs.readFileSync(resolveModule(path.join(COMPONENTS_DIR, module)), 'utf8');
    expect(source).not.toMatch(RUNTIME_REACT_IMPORT);
  });

  it('the build marks none of them, nor a module they import, as a client module', () => {
    const files = themeModuleGraph();
    // the graph reaches past the theme files into the mappers, classes and icon modules
    expect(files.length).toBeGreaterThan(modules.length);
    expect(files.some(file => file.endsWith('avatarFallbackIcon.tsx'))).toBe(true);
    // a component module, compiled the same way, is marked: the check below can fail
    const component = path.join(COMPONENTS_DIR, 'ui/checkbox/Checkbox.tsx');
    const marked = marksClient([...files, component].map(compile));
    expect(marked[marked.length - 1]).toBe(true);
    const clientModules = files.filter((_file, i) => marked[i]).map(file => path.relative(COMPONENTS_DIR, file));
    expect(clientModules).toEqual([]);
  });

  it('the build marks a chunk that imports React itself, and not one that only imports the JSX runtime', () => {
    const chunks: Array<[string, boolean]> = [
      ["import { jsx } from 'react/jsx-runtime';\nconst icon = () => jsx('svg', {});", false],
      ["'use strict';\nvar jsxRuntime = require('react/jsx-runtime');", false],
      ["import { jsx } from 'react/jsx-runtime';\nimport React, { forwardRef } from 'react';", true],
      ['import * as React from "react";', true],
      ["'use strict';\nvar React = require('react');", true],
    ];
    expect(marksClient(chunks.map(([code]) => code))).toEqual(chunks.map(([, client]) => client));
  });
});
