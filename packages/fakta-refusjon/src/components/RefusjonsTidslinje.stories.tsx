import { RawIntlProvider } from 'react-intl';

import type { Meta, StoryObj } from '@storybook/react-vite';
import { action } from 'storybook/actions';

import { createIntl } from '@navikt/ft-utils';

import type { RefusjonsandelDto, RefusjonsperiodeDto } from '../types/dataTypes';
import type { RefusjonsAndelTilVisning } from './Refusjonskrav/formValues';
import { RefusjonsTidslinje } from './RefusjonsTidslinje';

import messages from '../../i18n/nb_NO.json';

import '@navikt/ft-ui-komponenter/dist/style.css';

const intl = createIntl(messages);

const tilfeller: (Pick<RefusjonsperiodeDto, 'refusjonUtfall' | 'refusjonPrMnd' | 'overstyringÅrsak'> & {
  navn: string;
  kilde?: RefusjonsandelDto['kilde'];
})[] = [
  {
    navn: 'Fristvilkår innvilget, beløp ikke overstyrt (42 000 kr per måned)',
    refusjonUtfall: 'INNVILGET',
    refusjonPrMnd: 42000,
  },
  {
    navn: 'Fristvilkår innvilget, beløp ikke overstyrt (0 kr per måned)',
    refusjonUtfall: 'INNVILGET',
    refusjonPrMnd: 0,
  },
  {
    navn: 'Fristvilkår med redusert refusjon, beløp ikke overstyrt (42 000 kr per måned)',
    refusjonUtfall: 'REDUSERT',
    refusjonPrMnd: 42000,
  },
  {
    navn: 'Fristvilkår med redusert refusjon, beløp ikke overstyrt (0 kr per måned)',
    refusjonUtfall: 'REDUSERT',
    refusjonPrMnd: 0,
  },
  {
    navn: 'Utfall for fristvilkåret mangler, beløp ikke overstyrt (42 000 kr per måned)',
    refusjonPrMnd: 42000,
  },
  {
    navn: 'Utfall for fristvilkåret mangler, beløp ikke overstyrt (0 kr per måned)',
    refusjonPrMnd: 0,
  },
  {
    navn: 'Fristvilkår avslått fordi kravet kom etter fristen, beløp 42 000 kr per måned',
    refusjonUtfall: 'AVSLÅTT',
    refusjonPrMnd: 42000,
  },
  {
    navn: 'Fristvilkår avslått fordi kravet kom etter fristen, beløp 0 kr per måned',
    refusjonUtfall: 'AVSLÅTT',
    refusjonPrMnd: 0,
  },
  {
    navn: 'Fristvilkår innvilget, beløp overstyrt til 42 000 kr per måned med årsak «Utmeldt»',
    refusjonUtfall: 'INNVILGET',
    refusjonPrMnd: 42000,
    kilde: 'SAKSBEHANDLER',
    overstyringÅrsak: 'UTMELDT',
  },
  {
    navn: 'Fristvilkår innvilget, beløp overstyrt til 0 kr per måned med årsak «Utmeldt»',
    refusjonUtfall: 'INNVILGET',
    refusjonPrMnd: 0,
    kilde: 'SAKSBEHANDLER',
    overstyringÅrsak: 'UTMELDT',
  },
  {
    navn: 'Fristvilkår innvilget, perioden er ikke overstyrt selv om andelen har kilde saksbehandler (42 000 kr per måned)',
    refusjonUtfall: 'INNVILGET',
    refusjonPrMnd: 42000,
    kilde: 'SAKSBEHANDLER',
  },
  {
    navn: 'Fristvilkår innvilget, beløp overstyrt til 42 000 kr per måned med årsak «Ikke innenfor fristen»',
    refusjonUtfall: 'INNVILGET',
    refusjonPrMnd: 42000,
    kilde: 'SAKSBEHANDLER',
    overstyringÅrsak: 'IKKE_INNENFOR_FRIST',
  },
  {
    navn: 'Fristvilkår innvilget, beløp overstyrt til 42 000 kr per måned med årsak «Allerede direkte utbetalt»',
    refusjonUtfall: 'INNVILGET',
    refusjonPrMnd: 42000,
    kilde: 'SAKSBEHANDLER',
    overstyringÅrsak: 'ALLEREDE_DIREKTE_UTBETALT',
  },
  {
    navn: 'Fristvilkår med redusert refusjon, beløp overstyrt til 42 000 kr per måned med årsak «Utmeldt»',
    refusjonUtfall: 'REDUSERT',
    refusjonPrMnd: 42000,
    kilde: 'SAKSBEHANDLER',
    overstyringÅrsak: 'UTMELDT',
  },
];

const meta = {
  title: 'RefusjonsTidslinje',
  component: RefusjonsTidslinje,
  decorators: [
    Story => (
      <RawIntlProvider value={intl}>
        <Story />
      </RawIntlProvider>
    ),
  ],
  args: {
    truncate: false,
    refusjonsandeler: tilfeller.map<RefusjonsAndelTilVisning>(({ navn, kilde = 'INNTEKTSMELDING', ...periode }) => ({
      arbeidsgiverIdent: navn,
      kilde,
      refusjonsperioder: [{ ...periode, fom: '2025-01-01', tom: '2025-03-31', kilde }],
    })),
    formaterArbeidsgiverNavn: andel => andel.arbeidsgiverIdent,
    onSelectAndel: action('velg tilfelle'),
  },
  argTypes: {
    truncate: {
      control: 'boolean',
      description: 'Forkort radnavn til én linje. Slå av for å vise hele teksten over flere linjer.',
    },
  },
  parameters: {
    docs: {
      description: {
        component:
          'Viser dagens farger og ikoner i refusjonstidslinjen. Radnavnene beskriver tilfellene i designskjemaet, ' +
          'ikke arbeidsgivere. Hver rad beskriver utfallet for fristvilkåret, beløpet per måned ' +
          'og eventuell overstyringsårsak. En overstyrt periode har alltid et utfall og en overstyringsårsak. ' +
          'Perioder uten årsak er ikke overstyrt, selv om andelen har kilde Saksbehandler. ' +
          'Kontrollen truncate bytter mellom forkortede radnavn og full tekst over flere linjer. ' +
          'Dette er et sammenligningsgrunnlag, ikke vedtatte designvalg.',
      },
    },
  },
} satisfies Meta<typeof RefusjonsTidslinje>;

export default meta;

type Story = StoryObj<typeof meta>;

export const AlleTilfeller: Story = {};

export const BlandetAndel: Story = {
  args: {
    refusjonsandeler: [
      {
        arbeidsgiverIdent: 'Fristvilkår med ulike utfall, beløp overstyrt bare i februar og mars',
        kilde: 'SAKSBEHANDLER',
        refusjonsperioder: [
          {
            fom: '2025-01-01',
            tom: '2025-01-31',
            refusjonPrMnd: 42000,
            refusjonUtfall: 'INNVILGET',
            kilde: 'SAKSBEHANDLER',
          },
          {
            fom: '2025-02-01',
            tom: '2025-02-28',
            refusjonPrMnd: 32000,
            refusjonUtfall: 'REDUSERT',
            overstyringÅrsak: 'UTMELDT',
            kilde: 'SAKSBEHANDLER',
          },
          {
            fom: '2025-03-01',
            tom: '2025-03-31',
            refusjonPrMnd: 0,
            refusjonUtfall: 'INNVILGET',
            overstyringÅrsak: 'ALLEREDE_DIREKTE_UTBETALT',
            kilde: 'SAKSBEHANDLER',
          },
        ],
      },
    ],
  },
  parameters: {
    docs: {
      description: {
        story:
          'Samme andel har kilde Saksbehandler, men bare februar og mars har overstyringsårsak. ' +
          'I januar er fristvilkåret innvilget, og beløpet på 42 000 kr per måned er ikke overstyrt. ' +
          'I februar gir fristvilkåret redusert refusjon, og beløpet er overstyrt til 32 000 kr med årsak «Utmeldt». ' +
          'I mars er fristvilkåret innvilget, og beløpet er overstyrt til 0 kr med årsak «Allerede direkte utbetalt».',
      },
    },
  },
};
