import type { ReactNode } from 'react';

import { HStack } from '@navikt/ds-react';

import { EditedIcon } from '@navikt/ft-ui-komponenter';
import { classNames } from '@navikt/ft-utils';

import styles from './readOnlyIcon.module.css';

export type ReadOnlyVariant = 'legacy' | 'unlocked' | 'locked';

export type ReadOnlyVariantProps = {
  /** Visning når readOnly er satt. locked og unlocked viser feltet med og uten låsikon. */
  readOnlyVariant?: ReadOnlyVariant;
};

export const getReadOnlyLabel = (label: ReactNode, showEditedIcon?: boolean): ReactNode =>
  showEditedIcon ? (
    <HStack as="span" gap="space-8" align="center">
      {label}
      <EditedIcon />
    </HStack>
  ) : (
    label
  );

export const getReadOnlyClassName = (className: string | undefined, variant?: ReadOnlyVariant) =>
  variant === 'unlocked' ? classNames(className, styles.unlocked) : className;
