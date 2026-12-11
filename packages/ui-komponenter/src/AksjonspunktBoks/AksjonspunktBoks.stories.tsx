import { HStack, TextField, VStack } from '@navikt/ds-react';

import preview from '../../../internal/storybook/.storybook/preview';
import { AksjonspunktBoks } from './AksjonspunktBoks';

const meta = preview.meta({
  title: 'AksjonspunktBoks',
  component: AksjonspunktBoks,
  args: {
    tittel: 'Dette er en tittel på aksjonspunktboksen',
    children: (
      <VStack gap="space-16">
        <TextField label="Fødselsdato" htmlSize={20} />
        <TextField label="Begrunnelse" htmlSize={50} />
      </VStack>
    ),
  },
});

export const OpprettetAksjonspunkt = meta.story({
  args: {
    aksjonspunkt: {
      definisjon: '1234',
      status: 'OPPR',
    },
  },
});

export const OpprettetAksjonspunktMedBeskrivelse = meta.story({
  args: {
    aksjonspunkt: {
      definisjon: '1234',
      status: 'OPPR',
    },
    beskrivelse: 'Dette er en beskrivelse av aksjonspunktet',
  },
});

export const UtførtAksjonspunkt = meta.story({
  args: {
    aksjonspunkt: {
      definisjon: '1234',
      status: 'UTFO',
    },
  },
});

export const ReturnertAksjonspunkt = meta.story({
  args: {
    aksjonspunkt: {
      definisjon: '1234',
      status: 'OPPR',
    },
  },
});

export const UtenAksjonspunkt = meta.story({
  args: {
    aksjonspunkt: undefined,
  },
});

export const MedSidestillingIHStack = meta.story({
  args: {
    aksjonspunkt: undefined,
  },
  decorators: Story => {
    return (
      <HStack gap="space-16">
        <Story />
        <Story />
        <Story />
        <Story />
      </HStack>
    );
  },
});
