import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect } from 'vitest';

import * as stories from './RhfRadioGroup.stories';

const { Default, ReadOnlyMedOverstyrtMarkering, MedValidering } = stories;

describe('RhfRadioGroup', () => {
  it('skal fokusere første aktive radioknapp ved valideringsfeil', async () => {
    await MedValidering.run();

    await userEvent.click(screen.getByRole('button', { name: 'Submit' }));

    expect(await screen.findByText('Velg en verdi')).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'Verdi' })).toHaveFocus();
  });

  it('skal sette verdi', async () => {
    await Default.run();
    expect(screen.getByText('Legend')).toBeInTheDocument();
    expect(screen.getByText('Dette er en beskrivelse')).toBeInTheDocument();

    const radios = screen.getAllByLabelText(/ppfylt$/);
    expect(radios).toHaveLength(3);
    radios.forEach(radio => {
      expect(radio).not.toBeChecked();
    });

    await userEvent.click(screen.getByText('Ikke oppfylt'));
    expect(screen.getByLabelText('Ikke oppfylt')).toBeChecked();
  });

  it('skal vise readonly verdier', async () => {
    await ReadOnlyMedOverstyrtMarkering.run();

    expect(screen.getByText('Legend')).toBeInTheDocument();

    expect(screen.getByRole('radiogroup')).toHaveAttribute('aria-readonly', 'true');
    expect(screen.getByLabelText('Oppfylt')).not.toBeChecked();
    await userEvent.click(screen.getByText('Oppfylt'));
    expect(screen.getByLabelText('Oppfylt')).not.toBeChecked();
  });

  it('viser låsen og endringsmarkeringen uten å tillate et nytt valg', async () => {
    await ReadOnlyMedOverstyrtMarkering.run({
      args: { ...ReadOnlyMedOverstyrtMarkering.composed.args, showLockIcon: true },
    });

    expect(screen.getByRole('radiogroup', { name: /skrivebeskyttet/i })).toBeInTheDocument();
    expect(screen.getByTestId('editedIcon')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('radio', { name: 'Oppfylt' }));
    expect(screen.getByRole('radio', { name: 'Ikke oppfylt' })).toBeChecked();
  });

  it('viser bare valgt alternativ som tekst, også når alternativene ligger i et fragment', async () => {
    await ReadOnlyMedOverstyrtMarkering.run({
      args: { ...ReadOnlyMedOverstyrtMarkering.composed.args, readOnlyVariant: 'text', showLockIcon: true },
    });

    expect(screen.getByText('Legend')).toBeInTheDocument();
    expect(screen.getByText('Ikke oppfylt')).toBeInTheDocument();
    expect(screen.queryByText('Oppfylt')).not.toBeInTheDocument();
    expect(screen.queryByRole('radio')).not.toBeInTheDocument();
    expect(screen.queryByTitle(/skrivebeskyttet/i)).not.toBeInTheDocument();
    expect(screen.getByTestId('editedIcon')).toBeInTheDocument();
  });
});
