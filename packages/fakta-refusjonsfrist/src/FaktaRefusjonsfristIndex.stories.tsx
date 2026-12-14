import { action } from 'storybook/actions';

import preview from '../../internal/storybook/.storybook/preview';
import { FaktaRefusjonsfristIndex } from '../index';

import '@navikt/ft-ui-komponenter/dist/style.css';

const meta = preview.meta({
  component: FaktaRefusjonsfristIndex,
  args: {
    refusjonsandeler: [
      {
        arbeidsgiverIdent: 'Eksempelbedrift AS',
        kilde: 'INNTEKTSMELDING',
        refusjonsperioder: [
          {
            fom: '2025-01-01',
            tom: '2025-01-31',
            refusjonPrMnd: 42000,
            refusjonUtfall: 'AVSLÅTT',
          },
          {
            fom: '2025-02-01',
            tom: '2025-03-31',
            refusjonPrMnd: 42000,
            refusjonUtfall: 'INNVILGET',
          },
        ],
      },
    ],
    formaterArbeidsgiverNavn: andel => andel.arbeidsgiverIdent,
    onSelectAndel: action('velg andel'),
  },
});

export const Refusjonsfrist = meta.story({});
