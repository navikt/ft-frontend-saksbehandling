import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { UtvidbarTekst } from './UtvidbarTekst';

describe('UtvidbarTekst', () => {
  it('skal formidle om teksten er utvidet og kunne utvides og felles inn med tastatur', async () => {
    const user = userEvent.setup();
    const tekst = 'Dette er en tekst som kan utvides.';
    render(<UtvidbarTekst tekst={tekst} maksLengde={10} />);

    const button = screen.getByRole('button', { expanded: false });
    expect(screen.getByText('Dette er e...')).toBeInTheDocument();

    await user.tab();
    expect(button).toHaveFocus();
    await user.keyboard('{Enter}');

    expect(screen.getByRole('button', { expanded: true })).toBe(button);
    expect(screen.getByText(tekst)).toBeInTheDocument();

    await user.keyboard(' ');

    expect(screen.getByRole('button', { expanded: false })).toBe(button);
    expect(screen.getByText('Dette er e...')).toBeInTheDocument();
  });
});
