import { ThemeProvider } from '@mui/material/styles';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { appTheme } from '../theme/appTheme';
import { lightPalette } from '../theme/palettes';
import { EmptyState } from './EmptyState';

describe('EmptyState', () => {
  it('shows the title, the description and the action', () => {
    render(
      <EmptyState
        title="Sin juegos"
        description="Añade el primero"
        action={<button>Añadir</button>}
      />,
    );

    expect(screen.getByRole('heading', { name: 'Sin juegos' })).toBeInTheDocument();
    expect(screen.getByText('Añade el primero')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Añadir' })).toBeInTheDocument();
  });

  it.each([undefined, ''])(
    'leaves no empty paragraph when the description is %j',
    (description) => {
      const { container } = render(<EmptyState title="Sin juegos" description={description} />);

      expect(container.querySelector('p')).toBeNull();
    },
  );

  it('shows the description with the muted text color', () => {
    render(
      <ThemeProvider theme={appTheme}>
        <EmptyState title="Sin juegos" description="Añade el primero" />
      </ThemeProvider>,
    );

    expect(screen.getByText('Añade el primero')).toHaveStyle({
      color: lightPalette.text.secondary,
    });
  });
});
