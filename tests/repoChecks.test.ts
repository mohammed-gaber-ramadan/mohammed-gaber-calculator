// Repository checks for GR-3 #3 (no KnowledgeCity assets or branding) and GR-6 #1 (no secrets).
// They read the files Git tracks, so the build output and node_modules are never included.
//
// transcripts/ is left out of the secret-pattern check on purpose: the transcripts quote the scan
// patterns themselves and hold long base64 blobs, which would match. They have their own rule in
// CLAUDE.md: each export is scanned for passwords, keys, tokens and the user's email before it is
// committed. package-lock.json is left out too: it holds only package names, registry URLs and integrity
// hashes, which are long random-looking strings. The full Git history was scanned by hand in slice 8; the results are in the README.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { DEMO_ACCOUNTS } from '../src/data';

const tracked = execFileSync('git', ['ls-files'], { encoding: 'utf8' })
  .split('\n')
  .map((line) => line.trim())
  .filter(Boolean)
  // A tracked file deleted from the working tree but not yet staged is skipped.
  .filter((path) => existsSync(path));

const read = (path: string) => readFileSync(path, 'utf8');

const SECRET_PATTERNS: [string, RegExp][] = [
  ['GitHub token', /\b(ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{36}\b/],
  ['GitHub fine-grained token', /\bgithub_pat_[A-Za-z0-9_]{60,}\b/],
  ['Anthropic or OpenAI key', /\bsk-(ant-)?[A-Za-z0-9_-]{32,}\b/],
  ['AWS access key', /\bAKIA[0-9A-Z]{16}\b/],
  ['Slack token', /\bxox[abprs]-[A-Za-z0-9-]{10,}\b/],
  ['Google API key', /\bAIza[0-9A-Za-z_-]{35}\b/],
  ['private key', /-----BEGIN [A-Z ]*PRIVATE KEY-----/],
];

describe('repository checks', () => {
  it('GR-3 #3: the only images are screenshots of this app in docs/screenshots/, so there is no KnowledgeCity asset', () => {
    // docs/screenshots/ holds PNG screenshots of this app for the README, made by scripts/capture-screenshots.mjs.
    const assets = tracked.filter(
      (path) =>
        /\.(png|jpe?g|gif|webp|avif|svg|ico|bmp|mp4|webm|woff2?|ttf|otf|eot)$/i.test(path) &&
        !/^docs\/screenshots\/[a-z0-9-]+\.png$/.test(path),
    );
    // Fonts come from the @fontsource npm packages (Inter, IBM Plex Sans Arabic), not from the repository.
    expect(assets).toEqual([]);
  });

  it('GR-3 #3: the app shows no KnowledgeCity branding; the name appears only in the tokens attribution', () => {
    const mentions = tracked
      .filter((path) => path.startsWith('src/') || path === 'index.html')
      .filter((path) => /knowledge\s*city/i.test(read(path)));
    expect(mentions.sort()).toEqual(['src/ui/theme/tokens.css', 'src/ui/theme/tokens.test.ts']);
  });

  it('GR-6 #1: no tracked file outside transcripts/ contains a token- or key-shaped string', () => {
    const found: string[] = [];
    for (const path of tracked.filter((file) => !file.startsWith('transcripts/') && !file.endsWith('package-lock.json'))) {
      const text = read(path);
      for (const [name, pattern] of SECRET_PATTERNS) {
        if (pattern.test(text)) found.push(`${path}: ${name}`);
      }
    }
    expect(found).toEqual([]);
  });

  it('GR-6 #1: the only passwords in the app code are the two public A.5 demo values', () => {
    const demoPasswords = new Set(DEMO_ACCOUNTS.map((account) => account.password));
    expect([...demoPasswords].sort()).toEqual(['Demo-Approver-2026', 'Demo-Manager-2026']);
    const appCode = tracked.filter((path) => /^src\/.*\.(ts|tsx)$/.test(path) && !/\.test\.tsx?$/.test(path));
    const found = new Set<string>();
    for (const path of appCode) {
      for (const match of read(path).matchAll(/password\s*:\s*(['"`])(.*?)\1/gi)) found.add(match[2] ?? '');
    }
    expect([...found].sort()).toEqual([...demoPasswords].sort());
  });
});
