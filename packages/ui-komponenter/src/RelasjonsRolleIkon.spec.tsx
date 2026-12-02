import {
  FigureChildFillIcon,
  FigureCombinationFillIcon,
  FigureOutwardFillIcon,
  SilhouetteFillIcon,
} from '@navikt/aksel-icons';
import { render } from '@testing-library/react';

import { RelasjonsRolleIkon } from './RelasjonsRolleIkon';

describe('RelasjonsRolleIkon', () => {
  it.each([
    { rolle: 'MORA', ikon: FigureOutwardFillIcon, farge: 'var(--ax-text-danger-decoration)' },
    { rolle: 'MMOR', ikon: FigureOutwardFillIcon, farge: 'var(--ax-text-danger-decoration)' },
    { rolle: 'FARA', ikon: SilhouetteFillIcon, farge: 'var(--ax-text-accent-decoration)' },
    { rolle: 'EKTE', ikon: FigureCombinationFillIcon, farge: 'var(--ax-text-neutral-decoration)' },
    { rolle: 'BARN', ikon: FigureChildFillIcon, farge: 'var(--ax-text-neutral-decoration)' },
    { rolle: 'REPA', ikon: FigureCombinationFillIcon, farge: 'var(--ax-text-neutral-decoration)' },
    { rolle: 'ANPA', ikon: FigureCombinationFillIcon, farge: 'var(--ax-text-neutral-decoration)' },
    { rolle: '-', ikon: FigureCombinationFillIcon, farge: 'var(--ax-text-neutral-decoration)' },
    { rolle: undefined, ikon: FigureCombinationFillIcon, farge: 'var(--ax-text-neutral-decoration)' },
  ] as const)('velger riktig ikon og farge for $rolle', ({ rolle, ikon: ForventetIkon, farge }) => {
    const { container } = render(
      <>
        <RelasjonsRolleIkon rolle={rolle} />
        <ForventetIkon />
      </>,
    );
    const [resultat, forventet] = container.querySelectorAll('svg');

    expect(resultat).toHaveAttribute('color', farge);
    expect(resultat?.innerHTML).toBe(forventet?.innerHTML);
  });

  it.each([
    { rolle: 'MORA', fontSize: 32 },
    { rolle: 'FARA', fontSize: '2rem' },
    { rolle: 'BARN', fontSize: '1.5rem' },
    { rolle: '-', fontSize: 32 },
  ] as const)('bruker fontSize=$fontSize for $rolle', ({ rolle, fontSize }) => {
    const { container } = render(<RelasjonsRolleIkon rolle={rolle} fontSize={fontSize} />);

    expect(container.querySelector('svg')).toHaveAttribute('font-size', String(fontSize));
  });
});
