import { FormProvider, useForm } from 'react-hook-form';

import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, vi } from 'vitest';

import { RhfTextField } from './RhfTextField';
import * as stories from './RhfTextField.stories';

export const { Default } = stories;

describe('RhfTextField', () => {
  it('beholder dagens tekstvisning og sender uendrede verdier fra de nye feltvariantene', async () => {
    const onSubmit = vi.fn();
    const onBlur = vi.fn();

    await stories.ReadOnlyVarianter.run({
      args: { ...stories.ReadOnlyVarianter.composed.args, onBlur },
      parameters: { ...stories.ReadOnlyVarianter.composed.parameters, onSubmit },
    });

    expect(screen.getByText('Dagens visning')).toBeInTheDocument();
    expect(screen.queryByRole('textbox', { name: 'Dagens visning' })).not.toBeInTheDocument();
    for (const name of ['Midlertidig skrivebeskyttet', 'Låst for redigering']) {
      const felt = screen.getByRole('textbox', { name });
      expect(felt).toHaveAttribute('readonly');
      await userEvent.tab();
      expect(felt).toHaveFocus();
      await userEvent.keyboard('Endret');
      expect(felt).toHaveValue('Hei hei');
    }

    await userEvent.click(screen.getByRole('button', { name: 'Submit' }));
    await waitFor(() =>
      expect(onSubmit).toHaveBeenCalledWith({ field: 'Hei hei', unlocked: 'Hei hei', locked: 'Hei hei' }),
    );
    expect(onBlur).not.toHaveBeenCalled();
  });

  it('viser etiketten til et tomt felt i den nye lesemodusen', async () => {
    await Default.run({ args: { ...Default.composed.args, readOnly: true, readOnlyVariant: 'unlocked' } });

    expect(screen.getByRole('textbox', { name: 'Label' })).toHaveValue('');
  });

  it('viser numerisk null både som startverdi og etter redigering', async () => {
    const Skjema = () => {
      const formMethods = useForm({ defaultValues: { beløp: 0 } });
      return (
        <FormProvider {...formMethods}>
          <RhfTextField control={formMethods.control} name="beløp" label="Beløp" parse={Number} />
        </FormProvider>
      );
    };
    render(<Skjema />);
    const felt = screen.getByRole('textbox', { name: 'Beløp' });
    expect(felt).toHaveValue('0');
    await userEvent.clear(felt);
    expect(felt).toHaveValue('');
    await userEvent.type(felt, '0');
    expect(felt).toHaveValue('0');
  });

  it('skal sende tekst til onChange og onBlur når parse ikke er satt', async () => {
    const onChange = vi.fn<(verdi: string | null) => void>();
    const onBlur = vi.fn<(verdi: string) => void>();
    const Skjema = () => {
      const formMethods = useForm({ defaultValues: { tekst: '' } });
      return (
        <FormProvider {...formMethods}>
          <RhfTextField
            control={formMethods.control}
            name="tekst"
            label="Tekst"
            onChange={onChange}
            onBlur={verdi => onBlur(verdi.trim())}
          />
        </FormProvider>
      );
    };
    render(<Skjema />);
    const felt = screen.getByRole('textbox', { name: 'Tekst' });
    await userEvent.type(felt, 'a ');
    await userEvent.clear(felt);
    await userEvent.tab();

    expect(onChange.mock.calls).toEqual([['a'], ['a '], [null]]);
    expect(onBlur).toHaveBeenCalledWith('');
  });

  it('skal sette verdi', async () => {
    await Default.run();
    expect(screen.getByText('Dette er et inputfelt')).toBeInTheDocument();
    expect(screen.getByLabelText('Label')).toHaveValue('');
    await userEvent.type(screen.getByLabelText('Label'), 'Dette er en vurdering');
    expect(screen.getByLabelText('Label')).toHaveValue('Dette er en vurdering');
  });
});
