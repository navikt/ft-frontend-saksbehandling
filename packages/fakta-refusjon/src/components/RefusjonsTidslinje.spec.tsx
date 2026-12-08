import { RawIntlProvider } from 'react-intl';

import { render, screen, within } from '@testing-library/react';
import { vi } from 'vitest';

import { createIntl } from '@navikt/ft-utils';

import { refusjonsandelerForTreArbeidsgivere } from '../../testdata/treArbeidsgivere';
import type { RefusjonsandelDto } from '../types/dataTypes';
import { RefusjonsTidslinje } from './RefusjonsTidslinje';

import messages from '../../i18n/nb_NO.json';

const intl = createIntl(messages);

describe('RefusjonsTidslinje', () => {
  it.each([
    { refusjonUtfall: 'INNVILGET', beløp: 0, kilde: 'INNTEKTSMELDING', farge: 'neutral', status: 'Ingen refusjon' },
    { refusjonUtfall: undefined, beløp: 0, kilde: 'INNTEKTSMELDING', farge: 'neutral', status: 'Ingen refusjon' },
    { refusjonUtfall: undefined, beløp: 42000, kilde: 'INNTEKTSMELDING', farge: 'neutral', status: 'Refusjon' },
    { refusjonUtfall: 'INNVILGET', beløp: 42000, kilde: 'INNTEKTSMELDING', farge: 'success', status: 'Refusjon' },
    { refusjonUtfall: 'REDUSERT', beløp: 42000, kilde: 'INNTEKTSMELDING', farge: 'info', status: 'Refusjon' },
    { refusjonUtfall: 'INNVILGET', beløp: 42000, kilde: 'SAKSBEHANDLER', farge: 'warning', status: 'Overstyrt' },
    { refusjonUtfall: 'INNVILGET', beløp: 0, kilde: 'SAKSBEHANDLER', farge: 'warning', status: 'Overstyrt' },
    { refusjonUtfall: 'AVSLÅTT', beløp: 0, kilde: 'SAKSBEHANDLER', farge: 'danger', status: 'Avslått periode' },
    { refusjonUtfall: 'AVSLÅTT', beløp: 42000, kilde: 'INNTEKTSMELDING', farge: 'danger', status: 'Avslått periode' },
  ] satisfies {
    refusjonUtfall: RefusjonsandelDto['refusjonsperioder'][number]['refusjonUtfall'];
    beløp: number;
    kilde: RefusjonsandelDto['kilde'];
    farge: string;
    status: string;
  }[])(
    'viser $status med $farge for $kilde / $refusjonUtfall / $beløp',
    ({ refusjonUtfall, beløp, kilde, farge, status }) => {
      const original = refusjonsandelerForTreArbeidsgivere[0];
      render(
        <RefusjonsTidslinje
          refusjonsandeler={[
            {
              ...original,
              arbeidsgiverTittel: 'Brunostfabrikken AS',
              kilde,
              refusjonsperioder: [
                { ...original.refusjonsperioder[0], tom: '2025-03-31', refusjonUtfall, refusjonPrMnd: beløp, kilde },
              ],
            },
          ]}
          onSelectAndel={vi.fn()}
        />,
        { wrapper: ({ children }) => <RawIntlProvider value={intl}>{children}</RawIntlProvider> },
      );

      const periode = screen.getByRole('button', { name: new RegExp(status) });
      expect(periode).toHaveAttribute('data-color', farge);
      expect(!!within(periode).queryByTitle('Avslått periode')).toBe(refusjonUtfall === 'AVSLÅTT');
      expect(!!within(periode).queryByTitle('Endret av saksbehandler')).toBe(
        kilde === 'SAKSBEHANDLER' && refusjonUtfall !== 'AVSLÅTT',
      );
    },
  );
});
