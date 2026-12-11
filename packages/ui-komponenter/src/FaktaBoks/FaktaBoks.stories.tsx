import { PlantIcon } from '@navikt/aksel-icons';
import { VStack } from '@navikt/ds-react';

import preview from '../../../internal/storybook/.storybook/preview';
import { LabeledValue } from '../LabeledValue/LabeledValue';
import { FaktaBoks } from './FaktaBoks';

const meta = preview.meta({
  title: 'FaktaBoks',
  component: FaktaBoks,
  args: {
    tittel: 'Sammenligningsgrunnlag § 8-30 fra A-ordningen',
    children: (
      <VStack gap="space-16">
        <LabeledValue label="Fødselsdato" value="20.02.2025" />
        <LabeledValue label="Begrunnelse" value="Blablabla godkjent heihei" />
      </VStack>
    ),
  },
});

export const Basic = meta.story({
  args: {},
});
export const MedBeskrivelse = meta.story({
  args: {
    beskrivelse: 'Inntekt og ytelser etter kap. 8, 9 og 14 de 12 siste månedene',
  },
});

export const MedIkon = meta.story({
  args: {
    ikon: <PlantIcon fontSize="3rem" aria-hidden />,
  },
});

export const MedBeskrivelseOgIkon = meta.story({
  args: {
    ikon: <PlantIcon fontSize="3rem" aria-hidden />,
    beskrivelse: 'Inntekt og ytelser etter kap. 8, 9 og 14 de 12 siste månedene',
  },
});
