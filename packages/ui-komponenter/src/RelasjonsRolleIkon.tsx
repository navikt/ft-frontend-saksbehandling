import type { ReactElement } from 'react';

import { FigureCombinationFillIcon, FigureOutwardFillIcon, SilhouetteFillIcon } from '@navikt/aksel-icons';

interface Props {
  rolle?: 'EKTE' | 'BARN' | 'FARA' | 'MORA' | 'REPA' | 'MMOR' | 'ANPA' | '-';
}

export const RelasjonsRolleIkon = ({ rolle }: Props): ReactElement => {
  if (rolle === 'MORA' || rolle === 'MMOR') {
    return <FigureOutwardFillIcon aria-hidden width={20} height={20} color="var(--ax-text-danger-decoration)" />;
  }
  if (rolle === 'FARA') {
    return <SilhouetteFillIcon aria-hidden width={20} height={20} color="var(--ax-text-accent-decoration)" />;
  }
  return <FigureCombinationFillIcon aria-hidden width={20} height={20} color="var(--ax-text-neutral-decoration)" />;
};
