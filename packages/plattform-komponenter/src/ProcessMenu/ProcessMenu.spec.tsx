import { fireEvent, render, screen, within } from '@testing-library/react';
import { vi } from 'vitest';

import { StepType } from './components/StepType';
import { ProcessMenu } from './ProcessMenu';

describe('ProcessMenu', () => {
  it.each([
    { type: StepType.success, status: 'Oppfylt' },
    { type: StepType.warning, status: 'Til vurdering' },
    { type: StepType.danger, status: 'Ikke oppfylt' },
    { type: StepType.success, usePartialStatus: true, status: 'Delvis oppfylt' },
    { type: StepType.danger, usePartialStatus: true, status: 'Delvis ikke oppfylt' },
    { type: StepType.warning, usePartialStatus: true, status: 'Til vurdering' },
    { type: StepType.success, locked: true, status: 'Låst' },
  ])('skal formidle status $status med type $type og delstatus $usePartialStatus', ({ status, ...step }) => {
    const { container } = render(<ProcessMenu steps={[{ label: 'Beregning', ...step }]} />);

    expect(screen.getByRole('button', { name: `Beregning, ${status}` })).toBeInTheDocument();
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
    container.querySelectorAll('svg').forEach(icon => expect(icon).toHaveAttribute('aria-hidden', 'true'));
  });

  it('skal beholde steg uten status, markere aktivt steg og velge riktig steg ved klikk', () => {
    const onClick = vi.fn();
    render(
      <ProcessMenu
        steps={[{ label: 'Beregning', type: StepType.success, isActive: true }, { label: 'Vedtak' }]}
        onClick={onClick}
      />,
    );

    const [activeStep, nextStep] = screen.getAllByRole('listitem');
    expect(activeStep).toHaveAttribute('aria-current', 'step');
    expect(nextStep).not.toHaveAttribute('aria-current');

    fireEvent.click(within(nextStep).getByRole('button', { name: 'Vedtak' }));

    expect(onClick).toHaveBeenCalledExactlyOnceWith(1);
  });
});
