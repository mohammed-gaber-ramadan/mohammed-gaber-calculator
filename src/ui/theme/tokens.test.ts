// @vitest-environment node
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { contrastRatio, parseColorTokens } from './contrast';

const themeDir = join(process.cwd(), 'src', 'ui', 'theme');
const tokens = parseColorTokens(readFileSync(join(themeDir, 'tokens.css'), 'utf8'));

function token(name: string): string {
  const value = tokens.get(name);
  if (!value) throw new Error(`Missing token --${name}`);
  return value;
}

// Text on its background: at least 4.5:1 (GR-3 #4).
const textPairs: [string, string][] = [
  ['color-text', 'color-surface'],
  ['color-text', 'color-surface-subtle'],
  ['color-text-muted', 'color-surface'],
  ['color-text-muted', 'color-surface-subtle'],
  ['color-text-inverse', 'color-navy'],
  ['color-text-inverse', 'color-primary'],
  ['color-text-inverse', 'color-primary-hover'],
  ['color-text-inverse', 'color-accent'],
  ['color-text-inverse', 'color-accent-hover'],
  ['color-primary', 'color-surface'],
  ['color-danger', 'color-surface'],
  ['color-danger', 'color-danger-surface'],
  ['color-success', 'color-success-surface'],
  ['color-warning', 'color-warning-surface'],
];

// Interface parts such as field borders and focus rings: at least 3:1 (GR-3 #4).
const uiPairs: [string, string][] = [
  ['color-border-strong', 'color-surface'],
  ['color-focus', 'color-surface'],
  ['color-focus', 'color-surface-subtle'],
  ['color-text-inverse', 'color-navy'],
];

describe('design tokens (GR-3 groundwork)', () => {
  it.each(textPairs)('GR-3 #4: text --%s on --%s is at least 4.5:1', (fg, bg) => {
    expect(contrastRatio(token(fg), token(bg))).toBeGreaterThanOrEqual(4.5);
  });

  it.each(uiPairs)('GR-3 #4: interface part --%s on --%s is at least 3:1', (fg, bg) => {
    expect(contrastRatio(token(fg), token(bg))).toBeGreaterThanOrEqual(3);
  });

  it('GR-3 #2: the tokens file credits KnowledgeCity and names both fonts', () => {
    const css = readFileSync(join(themeDir, 'tokens.css'), 'utf8');
    expect(css).toMatch(/inspired by KnowledgeCity's public website/);
    expect(css).toMatch(/English: Inter/);
    expect(css).toMatch(/Arabic: +IBM Plex Sans Arabic/);
  });

  it('GR-3 #1: no UI source file outside tokens.css uses a literal colour', () => {
    const literal = /#[0-9a-f]{3,8}\b|\brgba?\(|\bhsla?\(/i;
    const offenders = listFiles(join(process.cwd(), 'src', 'ui'))
      .filter((file) => /\.(css|tsx?)$/.test(file))
      .filter((file) => !file.endsWith('tokens.css') && !/\.test\.tsx?$/.test(file))
      .filter((file) => literal.test(readFileSync(file, 'utf8')));
    expect(offenders).toEqual([]);
  });

  it('GR-3 #1: colour properties in UI CSS use only tokens or colour-free keywords', () => {
    const colourProperty = /color|background|border|outline|fill|stroke|shadow/;
    const allowed = /^(transparent|currentcolor|inherit|initial|unset|none|solid|dashed|dotted)$/i;
    const offenders: string[] = [];
    for (const file of listFiles(join(process.cwd(), 'src', 'ui'))) {
      if (!file.endsWith('.css') || file.endsWith('tokens.css')) continue;
      const css = readFileSync(file, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
      for (const [, property = '', value = ''] of css.matchAll(/([a-z-]+)\s*:\s*([^;{}]+);/gi)) {
        if (!colourProperty.test(property)) continue;
        const leftover = value
          .replace(/var\([^)]*\)/g, ' ')
          .split(/\s+/)
          .filter((word) => word !== '' && !allowed.test(word) && !/^-?[\d.]+(px|rem|em|%)?$/.test(word));
        if (leftover.length > 0) offenders.push(`${file}: ${property}: ${value.trim()}`);
      }
    }
    expect(offenders).toEqual([]);
  });

  it('contrastRatio rejects a value that is not #rrggbb', () => {
    expect(() => contrastRatio('red', '#ffffff')).toThrow(/#rrggbb/);
  });
});

function listFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((entry) => {
    const path = join(dir, entry);
    return statSync(path).isDirectory() ? listFiles(path) : [path];
  });
}
