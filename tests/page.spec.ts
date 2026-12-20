import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import cv from '../src/data/cv.json' with { type: 'json' };

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./');
});

test('shows name, role and both downloads without scrolling', async ({ page }) => {
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(cv.name);
  await expect(page.getByText(cv.role).first()).toBeInViewport();
  await expect(page.getByRole('link', { name: 'Download PDF' }).first()).toBeInViewport();
  await expect(page.getByRole('link', { name: 'Download DOCX' }).first()).toBeInViewport();
});

for (const format of ['PDF', 'DOCX']) {
  test(`downloads the ${format}`, async ({ page }) => {
    const download = page.waitForEvent('download');
    await page.getByRole('link', { name: `Download ${format}` }).first().click();
    expect((await download).suggestedFilename()).toBe(`Ivan_Protsyk_Senior_QA_Automation.${format.toLowerCase()}`);
  });
}

test('expands a check to show its evidence', async ({ page }) => {
  const check = cv.checks[1];
  const evidence = page.getByRole('listitem').filter({ hasText: check.evidence[0] });
  await expect(evidence).toBeHidden();
  await page.getByText(check.title, { exact: true }).click();
  await expect(evidence).toBeVisible();
});

test('links to email and LinkedIn', async ({ page }) => {
  await expect(page.getByRole('link', { name: cv.email })).toHaveAttribute('href', `mailto:${cv.email}`);
  await expect(page.getByRole('link', { name: 'LinkedIn' })).toHaveAttribute('href', cv.linkedin);
});

test('has no horizontal scrolling', async ({ page }) => {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});

for (const colorScheme of ['light', 'dark'] as const) {
  test(`has no accessibility violations in ${colorScheme} mode`, async ({ page }) => {
    await page.emulateMedia({ colorScheme });
    await page.locator('details').evaluateAll((all) => all.forEach((d) => d.setAttribute('open', '')));
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations).toEqual([]);
  });
}
