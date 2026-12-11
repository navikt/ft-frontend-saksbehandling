import { useState } from 'react';

import { action } from 'storybook/actions';

import preview from '../../../../internal/storybook/.storybook/preview';
import { Step } from './Step';
import { StepType } from './StepType';

const meta = preview.meta({
  component: Step,
  args: {
    onClick: action('onClick'),
    index: 0,
    isActive: false,
    type: StepType.success,
    usePartialStatus: false,
  },
  render: args => {
    const [isActive, setIsActive] = useState(false);
    return (
      <div style={{ width: '200px' }}>
        <Step
          {...args}
          isActive={isActive}
          onClick={prop => {
            setIsActive(currState => !currState);
            args.onClick?.(prop);
          }}
        />
      </div>
    );
  },
  tags: ['autodocs'],
});

export const SuccessStep = meta.story({
  args: {
    label: 'Inngangsvilkår',
    type: StepType.success,
  },
});

export const SuccessStepWithPartialStatus = meta.story({
  args: {
    label: 'Beregning',
    type: StepType.success,
    usePartialStatus: true,
  },
});

export const WarningStep = meta.story({
  args: {
    label: 'Uttak',
    type: StepType.warning,
  },
});

export const WarningStepWithPartialStatus = meta.story({
  args: {
    label: 'Uttak',
    type: StepType.warning,
    usePartialStatus: true,
  },
});

export const DangerStep = meta.story({
  args: {
    label: 'Tilkjent ytelse',
    type: StepType.danger,
  },
});

export const DangerStepWithPartialStatus = meta.story({
  args: {
    label: 'Beregning',
    type: StepType.danger,
    usePartialStatus: true,
  },
});

export const LockedStep = meta.story({
  args: {
    label: 'Beregning',
    type: StepType.success,
    locked: true,
  },
});

export const DefaultStep = meta.story({
  args: {
    label: 'Simulering',
    type: StepType.default,
  },
});

export const DefaultStepWithPartialStatus = meta.story({
  args: {
    label: 'Vedtak',
    type: StepType.default,
    usePartialStatus: true,
  },
});
