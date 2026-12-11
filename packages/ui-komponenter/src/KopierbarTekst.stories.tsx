import preview from '../../internal/storybook/.storybook/preview';
import { KopierbarTekst } from './KopierbarTekst';

const meta = preview.meta({
  component: KopierbarTekst,
});

export const MedUlikVisningFraKopierbarTekst = meta.story({
  args: {
    tekst: 'Dette er den kopierte teksten',
    children: <span>Når du klikker på denne teksten blir en tekst kopiert til utklippstavlen</span>,
  },
});
export const MedLikVisningSomKopierbarTekst = meta.story({
  args: {
    tekst: 'Denne teksten kopieres når du klikker på den',
  },
});

export const Inline = meta.story({
  decorators: [
    Story => (
      <div>
        <span>ikke alle elementer er kopierbar {'--->'} </span>
        <Story />
        <span>{' <---'}</span>
      </div>
    ),
  ],
  args: {
    tekst: '100000',
  },
});
