import { render, screen } from '@testing-library/react';

import * as stories from './OkAvbrytModal.stories';

const { Default } = stories;

describe('OkAvbrytModal', () => {
  it('skal rendre modal', async () => {
    render(<Default.Component />);

    expect(await screen.findByText('Dette er ein test')).toBeInTheDocument();
    expect(screen.getByText('OK')).toBeInTheDocument();
    expect(screen.getByText('Avbryt')).toBeInTheDocument();
  });
});
