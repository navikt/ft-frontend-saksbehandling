import { Fragment, isValidElement, type ReactNode } from 'react';

import { HStack } from '@navikt/ds-react';

import { EditedIcon } from '@navikt/ft-ui-komponenter';
import { classNames } from '@navikt/ft-utils';

import styles from './readOnlyIcon.module.css';

export type ReadOnlyVariant = 'text' | 'input';

export type ReadOnlyVariantProps = {
  /** Visning når readOnly er satt. Standard er tekst for innskrivingsfelt og input for avkrysningsbokser og radioknapper. */
  readOnlyVariant?: ReadOnlyVariant;
  /** Vis låsikonet i skrivebeskyttet inputvisning. Standard er false. */
  showLockIcon?: boolean;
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

export const getReadOnlyClassName = (className: string | undefined, readOnly?: boolean, showLockIcon = false) =>
  readOnly && !showLockIcon ? classNames(className, styles.unlocked) : className;

export const getReadOnlyChoiceValue = (children: ReactNode, isSelected: (value: unknown) => boolean): ReactNode => {
  const labels = getSelectedLabels(children, isSelected);
  return labels.length > 0
    ? labels.map(({ key, label }, index) => (
        <Fragment key={key}>
          {index > 0 && ', '}
          {label}
        </Fragment>
      ))
    : undefined;
};

const getSelectedLabels = (
  children: ReactNode,
  isSelected: (value: unknown) => boolean,
  parentKey = '',
): { key: string; label: ReactNode }[] => {
  if (Array.isArray(children)) {
    return children.flatMap((child: ReactNode, index) =>
      getSelectedLabels(child, isSelected, `${parentKey}/${isValidElement(child) ? (child.key ?? index) : index}`),
    );
  }
  if (!isValidElement<{ value?: unknown; children?: ReactNode }>(children)) {
    return [];
  }
  const { value, children: label } = children.props;
  return value === undefined
    ? getSelectedLabels(label, isSelected, parentKey)
    : isSelected(value) && label != null
      ? [{ key: parentKey, label }]
      : [];
};
