import {
  FigureChildFillIcon,
  FigureCombinationFillIcon,
  FigureOutwardFillIcon,
  SilhouetteFillIcon,
} from '@navikt/aksel-icons';
import { render } from '@testing-library/react';

import { Gender } from './Gender';
import { GenderIcon } from './GenderIcon';

describe('GenderIcon', () => {
  it.each([
    {
      gender: Gender.female,
      isChild: false,
      ikon: FigureOutwardFillIcon,
      tittel: 'Kvinne',
      bakgrunn: 'var(--ax-danger-500)',
    },
    {
      gender: Gender.male,
      isChild: false,
      ikon: SilhouetteFillIcon,
      tittel: 'Mann',
      bakgrunn: 'var(--ax-accent-500)',
    },
    {
      gender: undefined,
      isChild: false,
      ikon: FigureCombinationFillIcon,
      tittel: 'Ukjent kjønn',
      bakgrunn: 'var(--ax-neutral-500)',
    },
    {
      gender: Gender.female,
      isChild: true,
      ikon: FigureChildFillIcon,
      tittel: 'Barn',
      bakgrunn: 'var(--ax-danger-500)',
    },
  ])('viser $tittel med riktig ikon og bakgrunn', ({ gender, isChild, ikon: ForventetIkon, tittel, bakgrunn }) => {
    const { container } = render(
      <>
        <GenderIcon gender={gender} isChild={isChild} />
        <ForventetIkon />
      </>,
    );
    const [resultat, forventet] = container.querySelectorAll('svg');

    expect(resultat).toHaveAccessibleName(tittel);
    expect(resultat).toHaveAttribute('color', 'white');
    expect(resultat?.style.backgroundColor).toBe(bakgrunn);
    expect(resultat?.querySelector('path')?.outerHTML).toBe(forventet?.querySelector('path')?.outerHTML);
  });

  it('bruker medium som standardstørrelse', () => {
    const { container } = render(<GenderIcon />);

    expect(container.querySelector('svg')).toHaveAttribute('font-size', '30');
  });

  it.each([
    { size: 'small', piksler: 20 },
    { size: 'medium', piksler: 30 },
    { size: 'large', piksler: 40 },
  ] as const)('viser size=$size med $piksler piksler', ({ size, piksler }) => {
    const { container } = render(<GenderIcon size={size} />);

    expect(container.querySelector('svg')).toHaveAttribute('font-size', String(piksler));
  });
});
