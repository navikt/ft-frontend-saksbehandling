import { render, screen } from '@testing-library/react';

import { Refusjonsfrist } from './FaktaRefusjonsfristIndex.stories';

describe('FaktaRefusjonsfristIndex', () => {
  it('viser tittelen', () => {
    render(<Refusjonsfrist.Component />);

    expect(screen.getByRole('heading', { name: 'Refusjonsfrist', level: 2 })).toBeVisible();
  });
});
