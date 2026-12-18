import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { openApp, phaseTitle, yearLabel } from './helpers.ts';

test.describe('acceptance criteria (SPEC §9)', () => {
  test('3000 BCE in the Yamnaya phase cites R1', async ({ page }) => {
    await openApp(page, '?t=-3000&phase=yamnaya');
    await expect(phaseTitle(page)).toContainText('Yamnaya horizon');
    await expect(yearLabel(page)).toHaveText('3000 BCE');
    const r1 = page.locator('#phase-card a.cite', { hasText: '[R1]' }).first();
    await expect(r1).toHaveAttribute('href', 'https://doi.org/10.1038/s41586-024-08531-5');
  });

  test('4300 BCE shows the Balıklı site citing R3', async ({ page }) => {
    await openApp(page, '?t=-4300');
    const marker = page.locator('.site-marker', { hasText: 'Balıklı' });
    await expect(marker).toHaveClass(/is-active/);
    // Keyboard activation: markers are buttons, and this avoids racing the globe's per-frame
    // repositioning of HTML markers under a loaded software renderer.
    await marker.focus();
    await page.keyboard.press('Enter');
    const detail = page.locator('#detail');
    await expect(detail.locator('h3')).toHaveText('Balıklı');
    await expect(detail).toContainText('4443–4260 BCE');
    await expect(detail.locator('a', { hasText: 'Paleogenomics illuminates mobility' })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(detail).toBeHidden();
  });

  test('switching to the hybrid model extends the timeline; switching back restores the state', async ({ page }) => {
    await openApp(page, '?t=-4450&phase=clv-cline');
    await page.selectOption('#model-select', 'hybrid-2023');
    await expect(page.locator('.tl-tick').first()).toHaveText('6500 BCE');
    await expect(phaseTitle(page)).toContainText('Hybrid model');
    await page.selectOption('#model-select', 'steppe-2025');
    await expect(page.locator('.tl-tick').first()).toHaveText('6000 BCE');
    await expect(phaseTitle(page)).toContainText('Caucasus–Lower Volga');
    await expect(yearLabel(page)).toHaveText('4450 BCE');
  });

  test('a deep link opens the Sintashta phase at 1800 BCE', async ({ page }) => {
    await openApp(page, '?t=-1800&phase=sintashta-andronovo');
    await expect(phaseTitle(page)).toContainText('Sintashta and Andronovo');
    await expect(yearLabel(page)).toHaveText('1800 BCE');
  });

  test('first visit: the title screen starts the story, which the keyboard alone can complete', async ({ page }) => {
    await openApp(page);
    const intro = page.getByRole('dialog', { name: /Proto-Indo-Europeans/ });
    await expect(intro).toBeVisible();
    await expect(page.getByRole('button', { name: 'Begin the guided journey' })).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(intro).toBeHidden();
    const counter = page.locator('.story-counter');
    for (let step = 1; step <= 14; step++) {
      await expect(counter).toHaveText(`Step ${step} of 14`);
      await expect(page.locator('.story-next')).toBeFocused();
      await page.keyboard.press('Enter');
    }
    await expect(page.locator('#story')).toBeHidden();
    await expect(page.getByRole('button', { name: /Guided story/ })).toBeVisible();
  });

  test('the title screen is skipped for deep links and after it was dismissed once', async ({ page }) => {
    await openApp(page, '?t=-3000&phase=yamnaya');
    await expect(page.locator('#intro')).toBeHidden();
    await openApp(page);
    await page.keyboard.press('Escape');
    await expect(page.locator('#intro')).toBeHidden();
    await expect(page.locator('#story')).toBeHidden();
    await page.reload();
    await expect(phaseTitle(page)).toBeVisible();
    await expect(page.locator('#intro')).toBeHidden();
  });

  test('no serious or critical accessibility violations', async ({ page }) => {
    await openApp(page, '?t=-3000&phase=yamnaya');
    const check = async (label: string) => {
      const { violations } = await new AxeBuilder({ page }).analyze();
      const serious = violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
      expect(serious.map((v) => `${label}: ${v.id} (${v.nodes.length})`)).toEqual([]);
    };
    await check('main view');
    for (const tab of ['Languages', 'Sources', 'About']) {
      await page.getByRole('tab', { name: tab }).click();
      await check(tab);
    }
    await page.getByRole('button', { name: 'Text view' }).click();
    await check('text view');
    await page.keyboard.press('Escape');
    await page.getByRole('button', { name: /Guided story/ }).click();
    await check('story');
  });
});

test.describe('navigation', () => {
  test('arrow keys step the year; Shift+arrow jumps between phases', async ({ page }) => {
    await openApp(page, '?t=-3300&phase=yamnaya');
    await page.locator('body').press('ArrowRight');
    await expect(yearLabel(page)).toHaveText('3200 BCE');
    await page.locator('body').press('Shift+ArrowRight');
    await expect(phaseTitle(page)).toContainText('Afanasievo');
    await expect(page).toHaveURL(/phase=afanasievo/);
  });

  test('the layers menu toggles a layer and records it in the URL', async ({ page }) => {
    await openApp(page, '?t=-3000&phase=yamnaya');
    await page.locator('body').press('l');
    const cultures = page.getByRole('checkbox', { name: 'Culture areas' });
    await expect(cultures).toBeFocused();
    await page.keyboard.press('Space');
    await expect(cultures).not.toBeChecked();
    await expect(page).toHaveURL(/layers=migrations,sites,polities/);
  });

  test('historical states appear in the "Into history" chapter, coloured by language', async ({ page }) => {
    await openApp(page, '?t=-300&phase=attestation');
    // Outlines load lazily; their name labels are part of the page once drawn.
    const maurya = page.locator('.polity-label', { hasText: 'Maurya Empire' });
    await expect(maurya).toHaveAttribute('data-lineage', 'indo-iranian');
    await expect(page.locator('.polity-label', { hasText: 'Seleucid Empire' })).toHaveAttribute('data-lineage', 'mixed');
    await page.locator('body').press('l');
    await page.getByRole('checkbox', { name: 'Historical states' }).uncheck();
    await expect(maurya).toHaveCount(0);
  });

  test('the language tree jumps to a first written record', async ({ page }) => {
    await openApp(page, '?t=-3000&phase=yamnaya');
    await page.getByRole('tab', { name: 'Languages' }).click();
    await page.locator('.lang-node', { hasText: 'Hittite' }).click();
    await expect(yearLabel(page)).toHaveText('1900 BCE');
    await expect(page.locator('#detail h3')).toHaveText('Kültepe / Kaneš');
  });

  test('the sources tab follows the current phase and can show everything', async ({ page }) => {
    await openApp(page, '?t=-2000&phase=germanic');
    await page.getByRole('tab', { name: 'Sources' }).click();
    await expect(page.locator('.source-list li')).toHaveCount(2);
    await page.selectOption('#sources-filter', '__all');
    await expect(page.locator('.source-list li')).toHaveCount(39);
  });

  test('the text view lists every phase of the model and jumps to one', async ({ page }) => {
    await openApp(page, '?t=-5000');
    await page.getByRole('button', { name: 'Text view' }).click();
    const dialog = page.getByRole('dialog', { name: 'Phases as a table' });
    await expect(dialog.locator('tbody tr')).toHaveCount(14);
    await dialog.getByRole('button', { name: /Yamnaya horizon/ }).click();
    await expect(dialog).toBeHidden();
    await expect(phaseTitle(page)).toContainText('Yamnaya horizon');
  });

  test('the Anatolian model reports periods it does not cover', async ({ page }) => {
    await openApp(page, '?t=-3000&model=anatolian-farming');
    await expect(page.locator('.phase-empty')).toHaveText('No phase of the selected model covers this period.');
    await expect(page.locator('.tl-tick').first()).toHaveText('7500 BCE');
  });
});

test('phase card visual snapshot', async ({ page }) => {
  await openApp(page, '?t=-3000&phase=yamnaya');
  await expect(page.locator('#side')).toHaveScreenshot('phase-card-yamnaya.png');
});
