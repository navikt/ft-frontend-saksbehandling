import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect } from 'vitest';

import * as stories from './RhfCheckbox.stories';

export const { Default } = stories;

describe('RhfCheckbox', () => {
  it.each([
    [true, 'Ja'],
    [false, 'Nei'],
  ])('viser avkrysningsverdien %s som tekst i lesemodus', async (field, tekst) => {
    await Default.run({
      args: { ...Default.composed.args, readOnly: true, readOnlyVariant: 'text' },
      parameters: { ...Default.composed.parameters, defaultValues: { field } },
    });

    expect(screen.getByText(tekst)).toBeInTheDocument();
    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument();
  });

  it('skal sette verdi', async () => {
    await Default.run();
    expect(screen.getByLabelText('Label')).not.toBeChecked();
    await userEvent.click(screen.getByLabelText('Label'));
    expect(screen.getByLabelText('Label')).toBeChecked();
  });
});
