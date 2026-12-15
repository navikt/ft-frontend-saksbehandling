import { action } from 'storybook/actions';

import preview from '../../internal/storybook/.storybook/preview';
import { arbeidsgiverOpplysningerPerId } from '../testdata/arbeidsgiverOpplysningerPerId';
import { dokumenter } from '../testdata/dokumenter';
import { refusjonsandelerMedFørstegangsoverstyring } from '../testdata/førstegangsoverstyring';
import { refusjonsandelerMedFristAvslått } from '../testdata/fristAvslått';
import { refusjonsandelerMedOpphørAvRefusjon } from '../testdata/opphørAvRefusjon';
import { refusjonsandelerMedOpphørtRefusjon } from '../testdata/tidligereOpphørtRefusjon';
import { refusjonsandelerMedTidligereOverstyring } from '../testdata/tidligereOverstyring';
import { refusjonsandelerMedTilkommetArbeidsforhold } from '../testdata/tilkommetArbeidsforhold';
import { FaktaRefusjonIndex } from './FaktaRefusjonIndex';
import type { AksjonspunktRefusjon, OverstyrRefusjonskravSubmitType } from './types/aksjonspunkt';

import '@navikt/ft-plattform-komponenter/dist/style.css';
import '@navikt/ft-ui-komponenter/dist/style.css';

const utførtOverstyring: AksjonspunktRefusjon = {
  kode: 'OVERSTYR_REFUSJONSKRAV',
  status: 'UTFO',
  begrunnelse: 'Arbeidsgiver har meldt at refusjonskravet skal opphøre fra 1. april 2025.',
  vurdertAv: 'S123456',
  vurdertTidspunkt: '2026-10-23T16:01:39.853',
};

const meta = preview.meta({
  component: FaktaRefusjonIndex,
  args: {
    aksjonspunkt: [],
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

export const IngenRefusjonsandeler = meta.story({
  args: {
    refusjonsandeler: [],
  },
});

export const Førstegangsoverstyring = meta.story({
  args: {
    refusjonsandeler: refusjonsandelerMedFørstegangsoverstyring,
    readOnly: false,
    erOverstyrer: true,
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
    aksjonspunkt: [utførtOverstyring],
  },
});

export const OpphørAvRefusjon = meta.story({
  args: {
    refusjonsandeler: refusjonsandelerMedOpphørAvRefusjon,
    readOnly: false,
    erOverstyrer: true,
    kunOpphørAvRefusjon: true,
  },
});

export const TidligereOpphørtRefusjon = meta.story({
  args: {
    refusjonsandeler: refusjonsandelerMedOpphørtRefusjon,
    readOnly: false,
    erOverstyrer: true,
    kunOpphørAvRefusjon: true,
    aksjonspunkt: [utførtOverstyring],
  },
});
