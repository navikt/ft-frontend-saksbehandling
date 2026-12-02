import type { ReactElement } from 'react';

import {
  FigureChildFillIcon,
  FigureCombinationFillIcon,
  FigureOutwardFillIcon,
  SilhouetteFillIcon,
} from '@navikt/aksel-icons';

interface Props {
  rolle?: 'EKTE' | 'BARN' | 'FARA' | 'MORA' | 'REPA' | 'MMOR' | 'ANPA' | '-';
  fontSize?: number | string;
}

export const RelasjonsRolleIkon = ({ rolle, fontSize = 24 }: Props): ReactElement => {
  if (rolle === 'MORA' || rolle === 'MMOR') {
    return <FigureOutwardFillIcon aria-hidden fontSize={fontSize} color="var(--ax-text-danger-decoration)" />;
  }
  if (rolle === 'FARA') {
    return <SilhouetteFillIcon aria-hidden fontSize={fontSize} color="var(--ax-text-accent-decoration)" />;
  }
  if (rolle === 'BARN') {
    return <FigureChildFillIcon aria-hidden fontSize={fontSize} color="var(--ax-text-neutral-decoration)" />;
  }
  return <FigureCombinationFillIcon aria-hidden fontSize={fontSize} color="var(--ax-text-neutral-decoration)" />;
};
