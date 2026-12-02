import {
  FigureChildFillIcon,
  FigureCombinationFillIcon,
  FigureOutwardFillIcon,
  SilhouetteFillIcon,
} from '@navikt/aksel-icons';

import { classNames } from '@navikt/ft-utils';

import styles from './genderIcon.module.css';

export type Gender = 'K' | 'M' | '-';

export type GenderIconSize = 'small' | 'medium' | 'large';

interface Props {
  gender?: Gender;
  isChild?: boolean;
  size?: GenderIconSize;
  fontSize?: number | string;
  'aria-hidden'?: boolean;
}

export const GenderIcon = ({
  gender,
  isChild = false,
  size = 'medium',
  fontSize,
  'aria-hidden': ariaHidden,
}: Props) => {
  const iconSize = { small: 20, medium: 30, large: 40 }[size];
  let Icon = FigureCombinationFillIcon;
  let genderClass: string | undefined;
  let title = 'Ukjent kjønn';

  if (gender === 'M') {
    Icon = SilhouetteFillIcon;
    genderClass = styles.male;
    title = 'Mann';
  } else if (gender === 'K') {
    Icon = FigureOutwardFillIcon;
    genderClass = styles.female;
    title = 'Kvinne';
  }

  if (isChild) {
    Icon = FigureChildFillIcon;
    title = 'Barn';
  }

  return (
    <Icon
      aria-hidden={ariaHidden}
      fontSize={fontSize ?? iconSize}
      color="white"
      title={ariaHidden ? undefined : title}
      className={classNames(styles.icon, genderClass)}
    />
  );
};
