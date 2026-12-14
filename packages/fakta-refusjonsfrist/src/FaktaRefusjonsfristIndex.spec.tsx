import { render, screen } from '@testing-library/react';

import { Refusjonsfrist } from './FaktaRefusjonsfristIndex.stories';

describe('FaktaRefusjonsfristIndex', () => {
  it('viser tittelen', () => {
    render(<Refusjonsfrist.Component />);

    expect(screen.getByRole('heading', { name: 'Refusjonsfrist', level: 2 })).toBeVisible();
  });

  it('viser arbeidsgiveren og den avslåtte perioden på tidslinjen', () => {
    render(<Refusjonsfrist.Component />);

    expect(screen.getByRole('heading', { name: 'Eksempelbedrift AS' })).toBeVisible();
    expect(screen.getByRole('button', { name: /Avslått periode/ })).toBeVisible();
  });
});
