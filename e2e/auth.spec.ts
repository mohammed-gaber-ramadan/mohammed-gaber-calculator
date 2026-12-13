// Slice 3: sign-in, sign-out and access (S-12, S-20, DR-3, DR-1 #1, A.5), in English and Arabic.
import { expect, test, type Page } from '@playwright/test';
import { ar } from '../src/ui/i18n/ar';
import { en } from '../src/ui/i18n/en';
import { collectPageErrors, expectNoHorizontalScroll, expectNoSeriousAxeViolations } from './helpers/page-checks';

const MANAGER = { name: 'Layla Hassan', email: 'layla.manager@demo.example', password: 'Demo-Manager-2026' };
const APPROVER = { name: 'Omar Saeed', email: 'omar.approver@demo.example', password: 'Demo-Approver-2026' };

const TEXT = {
  en: {
    locale: 'en-US',
    signIn: 'Sign in',
    email: 'Email',
    password: 'Password',
    signOut: 'Sign out',
    demoHeading: 'Public demo credentials, not secret',
    useAccount: (name: string) => `Use ${name}’s account`,
    empty: 'Enter your email and password.',
    incorrect: 'Email or password is incorrect.',
    roleManager: 'L&D Manager',
    roleApprover: 'Finance/HR Approver',
    myPlans: 'My plans',
    newPlan: 'New plan',
    awaiting: 'Awaiting decision',
    noAccess: 'You don’t have access to this page.',
    backToMyPlans: 'Back to my plans',
    backToAwaiting: 'Back to Awaiting decision',
    notFound: 'Plan not found',
  },
  ar: {
    locale: 'ar-EG',
    signIn: 'تسجيل الدخول',
    email: 'البريد الإلكتروني',
    password: 'كلمة المرور',
    signOut: 'تسجيل الخروج',
    demoHeading: 'بيانات دخول تجريبية عامة، وليست سرية',
    useAccount: (name: string) => `استخدام حساب ${name}`,
    empty: 'أدخل بريدك الإلكتروني وكلمة المرور.',
    incorrect: 'البريد الإلكتروني أو كلمة المرور غير صحيحة.',
    roleManager: 'مدير التعلم والتطوير',
    roleApprover: 'معتمِد المالية والموارد البشرية',
    myPlans: 'خططي',
    newPlan: 'خطة جديدة',
    awaiting: 'بانتظار القرار',
    noAccess: 'ليس لديك صلاحية الوصول إلى هذه الصفحة.',
    backToMyPlans: 'العودة إلى خططي',
    backToAwaiting: 'العودة إلى «بانتظار القرار»',
    notFound: 'الخطة غير موجودة',
  },
} as const;

// Sample plans (DR-1): Layla's draft, and Karim's draft and submitted plan.
const LAYLA_DRAFT = { id: 'sample-layla-draft', name: 'Customer service refresh' };
const KARIM_DRAFT = { id: 'sample-karim-draft', name: 'Warehouse safety refresher' };
const KARIM_SUBMITTED = { id: 'sample-karim-submitted', name: 'برنامج تطوير المشرفين' };

const heading = (page: Page) => page.getByRole('heading', { level: 1 });

for (const language of ['en', 'ar'] as const) {
  const t = TEXT[language];

  test.describe(`sign-in and access, ${language}`, () => {
    test.use({ locale: t.locale });

    async function signInWith(page: Page, account: { name: string }) {
      await page.goto('/');
      await page.getByRole('button', { name: t.useAccount(account.name) }).click();
      await page.getByRole('button', { name: t.signIn, exact: true }).click();
    }

    async function checkScreen(page: Page) {
      await expectNoSeriousAxeViolations(page);
      await expectNoHorizontalScroll(page);
    }

    test('DR-3 #1, #3: the sign-in screen shows both public demo accounts, and choosing one fills the form', async ({
      page,
    }) => {
      const errors = collectPageErrors(page);
      await page.goto('/');
      await expect(page.locator('html')).toHaveAttribute('lang', language);
      await expect(heading(page)).toHaveText(t.signIn);
      await expect(page.getByRole('heading', { level: 2, name: t.demoHeading })).toBeVisible();
      for (const account of [MANAGER, APPROVER]) {
        await expect(page.getByText(account.email, { exact: true })).toBeVisible();
        await expect(page.getByText(account.password, { exact: true })).toBeVisible();
      }
      await checkScreen(page);

      await page.getByRole('button', { name: t.useAccount(APPROVER.name) }).click();
      await expect(page.getByLabel(t.email)).toHaveValue(APPROVER.email);
      await expect(page.getByLabel(t.password)).toHaveValue(APPROVER.password);
      expect(errors).toEqual([]);
    });

    test('S-12 #1, DR-1 #1: the manager lands on My plans with name and role in the header; sample plans are loaded', async ({
      page,
    }) => {
      const errors = collectPageErrors(page);
      await signInWith(page, MANAGER);
      await expect(heading(page)).toHaveText(t.myPlans);
      await expect(page).toHaveURL(/#\/plans$/);
      const header = page.getByRole('banner');
      await expect(header.getByText(MANAGER.name)).toBeVisible();
      await expect(header.getByText(t.roleManager)).toBeVisible();
      expect(await page.evaluate(() => localStorage.getItem('tbc.sampleLoaded'))).not.toBeNull();
      await checkScreen(page);
      expect(errors).toEqual([]);
    });

    test('S-20 #1: the Approver lands on Awaiting decision with name and role in the header', async ({ page }) => {
      await signInWith(page, APPROVER);
      await expect(heading(page)).toHaveText(t.awaiting);
      await expect(page).toHaveURL(/#\/approvals$/);
      await expect(page.getByRole('banner').getByText(APPROVER.name)).toBeVisible();
      await expect(page.getByRole('banner').getByText(t.roleApprover)).toBeVisible();
      await checkScreen(page);
    });

    test('S-12 #2, S-20 #2: a wrong password keeps the email, clears the password, and a corrected one signs in', async ({
      page,
    }) => {
      await page.goto('/');
      await page.getByLabel(t.email).fill(APPROVER.email);
      await page.getByLabel(t.password).fill(MANAGER.password);
      await page.getByRole('button', { name: t.signIn, exact: true }).click();

      await expect(page.getByRole('alert')).toHaveText(t.incorrect);
      await expect(page.getByLabel(t.email)).toHaveValue(APPROVER.email);
      await expect(page.getByLabel(t.password)).toHaveValue('');
      await expect(page.getByLabel(t.password)).toBeFocused();
      await expect(heading(page)).toHaveText(t.signIn);
      await checkScreen(page);

      await page.getByLabel(t.password).fill(APPROVER.password);
      await page.getByRole('button', { name: t.signIn, exact: true }).click();
      await expect(heading(page)).toHaveText(t.awaiting);
    });

    test('S-12 #3: an empty email or password asks for both', async ({ page }) => {
      await page.goto('/');
      await page.getByRole('button', { name: t.signIn, exact: true }).click();
      await expect(page.getByRole('alert')).toHaveText(t.empty);
      await page.getByLabel(t.email).fill(MANAGER.email);
      await page.getByRole('button', { name: t.signIn, exact: true }).click();
      await expect(page.getByRole('alert')).toHaveText(t.empty);
      await expect(page.getByLabel(t.password)).toBeFocused();
    });

    test('S-12 #4: after a reload the manager is still signed in on the same screen', async ({ page }) => {
      await signInWith(page, MANAGER);
      await page.goto(`/#/plans/${LAYLA_DRAFT.id}`);
      await expect(heading(page)).toHaveText(LAYLA_DRAFT.name);
      await page.reload();
      await expect(heading(page)).toHaveText(LAYLA_DRAFT.name);
      await checkScreen(page);
    });

    test('S-12 #5, S-20 #6: after sign-out, Back and direct addresses show only the sign-in screen', async ({ page }) => {
      await signInWith(page, MANAGER);
      await page.goto(`/#/plans/${LAYLA_DRAFT.id}`);
      await expect(heading(page)).toHaveText(LAYLA_DRAFT.name);

      await page.getByRole('button', { name: t.signOut }).click();
      await expect(heading(page)).toHaveText(t.signIn);
      await expect(page).toHaveURL(/#\/sign-in$/);

      await page.goBack();
      await expect(heading(page)).toHaveText(t.signIn);
      await expect(page.getByText(LAYLA_DRAFT.name)).toHaveCount(0);

      await page.goto(`/#/plans/${LAYLA_DRAFT.id}`);
      await expect(heading(page)).toHaveText(t.signIn);
      await expect(page.getByText(LAYLA_DRAFT.name)).toHaveCount(0);
      expect(await page.evaluate(() => localStorage.getItem('tbc.session'))).toBeNull();
    });

    test('S-12 #6: signed out, a plan or screen address shows the sign-in screen and no plan data', async ({ page }) => {
      // Load the samples first, so the plan exists in storage.
      await signInWith(page, MANAGER);
      await page.getByRole('button', { name: t.signOut }).click();
      for (const address of [`/#/plans/${LAYLA_DRAFT.id}`, '/#/plans', '/#/approvals', '/#/plans/new']) {
        await page.goto(address);
        await expect(heading(page)).toHaveText(t.signIn);
        await expect(page.getByText(LAYLA_DRAFT.name)).toHaveCount(0);
      }
    });

    test('S-12 #7, S-20 #5: the manager cannot see the other manager’s plan, and sees no Approve or Return control', async ({
      page,
    }) => {
      await signInWith(page, MANAGER);
      await page.goto(`/#/plans/${KARIM_DRAFT.id}`);
      await expect(heading(page)).toHaveText(t.notFound);
      await expect(page.getByText(KARIM_DRAFT.name)).toHaveCount(0);
      await checkScreen(page);

      await page.goto(`/#/plans/${LAYLA_DRAFT.id}`);
      await expect(heading(page)).toHaveText(LAYLA_DRAFT.name);
      // Any button naming approve or return, except the manager's own Submit and Resubmit (slice 5).
      const own = [en.submitForApproval, en.resubmitForApproval, ar.submitForApproval, ar.resubmitForApproval];
      const names = await page.getByRole('button').evaluateAll((buttons) => buttons.map((b) => b.textContent.trim()));
      expect(names.filter((name) => !own.includes(name) && /approve|return|اعتماد|إعادة/i.test(name))).toEqual([]);
    });

    test('S-12 #8, S-20 #5: the manager opening an Approver address sees no access and a link back to My plans', async ({
      page,
    }) => {
      await signInWith(page, MANAGER);
      await page.goto('/#/approvals');
      await expect(heading(page)).toHaveText(t.noAccess);
      await checkScreen(page);
      await page.getByRole('link', { name: t.backToMyPlans }).click();
      await expect(heading(page)).toHaveText(t.myPlans);
    });

    test('S-20 #3: the Approver opening the plan editor or the manager list sees no access and no plan controls', async ({
      page,
    }) => {
      await signInWith(page, APPROVER);
      for (const address of ['/#/plans', '/#/plans/new']) {
        await page.goto(address);
        await expect(heading(page)).toHaveText(t.noAccess);
        await expect(page.getByRole('link', { name: t.backToAwaiting })).toHaveAttribute('href', '#/approvals');
        // Only the header's language switch and sign-out are buttons on this screen.
        await expect(page.getByRole('main').getByRole('button')).toHaveCount(0);
        await expect(page.getByRole('main').getByRole('textbox')).toHaveCount(0);
      }
      await checkScreen(page);
    });

    test('S-20 #4: the Approver cannot open a Draft, but can open a Submitted plan', async ({ page }) => {
      await signInWith(page, APPROVER);
      await page.goto(`/#/plans/${KARIM_DRAFT.id}`);
      await expect(heading(page)).toHaveText(t.notFound);
      await expect(page.getByText(KARIM_DRAFT.name)).toHaveCount(0);

      await page.goto(`/#/plans/${KARIM_SUBMITTED.id}`);
      await expect(heading(page)).toHaveText(KARIM_SUBMITTED.name);
      await checkScreen(page);
    });
  });
}
