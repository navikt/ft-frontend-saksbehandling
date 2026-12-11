import { render, screen } from '@testing-library/react';

import * as stories from './Dagsatser.stories';

const {
  FastsattBGMedUtregnetDagsatser,
  VilkårIkkeOppfyltMedDagsatsNull,
  VilkårIkkeOppfyltUtenDagsats,
  VisesIkkeForIkkeFastsatt,
} = stories;

describe('Dagsatser', () => {
  it('skal vise beregnet dagsats når vilkåret er oppfylt', () => {
    render(<FastsattBGMedUtregnetDagsatser.Component />);
    expect(screen.getByText('Beregning av dagsats')).toBeInTheDocument();
    expect(screen.getByText('Dagsats')).toBeInTheDocument();
  });

  it('skal vise avslagstekst når dagsatsen er 0 og vilkåret ikke er oppfylt', () => {
    render(<VilkårIkkeOppfyltMedDagsatsNull.Component />);
    expect(screen.getByText('Beregning av dagsats')).toBeInTheDocument();
    expect(screen.getByText(/Beløpet er under 1\/2 G/)).toBeInTheDocument();
  });

  it('skal vise avslagstekst når dagsats mangler og vilkåret ikke er oppfylt', () => {
    render(<VilkårIkkeOppfyltUtenDagsats.Component />);
    expect(screen.getByText('Beregning av dagsats')).toBeInTheDocument();
    expect(screen.getByText(/Beløpet er under 1\/2 G/)).toBeInTheDocument();
  });

  it('skal ikke vise panelet når beregningen ikke er fastsatt', () => {
    render(<VisesIkkeForIkkeFastsatt.Component />);
    expect(screen.queryByText('Beregning av dagsats')).not.toBeInTheDocument();
  });
});
