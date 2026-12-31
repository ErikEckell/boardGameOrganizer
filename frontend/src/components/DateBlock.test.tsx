import { render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { DateBlock } from './DateBlock';

beforeEach(() => {
  vi.useFakeTimers({ now: new Date(2026, 11, 31) });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('DateBlock', () => {
  it.each([
    { date: new Date(2026, 0, 1), text: '1ene' },
    { date: new Date(2026, 11, 31), text: '31dic' },
    { date: new Date(2025, 11, 31), text: '31dic2025' },
  ])('shows $text', ({ date, text }) => {
    render(<DateBlock date={date} label="La fecha completa" />);

    expect(screen.getByRole('img', { name: 'La fecha completa' })).toHaveTextContent(text);
  });
});
