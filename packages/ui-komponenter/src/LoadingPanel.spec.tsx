import { render, screen } from '@testing-library/react';

import * as stories from './LoadingPanel.stories';

const { Default } = stories;

describe('LoadingPanel', () => {
  it('skal vise lasteikon', async () => {
    render(<Default.Component />);

    expect(await screen.findByText('Venter…')).toBeInTheDocument();
  });
});
