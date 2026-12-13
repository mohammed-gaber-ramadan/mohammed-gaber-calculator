// @vitest-environment node
import { ESLint } from 'eslint';
import tseslint from 'typescript-eslint';
import { describe, expect, it, vi } from 'vitest';

// The first lint loads ESLint and every plugin; under a full parallel run that can exceed
// Vitest's 5 s default, so this file gets more time.
vi.setConfig({ testTimeout: 30_000 });

// Lints source text as if it lived at the given path, so each layer's rules apply.
// Type-aware rules are switched off here: the files do not exist on disk.
const eslint = new ESLint({ overrideConfig: [tseslint.configs.disableTypeChecked] });

async function ruleIds(filePath: string, code: string): Promise<string[]> {
  const [result] = await eslint.lintText(code, { filePath });
  return (result?.messages ?? []).map((message) => message.ruleId ?? 'parse-error');
}

describe('layer rules (CLAUDE.md architecture)', () => {
  it.each([
    ['src/domain/x.ts', "import { useState } from 'react';\nexport const s = useState;\n"],
    ['src/domain/x.ts', "import { x } from '../ui/y';\nexport const z = x;\n"],
    ['src/domain/x.ts', "import { x } from '../workflow/y';\nexport const z = x;\n"],
    ['src/domain/x.ts', "import { x } from '../data/y';\nexport const z = x;\n"],
    ['src/workflow/x.ts', "import { x } from '../data/localStorage';\nexport const z = x;\n"],
    ['src/workflow/x.ts', "import { x } from '../ui/y';\nexport const z = x;\n"],
    ['src/data/x.ts', "import { x } from '../workflow/y';\nexport const z = x;\n"],
    ['src/data/x.ts', "import { x } from '../ui/y';\nexport const z = x;\n"],
    ['src/domain/x.ts', "import { readFileSync } from 'node:fs';\nexport const r = readFileSync;\n"],
    ['src/workflow/x.ts', "import { readFileSync } from 'fs';\nexport const r = readFileSync;\n"],
    ['src/domain/x.ts', "import { x } from '../main';\nexport const z = x;\n"],
  ])('forbids %s importing: %s', async (filePath, code) => {
    expect(await ruleIds(filePath, code)).toContain('no-restricted-imports');
  });

  it.each([
    ['src/domain/x.ts', 'export const v = localStorage.getItem("k");\n'],
    ['src/workflow/x.ts', 'export const v = window.location.href;\n'],
    ['src/domain/x.ts', 'export const v = globalThis.localStorage;\n'],
    ['src/workflow/x.ts', 'export const v = location.href;\n'],
  ])('forbids browser APIs in %s', async (filePath, code) => {
    expect(await ruleIds(filePath, code)).toContain('no-restricted-globals');
  });

  it.each([
    ['src/workflow/x.ts', "import { x } from '../domain/money';\nexport const z = x;\n"],
    ['src/data/x.ts', "import { x } from '../domain/money';\nexport const z = x;\n"],
    ['src/ui/x.ts', "import { x } from '../workflow/y';\nimport { y } from '../data/z';\nexport const z = [x, y];\n"],
  ])('allows %s importing: %s', async (filePath, code) => {
    expect(await ruleIds(filePath, code)).not.toContain('no-restricted-imports');
  });

  it('forbids dangerouslySetInnerHTML (CLAUDE.md: user text is rendered as text)', async () => {
    const code = 'export const A = ({ h }: { h: string }) => <div dangerouslySetInnerHTML={{ __html: h }} />;\n';
    expect(await ruleIds('src/ui/x.tsx', code)).toContain('react/no-danger');
  });
});
