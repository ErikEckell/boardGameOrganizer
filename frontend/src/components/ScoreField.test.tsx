import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it } from 'vitest';

import { parseScore, ScoreField } from './ScoreField';

function ScoreExample() {
  const [score, setScore] = useState('');
  return (
    <ScoreField
      name="score"
      label="Puntaje"
      value={score}
      errorMessage={undefined}
      onValueChange={setScore}
    />
  );
}

describe('ScoreField', () => {
  it.each([
    ['12a', '12'],
    ['-3,55', '-3,55'],
    ['1.234', '1.23'],
    ['12345678', '123456'],
  ])('turns "%s" into "%s" while typing', async (typedText, shownText) => {
    render(<ScoreExample />);

    await userEvent.type(screen.getByLabelText('Puntaje'), typedText);

    expect(screen.getByLabelText('Puntaje')).toHaveValue(shownText);
  });
});

describe('parseScore', () => {
  it.each([
    ['', null],
    ['-', null],
    [',', null],
    ['0', 0],
    ['-3,5', -3.5],
    ['7.', 7],
  ])('reads "%s" as %s', (text, score) => {
    expect(parseScore(text)).toBe(score);
  });
});
