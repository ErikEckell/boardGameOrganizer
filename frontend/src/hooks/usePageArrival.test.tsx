import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Link, Route, Routes, useNavigate } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { PageContainer } from '../components/PageContainer';
import { renderWithProviders } from '../test/renderWithProviders';

const scrollTo = vi.fn();

function FirstPage() {
  return (
    <PageContainer title="Primera">
      <Link to="/second">Abrir</Link>
      <Link to="/?filter=1">Filtrar</Link>
    </PageContainer>
  );
}

function SecondPage() {
  const navigate = useNavigate();
  return (
    <PageContainer title="Segunda">
      <button
        type="button"
        onClick={() => {
          void navigate(-1);
        }}
      >
        Volver
      </button>
    </PageContainer>
  );
}

beforeEach(() => {
  scrollTo.mockClear();
  window.scrollTo = scrollTo;
  renderWithProviders(
    <Routes>
      <Route path="/" element={<FirstPage />} />
      <Route path="/second" element={<SecondPage />} />
    </Routes>,
    '/',
  );
});

describe('usePageArrival', () => {
  it('leaves the first page as the browser opened it', () => {
    expect(scrollTo).not.toHaveBeenCalled();
    expect(document.body).toHaveFocus();
  });

  it('starts another page at the top, on its title', async () => {
    await userEvent.click(screen.getByRole('link', { name: 'Abrir' }));

    expect(scrollTo).toHaveBeenCalledWith(0, 0);
    expect(screen.getByRole('heading', { name: 'Segunda' })).toHaveFocus();
  });

  it('keeps the place when going back', async () => {
    await userEvent.click(screen.getByRole('link', { name: 'Abrir' }));
    scrollTo.mockClear();

    await userEvent.click(screen.getByRole('button', { name: 'Volver' }));

    expect(screen.getByRole('heading', { name: 'Primera' })).toBeInTheDocument();
    expect(scrollTo).not.toHaveBeenCalled();
  });

  it('does not move when only a filter changes', async () => {
    const filter = screen.getByRole('link', { name: 'Filtrar' });

    await userEvent.click(filter);

    expect(scrollTo).not.toHaveBeenCalled();
    expect(filter).toHaveFocus();
  });
});
