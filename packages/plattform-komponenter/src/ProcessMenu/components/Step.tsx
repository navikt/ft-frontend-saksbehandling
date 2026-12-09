import React from 'react';

import { BodyShort, Tooltip } from '@navikt/ds-react';

import { classNames } from '@navikt/ft-utils';

import { StepIcon } from './StepIcon';
import { StepType } from './StepType';

import styles from './step.module.css';

export interface StepProps {
  label: string;
  usePartialStatus?: boolean;
  isActive?: boolean;
  type?: StepType;
  onClick?: (index: number) => void;
  locked?: boolean;
}

interface ComponentProps {
  index: number;
  stepArrowContainerStyle?: string;
}

export const Step = ({
  label,
  index,
  type = StepType.default,
  isActive = false,
  usePartialStatus = false,
  onClick,
  stepArrowContainerStyle,
  locked = false,
}: StepProps & ComponentProps) => {
  const handleButtonClick = (event: React.FormEvent<HTMLButtonElement>): void => {
    event.preventDefault();
    if (onClick) {
      onClick(index);
    }
  };

  const stepIndicatorCls = classNames(
    styles.step__button,
    styles[type],
    isActive && styles['active'],
    usePartialStatus && styles['partial'],
  );
  const statusLabel = getStatusLabel(type, usePartialStatus, locked);

  return (
    <li key={label} className={styles.step} aria-current={isActive ? 'step' : undefined}>
      <Tooltip content={label} placement="bottom" describesChild>
        <button
          className={stepIndicatorCls}
          type="button"
          onClick={handleButtonClick}
          aria-label={statusLabel ? `${label}, ${statusLabel}` : undefined}
        >
          <StepIcon type={type} usePartialStatus={usePartialStatus} locked={locked} />
          <BodyShort as="span" size="small" className={styles.step__text}>
            {label}
          </BodyShort>
        </button>
      </Tooltip>
      {isActive && <div className={classNames(stepArrowContainerStyle, styles['step__arrow-container'])} />}
    </li>
  );
};

const getStatusLabel = (type: StepType, usePartialStatus: boolean, locked: boolean): string | undefined => {
  if (locked || type === StepType.locked) {
    return 'Låst';
  }
  switch (type) {
    case StepType.success:
      return usePartialStatus ? 'Delvis oppfylt' : 'Oppfylt';
    case StepType.danger:
      return usePartialStatus ? 'Delvis ikke oppfylt' : 'Ikke oppfylt';
    case StepType.warning:
      return 'Må vurderes';
    default:
      return undefined;
  }
};
