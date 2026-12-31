import { describe, expect, it } from 'vitest';

import { getInitials } from './getInitials';

describe('getInitials', () => {
  it.each([
    { name: 'Azul', initials: 'Az' },
    { name: 'Sky Team', initials: 'ST' },
    { name: 'azul jardines de la reina', initials: 'AJ' },
    { name: '7 Wonders', initials: '7W' },
    { name: 'Azul: Jardines', initials: 'AJ' },
    { name: '  éxodo  ', initials: 'Éx' },
    { name: 'E\u0301xodo', initials: 'Éx' },
    { name: 'X', initials: 'X' },
    { name: '', initials: '?' },
    { name: '¡!', initials: '?' },
  ])('writes "$name" as $initials', ({ name, initials }) => {
    expect(getInitials(name)).toBe(initials);
  });
});
