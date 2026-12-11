import { render, screen } from '@testing-library/react';

import * as stories from './DateLabel.stories';

const { Default, MedTilpassetUtrykk } = stories;

describe('DateLabel', () => {
  it('skal vise dato med default format', async () => {
    render(<Default.Component />);

    expect(await screen.findByText('02.10.2017')).toBeInTheDocument();
  });

  it('skal vise dato med tilpasset format', async () => {
    render(<MedTilpassetUtrykk.Component />);

    expect(await screen.findByText('2. oktober 17')).toBeInTheDocument();
  });
});
