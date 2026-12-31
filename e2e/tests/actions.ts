import AxeBuilder from '@axe-core/playwright';
import { expect, type Page } from '@playwright/test';

const PASSWORD = 'correct-horse-battery';
const ACCESSIBILITY_RULES = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'];

/** Each run starts without data, but the phone and the desktop share it. */
export function buildUniqueName(name: string, projectName: string): string {
  return `${name}_${projectName}`;
}

export async function fillRegistration(page: Page, username: string) {
  await page.getByLabel('Nombre de usuario').fill(username);
  await page.getByLabel('Correo').fill(`${username}@example.com`);
  await page.getByLabel('Contraseña', { exact: true }).fill(PASSWORD);
  await page.getByRole('button', { name: 'Crear cuenta' }).click();
}

export function press(page: Page, name: string) {
  return page.getByRole('button', { name, exact: true }).click();
}

export function expectTitle(page: Page, title: string) {
  return expect(page.getByRole('heading', { level: 1, name: title })).toBeVisible();
}

/** Fits the screen, and people who use a keyboard or a screen reader can use it. */
export async function expectUsablePage(page: Page) {
  // Each page is downloaded when it is opened.
  await expect(page.getByRole('heading', { level: 1, includeHidden: true })).toBeAttached();
  const hiddenPixels = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(hiddenPixels).toBeLessThanOrEqual(0);

  const { violations } = await new AxeBuilder({ page }).withTags(ACCESSIBILITY_RULES).analyze();
  expect(violations.map(({ id, nodes }) => `${id}: ${nodes[0]?.html ?? ''}`)).toEqual([]);
}
