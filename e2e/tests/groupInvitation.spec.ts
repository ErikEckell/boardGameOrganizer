import { expect, test } from '@playwright/test';

import { buildUniqueName, expectTitle, expectUsablePage, fillRegistration, press } from './actions';

test('an invited person creates an account, joins the group and never sees emails', async ({
  page,
  browser,
}, { project }) => {
  const ownerName = buildUniqueName('ana', project.name);
  const guestName = buildUniqueName('luis', project.name);
  const groupName = `Familia ${project.name}`;

  await page.goto('/register');
  await fillRegistration(page, ownerName);
  await expect(page.getByText(`Hola, ${ownerName}`)).toBeVisible();
  await page.goto('/groups');
  await press(page, 'Crear grupo');
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Nombre del grupo').fill(groupName);
  await dialog.getByRole('button', { name: 'Crear grupo' }).click();
  await expectTitle(page, groupName);
  const groupAddress = page.url();
  await press(page, 'Invitar');
  const linkField = page.getByLabel('Enlace de invitación');
  await expect(linkField).toHaveValue(/\/join\//);
  await expectUsablePage(page);
  const { pathname: invitationPath } = new URL(await linkField.inputValue());

  const guestContext = await browser.newContext(project.use);
  const guestPage = await guestContext.newPage();
  await guestPage.goto(invitationPath);
  await expect(guestPage.getByText(`Te invitaron a ${groupName}`)).toBeVisible();
  await expectUsablePage(guestPage);
  await guestPage.goto(groupAddress);
  await expectTitle(guestPage, 'Iniciar sesión');

  await guestPage.goto(invitationPath);
  await guestPage.getByRole('main').getByRole('link', { name: 'Crear cuenta' }).click();
  await fillRegistration(guestPage, guestName);
  await press(guestPage, 'Unirme');
  await expectTitle(guestPage, groupName);
  await press(guestPage, 'Personas');
  await expect(guestPage.getByText(ownerName, { exact: true })).toBeVisible();
  await expect(guestPage.getByRole('main')).not.toContainText('@');
  await expectUsablePage(guestPage);
  await guestContext.close();
});
