import React from 'react';

import { action } from 'storybook/actions';

import preview from '../../../internal/storybook/.storybook/preview';
import {
  DangerStep,
  DangerStepWithPartialStatus,
  DefaultStep,
  DefaultStepWithPartialStatus,
  SuccessStep,
  SuccessStepWithPartialStatus,
  WarningStep,
} from './components/Step.stories';
import { ProcessMenu } from './ProcessMenu';

const meta = preview.meta({
  component: ProcessMenu,
  args: {
    onClick: action('onClick'),
  },
  render: ({ steps, onClick }) => {
    const [activeIndex, setActiveIndex] = React.useState(0);
    const handleOnClick = (index: number): void => {
      setActiveIndex(index);
      if (onClick) {
        onClick(index);
      }
    };

    const buildSteps = () =>
      steps.map((step, index) => ({
        ...step,
        isActive: activeIndex === index,
      }));
    return <ProcessMenu steps={buildSteps()} onClick={handleOnClick} />;
  },
});

export const Default = meta.story({
  args: {
    steps: [
      SuccessStep.input.args,
      SuccessStepWithPartialStatus.input.args,
      WarningStep.input.args,
      DangerStep.input.args,
      DefaultStep.input.args,
      DefaultStepWithPartialStatus.input.args,
    ],
  },
});

export const MangeSteg = meta.story({
  args: {
    steps: [
      SuccessStep.input.args,
      SuccessStepWithPartialStatus.input.args,
      WarningStep.input.args,
      DangerStep.input.args,
      DefaultStep.input.args,
      DefaultStepWithPartialStatus.input.args,
      {
        label: 'Beregning2',
      },
      {
        label: 'Uttak2',
      },
      {
        label: 'Tilkjent ytelse2',
      },
      DangerStepWithPartialStatus.input.args,
      {
        label: 'Vedtak2',
      },
    ],
  },
});
