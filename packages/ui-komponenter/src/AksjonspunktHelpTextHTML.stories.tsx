import preview from '../../internal/storybook/.storybook/preview';
import { AksjonspunktHelpTextHTML } from './AksjonspunktHelpTextHTML';

const meta = preview.meta({
  component: AksjonspunktHelpTextHTML,
});

export const Default = meta.story({
  args: {
    children: ['Dette er en aksjonspunktmelding', 'Dette er en annen aksjonspunktmelding'],
  },
});

export const MedOverskrift = meta.story({
  args: {
    heading: 'Overskrift for aksjonspunkt',
    children: 'Beskrivelse av hva saksbehandler må gjøre.',
  },
});

export const SkalIkkeVisesNårDetIkkeErAksjonspunkter = meta.story({
  args: {
    children: [],
  },
});

export const FlereSammensatteChildren = meta.story({
  args: {
    children: [null, 'andre element', <span key="1">tredje element</span>],
  },
});
export const EnStringTekst = meta.story({
  args: {
    children: 'en tekst',
  },
});

export const EnReactNodeTekst = meta.story({
  args: {
    children: <span>en react node</span>,
  },
});
