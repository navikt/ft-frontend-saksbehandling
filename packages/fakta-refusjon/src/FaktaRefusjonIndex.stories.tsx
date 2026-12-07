import type { Meta, StoryObj } from '@storybook/react-vite';
import { action } from 'storybook/actions';

import type { ArbeidsgiverOpplysningerPerId } from '@navikt/ft-types';

import { refusjonsandelerMedFørstegangsoverstyring } from '../testdata/førstegangsoverstyring';
import { refusjonsandelerMedFristAvslått } from '../testdata/fristAvslått';
import { refusjonsandelerMedTidligereOverstyring } from '../testdata/tidligereOverstyring';
import { refusjonsandelerMedTilkommetArbeidsforhold } from '../testdata/tilkommetArbeidsforhold';
import { FaktaRefusjonIndex } from './FaktaRefusjonIndex';
import type { AksjonspunktRefusjon, OverstyrRefusjonskravSubmitType } from './types/aksjonspunkt';
import type { RefusjonsandelDto } from './types/dataTypes';

import '@navikt/ft-plattform-komponenter/dist/style.css';
import '@navikt/ft-ui-komponenter/dist/style.css';

const meta = {
  component: FaktaRefusjonIndex,
  args: {
    refusjonsandeler: [] as RefusjonsandelDto[],
    aksjonspunkt: [] as AksjonspunktRefusjon[],
    readOnly: true,
    erOverstyrer: false,
    arbeidsgiverOpplysningerPerId: {
      '999999999': {
        erPrivatPerson: false,
        identifikator: '999999999',
        navn: 'Brunostfabrikken og ostehøvelproduksjonen i Nord-Norge AS',
      },
      '888888888': {
        erPrivatPerson: false,
        identifikator: '888888888',
        navn: 'Ostehøvel Outlet AS',
      },
      '777777777': {
        erPrivatPerson: false,
        identifikator: '777777777',
        navn: 'Nordlys Teknologi AS',
      },
    } as ArbeidsgiverOpplysningerPerId,
    dokumenter: [
      {
        journalpostId: '123456790',
        dokumentId: '222222222',
        tidspunkt: '2025-04-10T10:45:00',
        tittel: 'Endret inntektsmelding',
      },
      {
        journalpostId: '123456789',
        dokumentId: '111111111',
        tidspunkt: '2024-12-20T08:30:00',
        tittel: 'Inntektsmelding',
      },
      {
        journalpostId: '123456791',
        dokumentId: '333333333',
        tidspunkt: '2025-02-01T11:00:00',
        tittel: 'Inntektsmelding',
      },
      {
        journalpostId: '12416523',
        dokumentId: '444444444',
        tidspunkt: '2026-12-07T08:00:00',
        tittel: 'Inntektsmelding',
      },
      {
        journalpostId: '12416525',
        dokumentId: '12416525',
        tidspunkt: '2026-12-07T10:40:00',
        tittel: 'Inntektsmelding',
      },
      {
        journalpostId: '12416526',
        dokumentId: '12416526',
        tidspunkt: '2026-12-07T10:40:00',
        tittel: 'Inntektsmelding',
      },
    ],
    åpneDokument: action('åpneDokument'),
    submitCallback: action('submit') as (data: OverstyrRefusjonskravSubmitType) => Promise<void>,
    setFormData: () => undefined,
  },
} satisfies Meta<typeof FaktaRefusjonIndex>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Førstegangsoverstyring: Story = {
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
};

export const IngenRefusjonsandeler: Story = {
  args: {},
};

export const TilkommetArbeidsforhold: Story = {
  args: {
    refusjonsandeler: refusjonsandelerMedTilkommetArbeidsforhold,
  },
};

export const FristAvslått: Story = {
  args: {
    refusjonsandeler: refusjonsandelerMedFristAvslått,
    readOnly: false,
    erOverstyrer: true,
  },
};

export const TidligereOverstyring: Story = {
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
};
