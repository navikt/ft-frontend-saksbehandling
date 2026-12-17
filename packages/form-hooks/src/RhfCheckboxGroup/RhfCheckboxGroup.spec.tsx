import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect } from 'vitest';

import * as stories from './RhfCheckboxGroup.stories';

const { Default, MedValidering, ReadOnlyMedOverstyrtMarkering } = stories;

describe('RhfCheckboxGroup', () => {
  it('viser bare valgte alternativer som tekst', async () => {
    await ReadOnlyMedOverstyrtMarkering.run({
      args: { ...ReadOnlyMedOverstyrtMarkering.composed.args, readOnlyVariant: 'text' },
    });

    expect(screen.getByText('Verdi 1, Verdi 3')).toBeInTheDocument();
    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument();
  });

  it('skal sette verdi', async () => {
    await Default.run();
    expect(screen.getByText('Legend')).toBeInTheDocument();
    expect(screen.getByText('Dette er en beskrivelse')).toBeInTheDocument();

    const checkboxes = screen.getAllByLabelText(/Verdi /);

    expect(checkboxes).toHaveLength(3);
    checkboxes.forEach(checkbox => {
      expect(checkbox).not.toBeChecked();
    });

    await userEvent.click(screen.getByText('Verdi 1'));
    expect(screen.getByLabelText('Verdi 1')).toBeChecked();
  });

  it('skal fokusere første aktive avkrysningsboks ved valideringsfeil', async () => {
    await MedValidering.run();

    await userEvent.click(screen.getByRole('button', { name: 'Submit' }));

    expect(await screen.findByText('Velg minst ett element')).toBeInTheDocument();
    expect(screen.getByRole('checkbox', { name: 'Verdi' })).toHaveFocus();
  });
});
