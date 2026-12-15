import { action } from 'storybook/actions';

import preview from '../../internal/storybook/.storybook/preview';
import { arbeidsgiverOpplysningerPerId } from '../testdata/arbeidsgiverOpplysningerPerId';
import { dokumenter } from '../testdata/dokumenter';
import { refusjonsandelerMedFørstegangsoverstyring } from '../testdata/førstegangsoverstyring';
import { refusjonsandelerMedFristAvslått } from '../testdata/fristAvslått';
import { refusjonsandelerMedTidligereOverstyring } from '../testdata/tidligereOverstyring';
import { refusjonsandelerMedTilkommetArbeidsforhold } from '../testdata/tilkommetArbeidsforhold';
import { FaktaRefusjonIndex } from './FaktaRefusjonIndex';
import type { AksjonspunktRefusjon, OverstyrRefusjonskravSubmitType } from './types/aksjonspunkt';
import type { RefusjonsandelDto } from './types/dataTypes';

import '@navikt/ft-plattform-komponenter/dist/style.css';
import '@navikt/ft-ui-komponenter/dist/style.css';

const meta = preview.meta({
  component: FaktaRefusjonIndex,
  args: {
    refusjonsandeler: [] as RefusjonsandelDto[],
    aksjonspunkt: [] as AksjonspunktRefusjon[],
    readOnly: true,
    erOverstyrer: false,
    kunOpphørAvRefusjon: false,
    arbeidsgiverOpplysningerPerId,
    dokumenter,
    åpneDokument: action('åpneDokument'),
    submitCallback: action('submit') as (data: OverstyrRefusjonskravSubmitType) => Promise<void>,
    setFormData: () => undefined,
  },
});

export const Førstegangsoverstyring = meta.story({
  args: {
    refusjonsandeler: refusjonsandelerMedFørstegangsoverstyring,
    readOnly: false,
    erOverstyrer: true,
  },
  parameters: {
    docs: {
      description: {
        story:
          'Klikk Overstyr for å starte førstegangsoverstyring. Avbryt overstyring viser Overstyr-knappen igjen. ' +
          'Overstyringsaksjonspunktet opprettes først ved innsending og får status UTFO.',
      },
    },
  },
});

export const IngenRefusjonsandeler = meta.story({
  args: {},
});

export const OpphørAvRefusjon = meta.story({
  args: {
    refusjonsandeler: refusjonsandelerMedFørstegangsoverstyring,
    readOnly: false,
    erOverstyrer: true,
    kunOpphørAvRefusjon: true,
  },
  parameters: {
    docs: {
      description: {
        story:
          'Med kunOpphørAvRefusjon kan overstyrer bare legge til én løpende periode med 0 kr per andel. ' +
          'Eksisterende perioder er låst. Fjern propen eller sett den til false for å tillate fri redigering.',
      },
    },
  },
});

export const OpphørEtterTidligereOverstyring = meta.story({
  args: {
    refusjonsandeler: refusjonsandelerMedTidligereOverstyring,
    readOnly: false,
    erOverstyrer: true,
    kunOpphørAvRefusjon: true,
    aksjonspunkt: [{ kode: 'OVERSTYR_REFUSJONSKRAV', status: 'UTFO', begrunnelse: 'Tidligere overstyring' }],
  },
});

export const AlleredeOpphørtRefusjon = meta.story({
  args: {
    refusjonsandeler: [
      {
        arbeidsgiverIdent: '999999999',
        journalpostId: '123456789',
        kilde: 'SAKSBEHANDLER',
        refusjonsperioder: [
          {
            fom: '2025-01-01',
            tom: '2025-03-31',
            refusjonPrMnd: 42000,
            refusjonUtfall: 'INNVILGET',
            overstyringÅrsak: 'UTMELDT',
          },
          {
            fom: '2025-04-01',
            tom: '9999-12-31',
            refusjonPrMnd: 0,
            refusjonUtfall: 'INNVILGET',
            overstyringÅrsak: 'UTMELDT',
          },
        ],
      },
    ],
    readOnly: false,
    erOverstyrer: true,
    kunOpphørAvRefusjon: true,
    aksjonspunkt: [
      {
        kode: 'OVERSTYR_REFUSJONSKRAV',
        status: 'UTFO',
        begrunnelse: 'Arbeidsgiver har meldt at refusjonskravet skal opphøre fra 1. april 2025.',
      },
    ],
  },
});

export const TilkommetArbeidsforhold = meta.story({
  args: {
    refusjonsandeler: refusjonsandelerMedTilkommetArbeidsforhold,
  },
});

export const FristAvslått = meta.story({
  args: {
    refusjonsandeler: refusjonsandelerMedFristAvslått,
    readOnly: false,
    erOverstyrer: true,
  },
});

export const TidligereOverstyring = meta.story({
  args: {
    refusjonsandeler: refusjonsandelerMedTidligereOverstyring,
    readOnly: false,
    erOverstyrer: true,
    aksjonspunkt: [
      {
        kode: 'OVERSTYR_REFUSJONSKRAV',
        status: 'UTFO',
        begrunnelse: 'Tidligere overstyring',
        vurdertAv: 'S123456',
        vurdertTidspunkt: '2026-10-23T16:01:39.853',
      },
    ],
  },
});
