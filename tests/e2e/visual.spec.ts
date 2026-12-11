import { chromium, expect, test, type BrowserContext, type Locator, type Page } from '@playwright/test';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

/**
 * Company A controls in the shared toolbar: contrast persists, reset restores the page,
 * contrast follows reading mode, and text size keeps the reader's place.
 */
const EXTENSION = resolve(import.meta.dirname, '../../dist');
const DEMO = 'http://localhost:4173/';

let profile: string;

test.beforeAll(() => {
  if (!existsSync(join(EXTENSION, 'manifest.json'))) throw new Error('Run `pnpm build` first: dist/manifest.json is missing.');
});

test.beforeEach(() => {
  profile = mkdtempSync(join(tmpdir(), 'iic-e2e-'));
});

test.afterEach(() => rmSync(profile, { recursive: true, force: true }));

async function launch(): Promise<BrowserContext> {
  return chromium.launchPersistentContext(profile, {
    channel: 'chromium',
    args: [`--disable-extensions-except=${EXTENSION}`, `--load-extension=${EXTENSION}`],
  });
}

async function openDemo(context: BrowserContext, path = '/'): Promise<Page> {
  const page = context.pages()[0] ?? (await context.newPage());
  await page.goto(DEMO.replace(/\/$/, '') + path);
  return page;
}

async function openPanel(page: Page): Promise<Locator> {
  await page.getByRole('button', { name: 'Access', exact: true }).click();
  const panel = page.getByRole('region', { name: 'Classroom access' });
  await expect(panel).toBeVisible();
  return panel;
}

async function openMoreSettings(panel: Locator): Promise<void> {
  const more = panel.getByRole('button', { name: 'More settings' });
  if ((await more.getAttribute('aria-expanded')) !== 'true') await more.click();
}

test('See tools are in the shared toolbar, and contrast persists until reset', async () => {
  const context = await launch();
  const page = await openDemo(context);
  const panel = await openPanel(page);
  await expect(panel.getByRole('combobox', { name: 'Contrast' })).toBeVisible();
  await openMoreSettings(panel);
  await expect(panel.getByText('See', { exact: true })).toBeVisible();
  await expect(panel.getByRole('slider', { name: 'Text and page size' })).toBeVisible();

  await panel.getByRole('combobox', { name: 'Contrast' }).selectOption('high');
  await expect.poll(() => page.locator('main p').first().evaluate((el) => getComputedStyle(el).color)).toBe('rgb(17, 17, 17)');
  await expect.poll(() => page.locator('header.site').evaluate((el) => getComputedStyle(el).color)).toBe('rgb(255, 255, 255)');

  await page.reload();
  const panel2 = await openPanel(page);
  await expect(panel2.getByRole('combobox', { name: 'Contrast' })).toHaveValue('high');
  await expect.poll(() => page.locator('main p').first().evaluate((el) => getComputedStyle(el).color)).toBe('rgb(17, 17, 17)');

  await panel2.getByRole('button', { name: 'Reset all settings' }).click();
  await panel2.getByRole('button', { name: 'Reset', exact: true }).click();
  await expect(panel2.getByRole('combobox', { name: 'Contrast' })).toHaveValue('default');
  await expect.poll(() => page.locator('main p').first().evaluate((el) => getComputedStyle(el).color)).toBe('rgb(34, 34, 34)');
  await context.close();
});

test('high contrast follows the reading view and leaves the site banner alone', async () => {
  const context = await launch();
  const page = await openDemo(context);
  const panel = await openPanel(page);
  await panel.getByRole('button', { name: 'Reading mode' }).click();
  const view = page.locator('[data-iic-reading-view]');
  await expect(view).toBeVisible();
  await panel.getByRole('combobox', { name: 'Contrast' }).selectOption('high');
  await expect.poll(() => view.evaluate((el) => getComputedStyle(el).color)).toBe('rgb(17, 17, 17)');
  await expect.poll(() => view.evaluate((el) => getComputedStyle(el).backgroundColor)).toBe('rgb(255, 255, 255)');
  await expect.poll(() => page.locator('header.site').evaluate((el) => getComputedStyle(el).color)).toBe('rgb(255, 255, 255)');
  await context.close();
});

test('text size and spacing keep the current paragraph in view', async () => {
  const context = await launch();
  const page = await openDemo(context);
  const panel = await openPanel(page);
  await openMoreSettings(panel);
  const paragraph = page.locator('#p12');
  await paragraph.evaluate((el) => {
    window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY);
  });
  const top = () => paragraph.evaluate((el) => el.getBoundingClientRect().top);
  const before = await top();
  await panel.getByRole('button', { name: 'Text spacing' }).evaluate((el: HTMLButtonElement) => el.click());
  const slider = panel.getByRole('slider', { name: 'Text and page size' });
  await slider.evaluate((el: HTMLInputElement) => {
    el.value = '1.5';
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
  });
  await expect.poll(() => page.locator('main').evaluate((el) => getComputedStyle(el).zoom)).toBe('1.5');
  const after = await top();
  expect(Math.abs(after - before)).toBeLessThan(80);
  expect(after).toBeGreaterThan(-40);
  expect(after).toBeLessThan(page.viewportSize()?.height ?? 800);
  await context.close();
});

test('the visual fixture includes a described image and one with no alternative text', async () => {
  const context = await launch();
  const page = await openDemo(context, '/visual.html');
  await expect(page.locator('main img[alt=""]')).toHaveCount(1);
  await expect(page.locator('#missing-alt')).toHaveJSProperty('alt', '');
  const missing = await page.locator('#missing-alt').evaluate((img: HTMLImageElement) => img.hasAttribute('alt'));
  expect(missing).toBe(false);
  await context.close();
});
