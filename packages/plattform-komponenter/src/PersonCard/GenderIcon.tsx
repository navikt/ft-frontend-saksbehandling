import {
  FigureChildFillIcon,
  FigureCombinationFillIcon,
  FigureOutwardFillIcon,
  SilhouetteFillIcon,
} from '@navikt/aksel-icons';

import { Gender } from './Gender';

interface Props {
  gender?: Gender;
  isChild?: boolean;
  size?: number;
}

export const GenderIcon = ({ gender, isChild = false, size = 30 }: Props) => {
  let Icon = FigureCombinationFillIcon;
  let backgroundColor = 'var(--ax-text-neutral-decoration)';
  let title = 'Ukjent kjønn';

  if (gender === Gender.male) {
    Icon = SilhouetteFillIcon;
    backgroundColor = 'var(--ax-text-accent-decoration)';
    title = 'Mann';
  } else if (gender === Gender.female) {
    Icon = FigureOutwardFillIcon;
    backgroundColor = 'var(--ax-text-danger-decoration)';
    title = 'Kvinne';
  }

  if (isChild) {
    Icon = FigureChildFillIcon;
    title = 'Barn';
  }

  return (
    <Icon height={size} width={size} color="white" title={title} style={{ backgroundColor, borderRadius: '50%' }} />
  );
};
