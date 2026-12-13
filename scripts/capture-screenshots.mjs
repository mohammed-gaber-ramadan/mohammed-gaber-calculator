// Captures the README screenshots into docs/screenshots/.
// Not part of the test suite or CI. Run it by hand after `npm run build`:
//   node scripts/capture-screenshots.mjs
// It starts `vite preview` on port 4173, signs in with the public demo accounts, and saves each screen
// at a device scale factor of 1, so the PNGs stay small. The sign-in shot is clipped to the sign-in
// form, so the demo credentials card is not in the picture.
import { spawn } from 'node:child_process';
import { mkdir } from 'node:fs/promises';
import { chromium } from '@playwright/test';

const BASE = 'http://localhost:4173';
const OUT = 'docs/screenshots';
const LAYLA = { email: 'layla.manager@demo.example', password: 'Demo-Manager-2026' };
const OMAR = { email: 'omar.approver@demo.example', password: 'Demo-Approver-2026' };

const server = spawn(process.execPath, ['node_modules/vite/bin/vite.js', 'preview', '--port', '4173', '--strictPort'], {
  stdio: 'ignore',
});

async function waitForServer() {
  for (let attempt = 0; attempt < 60; attempt += 1) {
    try {
      if ((await fetch(BASE)).ok) return;
    } catch {
      // not up yet
    }
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  throw new Error('vite preview did not start');
}

async function signIn(page, who) {
  await page.locator('input[type="email"]').fill(who.email);
  await page.locator('input[type="password"]').fill(who.password);
  await page.locator('form button[type="submit"]').click();
  await page.waitForURL(/#\/(plans|approvals)/);
  await page.waitForTimeout(300);
}

const LABELS = {
  en: { name: 'Plan name', team: 'Team size', budget: /^Budget/, course: 'Course name', cost: /^Cost per learner/, learners: 'Learners', add: 'Add course' },
  ar: { name: 'اسم الخطة', team: 'حجم الفريق', budget: /^الميزانية/, course: 'اسم الدورة', cost: /^التكلفة لكل متعلّم/, learners: 'عدد المتعلّمين', add: 'إضافة دورة' },
};

/** Opens New plan and types Plan E (Appendix A.2) with a budget of 30,000, so the results show an overspend. */
async function typePlanE(page, language) {
  const l = LABELS[language];
  await page.goto(`${BASE}/#/plans/new`);
  await page.getByLabel(l.name, { exact: true }).fill('Sales onboarding');
  await page.getByLabel(l.team, { exact: true }).fill('25');
  await page.getByLabel(l.budget).fill('30,000');
  await page.getByLabel(l.course, { exact: true }).nth(0).fill('Leadership Essentials');
  await page.getByLabel(l.cost).nth(0).fill('1,200');
  await page.getByLabel(l.learners, { exact: true }).nth(0).fill('25');
  await page.getByRole('button', { name: l.add, exact: true }).click();
  await page.getByLabel(l.course, { exact: true }).nth(1).fill('Excel for Analysts');
  await page.getByLabel(l.cost).nth(1).fill('800');
  await page.getByLabel(l.learners, { exact: true }).nth(1).fill('10');
  await page.getByLabel(l.learners, { exact: true }).nth(1).blur();
  await page.evaluate(() => window.scrollTo(0, 0));
}

async function shot(page, name) {
  await page.waitForTimeout(300);
  await page.screenshot({ path: `${OUT}/${name}.png` });
  console.log(`saved ${OUT}/${name}.png`);
}

async function session(browser, { locale, width, height }, steps) {
  const context = await browser.newContext({ locale, viewport: { width, height }, deviceScaleFactor: 1 });
  const page = await context.newPage();
  await page.goto(`${BASE}/#/sign-in`);
  await steps(page);
  await context.close();
}

try {
  await mkdir(OUT, { recursive: true });
  await waitForServer();
  const browser = await chromium.launch();
  const desktop = { locale: 'en-US', width: 1280, height: 800 };

  await session(browser, desktop, async (page) => {
    // Sign-in, clipped to the header and the sign-in form only.
    const form = page.locator('main .card').first();
    const box = await form.boundingBox();
    await page.screenshot({ path: `${OUT}/sign-in.png`, clip: { x: 0, y: 0, width: 1280, height: Math.ceil(box.y + box.height + 24) } });
    console.log(`saved ${OUT}/sign-in.png`);

    await signIn(page, LAYLA);
    await shot(page, 'my-plans');
    await typePlanE(page, 'en');
    await shot(page, 'plan-editor');
    await page.getByRole('button', { name: 'How to use', exact: true }).click();
    await page.locator('[data-testid="guide-dialog"]').waitFor();
    await shot(page, 'how-to-use');
  });

  await session(browser, desktop, async (page) => {
    await signIn(page, OMAR);
    await shot(page, 'approver-awaiting');
    await page.goto(`${BASE}/#/plans/sample-layla-submitted`);
    await page.locator('[data-testid="total-cost"]').waitFor();
    await shot(page, 'approver-review');
  });

  await session(browser, { ...desktop, locale: 'ar-EG' }, async (page) => {
    await signIn(page, LAYLA);
    await shot(page, 'ar-my-plans');
    await typePlanE(page, 'ar');
    await shot(page, 'ar-plan-editor');
  });

  await session(browser, { locale: 'en-US', width: 360, height: 760 }, async (page) => {
    await signIn(page, LAYLA);
    await typePlanE(page, 'en');
    await shot(page, 'mobile-plan-editor');
  });

  await browser.close();
} finally {
  server.kill();
}
