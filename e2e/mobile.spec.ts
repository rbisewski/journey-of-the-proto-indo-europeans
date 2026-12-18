import { expect, test } from '@playwright/test';
import { openApp, phaseTitle } from './helpers.ts';

test.describe('mobile layout', () => {
  test('globe, panel and timeline fit without horizontal scrolling', async ({ page }) => {
    await openApp(page, '?t=-3000&phase=yamnaya');
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(0);

    const viewport = page.viewportSize()!;
    const globe = await page.locator('#globe').boundingBox();
    // The globe keeps at least a third of the screen despite panel and timeline.
    expect(globe!.height).toBeGreaterThan(viewport.height / 3);
    const timeline = await page.locator('#timeline').boundingBox();
    expect(timeline!.y + timeline!.height).toBeLessThanOrEqual(viewport.height + 1);
  });

  test('a phase selector replaces the band rows', async ({ page }) => {
    await openApp(page, '?t=-3000&phase=yamnaya');
    await expect(page.locator('.tl-bands')).toBeHidden();
    const select = page.getByRole('combobox', { name: 'Phase' });
    await expect(select).toHaveValue('yamnaya');
    const box = await select.boundingBox();
    expect(box!.height).toBeGreaterThanOrEqual(24); // WCAG 2.5.8 target size
    await select.selectOption('corded-ware');
    await expect(phaseTitle(page)).toContainText('Corded Ware');
  });
});
