// DR-3 #2, #4: the demo credentials in the code, the README and Appendix A.5 all match.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { DEMO_ACCOUNTS, DEMO_APPROVER, DEMO_MANAGER } from '../src/data';

const readme = readFileSync(resolve(process.cwd(), 'README.md'), 'utf8');
const stories = readFileSync(resolve(process.cwd(), 'docs/user-stories.md'), 'utf8');

function section(text: string, heading: string): string {
  const start = text.indexOf(heading);
  expect(start, `heading "${heading}"`).toBeGreaterThanOrEqual(0);
  const next = text.indexOf('\n#', start + heading.length);
  return text.slice(start, next === -1 ? undefined : next);
}

describe('demo credentials', () => {
  it('there are exactly the two A.5 accounts: Layla the manager and Omar the Approver', () => {
    expect(DEMO_ACCOUNTS.map((account) => account.person)).toEqual([DEMO_MANAGER, DEMO_APPROVER]);
  });

  it('DR-3 #2, #4: the README lists each account under "Public demo credentials, not secret"', () => {
    const credentials = section(readme, '## Demo credentials');
    expect(credentials).toContain('Public demo credentials, not secret');
    for (const { email, password, person } of DEMO_ACCOUNTS) {
      const row = credentials.split('\n').find((line) => line.includes(`\`${email}\``));
      expect(row, `README row for ${email}`).toBeDefined();
      expect(row).toContain(`\`${password}\``);
      expect(row).toContain(person.name);
    }
  });

  it('DR-3 #4: Appendix A.5 names the same emails and passwords', () => {
    const appendix = section(stories, '### A.5 Accounts and access');
    for (const { email, password } of DEMO_ACCOUNTS) {
      expect(appendix).toContain(`\`${email}\``);
      expect(appendix).toContain(`\`${password}\``);
    }
  });
});
