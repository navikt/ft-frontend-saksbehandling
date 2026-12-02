import {
  FigureChildFillIcon,
  FigureCombinationFillIcon,
  FigureOutwardFillIcon,
  SilhouetteFillIcon,
} from '@navikt/aksel-icons';

import { Gender } from './Gender';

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
  const iconSize = { small: 24, medium: 30, large: 40 }[size];
  let Icon = FigureCombinationFillIcon;
  let backgroundColor = 'var(--ax-neutral-500)';
  let title = 'Ukjent kjønn';

  if (gender === Gender.male) {
    Icon = SilhouetteFillIcon;
    backgroundColor = 'var(--ax-accent-500)';
    title = 'Mann';
  } else if (gender === Gender.female) {
    Icon = FigureOutwardFillIcon;
    backgroundColor = 'var(--ax-danger-500)';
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
      style={{ backgroundColor, borderRadius: '50%' }}
    />
  );
};
