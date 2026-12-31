import { expect, test } from '@playwright/test';

import { buildUniqueName, expectTitle, expectUsablePage, fillRegistration, press } from './actions';

test('someone new saves a game, plays it with their group and reviews it', async ({ page }, {
  project,
}) => {
  const username = buildUniqueName('erik', project.name);
  const gameName = `Mosaicos ${project.name}`;
  const groupName = `Los jueves ${project.name}`;

  await test.step('creates an account', async () => {
    await page.goto('/');
    await expectTitle(page, 'Meeplario');
    await expect(page.getByRole('navigation')).toHaveCount(0);
    await expectUsablePage(page);
    await page.getByRole('link', { name: 'Iniciar sesión' }).click();
    await expectTitle(page, 'Iniciar sesión');
    await expectUsablePage(page);
    await page.getByRole('link', { name: 'Crear una cuenta' }).click();
    await expectTitle(page, 'Crear cuenta');
    await expectUsablePage(page);
    await fillRegistration(page, username);
    await expect(page.getByText(`Hola, ${username}`)).toBeVisible();
    await expectUsablePage(page);
  });

  await test.step('adds a game and marks it as a favorite', async () => {
    await page.getByRole('main').getByRole('link', { name: 'Añadir un juego' }).click();
    await page.getByLabel('¿Qué juego quieres añadir?').fill(gameName);
    await press(page, 'Añadirlo a mano');
    // Its text must also be readable under the mouse.
    await page.getByRole('button', { name: 'Cooperativo' }).hover();
    await expectUsablePage(page);
    await press(page, 'Añadir juego');
    await expectTitle(page, gameName);
    await press(page, 'Favorito');
    await expect(page.getByRole('button', { name: 'Favorito', pressed: true })).toBeVisible();
    await expectUsablePage(page);
  });

  await test.step('finds it in their lists', async () => {
    await page.getByRole('main').getByRole('link', { name: 'Favoritos' }).click();
    await expect(page.getByRole('button', { name: 'Favoritos', pressed: true })).toBeVisible();
    await expect(page.getByRole('heading', { name: gameName })).toBeVisible();
    await page.getByRole('navigation').getByRole('link', { name: 'Inicio' }).click();
    await expectUsablePage(page);
    await page.getByRole('main').getByRole('link', { name: 'Mis juegos' }).click();
    await expect(page.getByRole('heading', { name: gameName })).toBeVisible();
    await expectUsablePage(page);
    await page.getByRole('banner').getByRole('link', { name: 'Añadir juego' }).click();
    await expect(page.getByText('En Mis juegos')).toBeVisible();
    await expectUsablePage(page);
  });

  await test.step('creates a group', async () => {
    await page.getByRole('navigation').getByRole('link', { name: 'Grupos' }).click();
    await press(page, 'Crear grupo');
    const dialog = page.getByRole('dialog');
    await dialog.getByLabel('Nombre del grupo').fill(groupName);
    await dialog.getByRole('button', { name: 'Crear grupo' }).click();
    await expectTitle(page, groupName);
    await expect(page.getByRole('heading', { name: gameName })).toBeVisible();
    await expectUsablePage(page);
  });

  await test.step('records a match of the group with a guest', async () => {
    await press(page, 'Partidas');
    await page.getByRole('main').getByRole('link', { name: 'Registrar partida' }).click();
    await page.getByLabel('¿A qué jugaron?').click();
    await page.getByRole('option', { name: gameName }).click();
    await expectUsablePage(page);
    await press(page, 'Siguiente');
    await press(page, 'Añadir a alguien sin cuenta');
    await page.getByLabel('Nombre de la persona').fill('Marta');
    await press(page, 'Añadir');
    await expect(page.getByRole('button', { name: 'Marta', exact: true })).toBeVisible();
    await expectUsablePage(page);
    await press(page, 'Siguiente');
    await press(page, `Ganó ${username}`);
    await page.getByLabel(`Puntaje de ${username}`).fill('61,5');
    await expectUsablePage(page);
    await press(page, 'Guardar partida');
    await expect(page.getByRole('heading', { name: `Ganó ${username}` })).toBeVisible();
    await expectUsablePage(page);
  });

  await test.step('reviews the game', async () => {
    await page.getByRole('navigation').getByRole('link', { name: 'Juegos' }).click();
    await page.getByRole('main').getByRole('link', { name: gameName }).click();
    await press(page, 'Escribir una reseña');
    await press(page, '9 de 10');
    await page.getByLabel('Comentario').fill('Rápido de explicar.');
    await press(page, 'Guardar');
    await expect(page.getByText('Tu nota: 9 de 10')).toBeVisible();
  });

  await test.step('finds everything in the ranking and the statistics', async () => {
    await page.getByRole('navigation').getByRole('link', { name: 'Inicio' }).click();
    await page.getByRole('main').getByRole('link', { name: 'Rankings' }).click();
    await expect(page.getByRole('list', { name: 'Ranking de juegos' })).toContainText(gameName);
    await expectUsablePage(page);
    await page.goBack();
    await page.getByRole('main').getByRole('link', { name: 'Estadísticas y logros' }).click();
    await expect(page.getByRole('main')).toContainText(gameName);
    await expect(page.getByRole('main')).toContainText('Marta');
    await expectUsablePage(page);
  });
});
