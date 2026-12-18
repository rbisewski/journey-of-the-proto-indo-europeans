import { expect, type Page } from '@playwright/test';

/** Open the app at a query string and wait until the globe canvas and side panel are ready. */
export async function openApp(page: Page, query = ''): Promise<void> {
  await page.goto(query ? `./${query}` : './');
  await expect(page.locator('#globe canvas').first()).toBeVisible();
  await expect(page.locator('#phase-card')).not.toBeEmpty();
}

export const yearLabel = (page: Page) => page.locator('.tl-year');
export const phaseTitle = (page: Page) => page.locator('#phase-card h2');
