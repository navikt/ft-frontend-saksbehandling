import {
  FigureChildFillIcon,
  FigureCombinationFillIcon,
  FigureOutwardFillIcon,
  SilhouetteFillIcon,
} from '@navikt/aksel-icons';
import { render } from '@testing-library/react';

import { GenderIcon } from './GenderIcon';

describe('GenderIcon', () => {
  it.each([
    {
      gender: 'K',
      isChild: false,
      ikon: FigureOutwardFillIcon,
      tittel: 'Kvinne',
    },
    {
      gender: 'M',
      isChild: false,
      ikon: SilhouetteFillIcon,
      tittel: 'Mann',
    },
    {
      gender: '-',
      isChild: false,
      ikon: FigureCombinationFillIcon,
      tittel: 'Ukjent kjønn',
    },
    {
      gender: 'K',
      isChild: true,
      ikon: FigureChildFillIcon,
      tittel: 'Barn',
    },
  ] as const)('viser $tittel med riktig ikon', ({ gender, isChild, ikon: ForventetIkon, tittel }) => {
    const { container } = render(
      <>
        <GenderIcon gender={gender} isChild={isChild} />
        <ForventetIkon />
      </>,
    );
    const [resultat, forventet] = container.querySelectorAll('svg');

    expect(resultat).toHaveAccessibleName(tittel);
    expect(resultat).toHaveAttribute('color', 'white');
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
