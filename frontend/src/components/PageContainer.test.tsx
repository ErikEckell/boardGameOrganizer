import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { renderWithProviders } from '../test/renderWithProviders';
import { PageContainer } from './PageContainer';

describe('PageContainer', () => {
  it('shows the title and the action in the header, not in the content', () => {
    renderWithProviders(
      <PageContainer title="Juegos" action={<button>Añadir</button>}>
        <p>Azul</p>
      </PageContainer>,
    );
    const header = within(screen.getByRole('banner'));

    expect(header.getByRole('heading', { level: 1, name: 'Juegos' })).toBeInTheDocument();
    expect(header.getByRole('button', { name: 'Añadir' })).toBeInTheDocument();
    expect(within(screen.getByRole('main')).getByText('Azul')).toBeInTheDocument();
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
  });

  it.each([
    { title: 'Juegos', expectedTabTitle: 'Juegos · Meeplario' },
    { title: 'Meeplario', expectedTabTitle: 'Meeplario' },
  ])('names the browser tab "$expectedTabTitle"', ({ title, expectedTabTitle }) => {
    renderWithProviders(<PageContainer title={title}>{null}</PageContainer>);

    expect(document.title).toBe(expectedTabTitle);
  });
});
