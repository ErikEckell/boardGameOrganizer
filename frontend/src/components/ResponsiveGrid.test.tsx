import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { ResponsiveGrid } from './ResponsiveGrid';

describe('ResponsiveGrid', () => {
  it('spreads cards over the 12 columns depending on the screen', () => {
    render(
      <ResponsiveGrid>
        <p>Azul</p>
        <p>Catan</p>
      </ResponsiveGrid>,
    );

    const items = screen.getAllByRole('listitem');

    expect(items.map((item) => item.textContent)).toEqual(['Azul', 'Catan']);
    for (const item of items) {
      expect(item).toHaveClass(
        'MuiGrid-grid-xs-12',
        'MuiGrid-grid-sm-6',
        'MuiGrid-grid-md-4',
        'MuiGrid-grid-lg-3',
      );
    }
  });

  it('accepts other column spans', () => {
    render(
      <ResponsiveGrid columnSpans={{ xs: 6 }}>
        <p>Azul</p>
      </ResponsiveGrid>,
    );

    expect(screen.getByRole('listitem')).toHaveClass('MuiGrid-grid-xs-6');
    expect(screen.getByRole('listitem')).not.toHaveClass('MuiGrid-grid-sm-6');
  });

  it('leaves no empty cells for missing children', () => {
    render(
      <ResponsiveGrid>
        {null}
        {false}
        <p>Azul</p>
        {undefined}
      </ResponsiveGrid>,
    );

    expect(screen.getAllByRole('listitem')).toHaveLength(1);
  });

  it('shows no items when the list is empty', () => {
    render(<ResponsiveGrid>{[]}</ResponsiveGrid>);

    expect(screen.queryByRole('listitem')).toBeNull();
  });
});
