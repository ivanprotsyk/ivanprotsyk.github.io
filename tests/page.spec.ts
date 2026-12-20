import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import cv from "../src/data/cv.json" with { type: "json" };

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("./");
});

test("shows name, role and both downloads without scrolling", async ({ page }) => {
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(cv.name);
  await expect(page.getByText(cv.role).first()).toBeInViewport();
  await expect(page.getByRole("link", { name: "Download PDF" }).first()).toBeInViewport();
  await expect(page.getByRole("link", { name: "Download DOCX" }).first()).toBeInViewport();
});

for (const format of ["PDF", "DOCX"]) {
  test(`downloads the ${format}`, async ({ page }) => {
    const download = page.waitForEvent("download");
    await page
      .getByRole("link", { name: `Download ${format}` })
      .first()
      .click();
    expect((await download).suggestedFilename()).toBe(
      `Ivan_Protsyk_Senior_QA_Automation.${format.toLowerCase()}`,
    );
  });
}

test("keeps the numbers in key results, without repeating them", async ({ page }) => {
  const results = page.getByRole("region", { name: "Key results" });
  for (const result of cv.results) await expect(results.getByText(result)).toBeVisible();
  await expect(page.getByRole("region", { name: "Experience" })).not.toContainText(
    /2 days|120\+|600|95%/,
  );
});

test("links to email, LinkedIn and GitHub", async ({ page }) => {
  await expect(page.getByRole("link", { name: cv.email })).toHaveAttribute(
    "href",
    `mailto:${cv.email}`,
  );
  await expect(page.getByRole("link", { name: "LinkedIn" })).toHaveAttribute("href", cv.linkedin);
  await expect(page.getByRole("link", { name: "GitHub", exact: true })).toHaveAttribute(
    "href",
    cv.github,
  );
  await expect(page.getByRole("link", { name: "Code and tests on GitHub" })).toHaveAttribute(
    "href",
    cv.repo,
  );
});

test("has no horizontal scrolling", async ({ page }) => {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
});

for (const colorScheme of ["light", "dark"] as const) {
  test(`has no accessibility violations in ${colorScheme} mode`, async ({ page }) => {
    await page.emulateMedia({ colorScheme });
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations).toEqual([]);
  });
}

test("switches between light and dark mode and remembers the choice", async ({ page }) => {
  const background = () => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  await page.emulateMedia({ colorScheme: "light" });
  const light = await background();
  await page.getByRole("button", { name: "Switch to dark mode" }).click();
  await expect(page.getByRole("button", { name: "Switch to light mode" })).toBeVisible();
  const dark = await background();
  expect(dark).not.toBe(light);
  await page.reload();
  expect(await background()).toBe(dark);
  await page.getByRole("button", { name: "Switch to light mode" }).click();
  expect(await background()).toBe(light);
});

test("keeps the 'theme' storage key free for the test report", async ({ page }) => {
  // The Playwright report on the same domain stores 'dark-mode', 'light-mode' or 'system' under 'theme'.
  await page.getByRole("button", { name: "Switch to dark mode" }).click();
  const stored = await page.evaluate(() => ({
    theme: localStorage.getItem("theme"),
    own: localStorage.getItem("cv-theme"),
  }));
  expect(stored).toEqual({ theme: null, own: "dark" });
});

test("moves a choice saved by an earlier version out of the report's key", async ({ page }) => {
  await page.evaluate(() => localStorage.setItem("theme", "dark"));
  await page.reload();
  const stored = await page.evaluate(() => ({
    theme: localStorage.getItem("theme"),
    own: localStorage.getItem("cv-theme"),
  }));
  expect(stored).toEqual({ theme: null, own: "dark" });
  await expect(page.getByRole("button", { name: "Switch to light mode" })).toBeVisible();
});
