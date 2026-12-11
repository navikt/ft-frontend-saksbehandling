import { render, screen } from '@testing-library/react';

import * as stories from './DateTimeLabel.stories';

const { Default, MedTilpassetUtrykk } = stories;

describe('DateTimeLabel', () => {
  it('skal vise dato med default format', async () => {
    render(<Default.Component />);

    expect(await screen.findByText('02.05.2024 - 09:54')).toBeInTheDocument();
  });

  it('skal vise datetime med tilpasset format', async () => {
    render(<MedTilpassetUtrykk.Component />);

    expect(await screen.findByText('2. mai 24 kl. 09:54:21')).toBeInTheDocument();
  });
});
