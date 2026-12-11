import preview from '../../internal/storybook/.storybook/preview';
import { UtvidbarTekst } from './UtvidbarTekst';

const meta = preview.meta({
  component: UtvidbarTekst,
});

export const UtvidbarTekstKnappVises = meta.story(() => (
  <UtvidbarTekst tekst="Dette er en lang tekst som har en lengde på mer enn 100 tegn som viser funksjonaliteten av UtvidbarTekst-komponenten." />
));

export const UtvidbarTekstKnappVisesIkke = meta.story(() => (
  <UtvidbarTekst tekst="Dette er en kort tekst som ikke skal ha UtvidbarTekst-knapp" />
));
