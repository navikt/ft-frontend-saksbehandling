import { render, screen } from '@testing-library/react';
import { expect } from 'vitest';

import * as stories from './AksjonspunktHelpTextHTML.stories';

const { Default, MedOverskrift, SkalIkkeVisesNårDetIkkeErAksjonspunkter, FlereSammensatteChildren } = stories;

describe('AksjonspunktHelpTextHTML', () => {
  it('Skal teste at aksjonspunkt-hjelpetekster viser riktig', async () => {
    render(<Default.Component />);
    expect(screen.getByTestId('aksjonspunkt-text-container').children).toHaveLength(2);
    expect(await screen.findByText('Dette er en aksjonspunktmelding')).toBeInTheDocument();
    expect(screen.getByText('Dette er en annen aksjonspunktmelding')).toBeInTheDocument();
  });

  it('Skal ikke vise noe når det ikke er aksjonspunkter', async () => {
    render(<SkalIkkeVisesNårDetIkkeErAksjonspunkter.Component />);
    expect(screen.queryByTestId('aksjonspunkt-text-container')).not.toBeInTheDocument();
    expect(screen.queryByText('Dette er en aksjonspunktmelding')).not.toBeInTheDocument();
  });

  it('Skal vise flere sammensatte children', async () => {
    render(<FlereSammensatteChildren.Component />);
    expect(screen.getByTestId('aksjonspunkt-text-container').children).toHaveLength(2);
    expect(screen.getByText('andre element')).toBeInTheDocument();
    expect(screen.getByText('tredje element')).toBeInTheDocument();
  });

  it('Skal vise overskrift separat fra meldingsteksten', () => {
    render(<MedOverskrift.Component />);

    expect(screen.getByRole('heading', { level: 3, name: 'Overskrift for aksjonspunkt' })).toBeInTheDocument();
    expect(screen.getByText('Beskrivelse av hva saksbehandler må gjøre.').tagName).toBe('P');
  });
});
