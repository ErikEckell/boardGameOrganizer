import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

/** Replaces the whole text at once, which is much faster than typing it letter by letter. */
export async function fillField(label: string, text: string) {
  const field = await screen.findByLabelText(label);
  await userEvent.clear(field);
  if (text !== '') {
    await userEvent.click(field);
    await userEvent.paste(text);
  }
}
