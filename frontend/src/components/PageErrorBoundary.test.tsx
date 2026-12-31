import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Link, Route, Routes } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { AppLayout } from '../layouts/AppLayout';
import { lazyPage } from '../routes/lazyPage';
import { mockApi } from '../test/mockApi';
import { renderWithProviders } from '../test/renderWithProviders';

const MissingPage = lazyPage(() => Promise.reject(new Error('404')), 'MissingPage');

beforeEach(() => {
  mockApi({});
  // React writes every caught error, and here it is expected.
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('PageErrorBoundary', () => {
  it('explains that a page did not load, and the others still open', async () => {
    renderWithProviders(
      <Routes>
        <Route element={<AppLayout />}>
          <Route path="/" element={<Link to="/missing">Abrir</Link>} />
          <Route path="/missing" element={<MissingPage />} />
        </Route>
      </Routes>,
      '/',
    );

    await userEvent.click(screen.getByRole('link', { name: 'Abrir' }));
    expect(await screen.findByText('No pudimos abrir esta página')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Volver a cargar' })).toBeEnabled();
    await userEvent.click(screen.getByRole('link', { name: 'Inicio' }));

    expect(await screen.findByRole('link', { name: 'Abrir' })).toBeInTheDocument();
  });
});
