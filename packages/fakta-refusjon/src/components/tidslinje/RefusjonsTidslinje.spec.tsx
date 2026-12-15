import type { ComponentProps } from 'react';
import { RawIntlProvider } from 'react-intl';

import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';

import { createIntl } from '@navikt/ft-utils';

import { refusjonsandelerForTreArbeidsgivere } from '../../../testdata/treArbeidsgivere';
import type { RefusjonsandelDto, RefusjonUtfall, RefusjonUtfallÅrsak } from '../../types/dataTypes';
import { RefusjonsTidslinje } from './RefusjonsTidslinje';

import messages from '../../../i18n/nb_NO.json';

const intl = createIntl(messages);

describe('RefusjonsTidslinje', () => {
  it('sorterer etter tidligste refusjonsperiode og beholder opprinnelig andelsindeks', async () => {
    const original = refusjonsandelerForTreArbeidsgivere[0];
    const refusjonsandeler: RefusjonsandelDto[] = [
      {
        ...original,
        arbeidsgiverIdent: 'sen',
        refusjonsperioder: [{ ...original.refusjonsperioder[0], fom: '2025-03-01', tom: '2025-03-31' }],
      },
      { ...original, arbeidsgiverIdent: 'tom', refusjonsperioder: [] },
      {
        ...original,
        arbeidsgiverIdent: 'tidlig',
        refusjonsperioder: [
          { ...original.refusjonsperioder[0], fom: '2025-04-01', tom: '2025-04-30' },
          { ...original.refusjonsperioder[0], fom: '2025-01-01', tom: '2025-01-31' },
        ],
      },
    ];
    const opprinneligeAndeler = structuredClone(refusjonsandeler);
    const onSelectAndel = vi.fn();
    render(
      <RefusjonsTidslinje
        refusjonsandeler={refusjonsandeler}
        formaterArbeidsgiverNavn={andel => andel.arbeidsgiverIdent}
        onSelectAndel={onSelectAndel}
      />,
      { wrapper: ({ children }) => <RawIntlProvider value={intl}>{children}</RawIntlProvider> },
    );

    expect(screen.getAllByRole('heading', { level: 3 }).map(heading => heading.textContent)).toEqual([
      'tidlig',
      'sen',
      'tom',
    ]);
    const perioder = screen.getAllByRole('listitem');
    await userEvent.click(within(perioder[0]).getAllByRole('button')[0]);
    expect(onSelectAndel).toHaveBeenLastCalledWith(2);
    await userEvent.click(within(perioder[perioder.length - 1]).getAllByRole('button')[0]);
    expect(onSelectAndel).toHaveBeenLastCalledWith(0);
    expect(refusjonsandeler).toEqual(opprinneligeAndeler);
  });

  it('forkorter radnavn som standard og lar forkortingen slås av og på', () => {
    const navn = 'Fristvilkår innvilget, beløp overstyrt til 42 000 kr per måned med årsak «Utmeldt»';
    const andel = refusjonsandelerForTreArbeidsgivere[0];
    const props: ComponentProps<typeof RefusjonsTidslinje> = {
      refusjonsandeler: [andel],
      formaterArbeidsgiverNavn: () => navn,
      onSelectAndel: vi.fn(),
    };
    const { rerender } = render(<RefusjonsTidslinje {...props} />, {
      wrapper: ({ children }) => <RawIntlProvider value={intl}>{children}</RawIntlProvider>,
    });

    expect(screen.getByRole('heading', { name: navn })).toHaveClass('aksel-typo--truncate');

    rerender(<RefusjonsTidslinje {...props} truncate={false} />);

    const radnavn = screen.getByRole('heading', { name: navn });
    expect(radnavn).not.toHaveClass('aksel-typo--truncate');
    expect(radnavn).toHaveStyle({ whiteSpace: 'normal' });

    rerender(<RefusjonsTidslinje {...props} truncate />);

    expect(radnavn).toHaveClass('aksel-typo--truncate');
    expect(radnavn.style.whiteSpace).toBe('');
  });

  it.each([
    {
      refusjonUtfall: 'INNVILGET',
      beløp: 0,
      kilde: 'INNTEKTSMELDING',
      overstyringÅrsak: undefined,
      farge: 'neutral',
      status: 'Ingen refusjon',
    },
    {
      refusjonUtfall: undefined,
      beløp: 0,
      kilde: 'INNTEKTSMELDING',
      overstyringÅrsak: undefined,
      farge: 'warning',
      status: 'Ingen refusjon',
    },
    {
      refusjonUtfall: undefined,
      beløp: 42000,
      kilde: 'INNTEKTSMELDING',
      overstyringÅrsak: undefined,
      farge: 'warning',
      status: 'Refusjon',
    },
    {
      refusjonUtfall: 'INNVILGET',
      beløp: 42000,
      kilde: 'INNTEKTSMELDING',
      overstyringÅrsak: undefined,
      farge: 'success',
      status: 'Refusjon',
    },
    {
      refusjonUtfall: 'REDUSERT',
      beløp: 42000,
      kilde: 'INNTEKTSMELDING',
      overstyringÅrsak: undefined,
      farge: 'success',
      status: 'Refusjon',
    },
    {
      refusjonUtfall: 'REDUSERT',
      beløp: 0,
      kilde: 'INNTEKTSMELDING',
      overstyringÅrsak: undefined,
      farge: 'danger',
      status: 'Ingen refusjon',
    },
    {
      refusjonUtfall: 'INNVILGET',
      beløp: 42000,
      kilde: 'SAKSBEHANDLER',
      overstyringÅrsak: 'UTMELDT',
      farge: 'info',
      status: 'Overstyrt',
    },
    {
      refusjonUtfall: 'INNVILGET',
      beløp: 0,
      kilde: 'SAKSBEHANDLER',
      overstyringÅrsak: 'ALLEREDE_DIREKTE_UTBETALT',
      farge: 'neutral',
      status: 'Ingen refusjon',
    },
    {
      refusjonUtfall: 'INNVILGET',
      beløp: 42000,
      kilde: 'SAKSBEHANDLER',
      overstyringÅrsak: undefined,
      farge: 'success',
      status: 'Refusjon',
    },
    {
      refusjonUtfall: 'INNVILGET',
      beløp: 42000,
      kilde: 'INNTEKTSMELDING',
      overstyringÅrsak: 'IKKE_INNENFOR_FRIST',
      farge: 'info',
      status: 'Overstyrt',
    },
    {
      refusjonUtfall: 'AVSLÅTT',
      beløp: 0,
      kilde: 'SAKSBEHANDLER',
      overstyringÅrsak: undefined,
      farge: 'danger',
      status: 'Avslått periode',
    },
    {
      refusjonUtfall: 'AVSLÅTT',
      beløp: 42000,
      kilde: 'INNTEKTSMELDING',
      overstyringÅrsak: undefined,
      farge: 'danger',
      status: 'Avslått periode',
    },
  ] satisfies {
    refusjonUtfall: RefusjonUtfall | undefined;
    beløp: number;
    kilde: RefusjonsandelDto['kilde'];
    overstyringÅrsak: RefusjonUtfallÅrsak | undefined;
    farge: string;
    status: string;
  }[])(
    'viser $status med $farge for $kilde / $refusjonUtfall / $beløp / $overstyringÅrsak',
    ({ refusjonUtfall, beløp, kilde, overstyringÅrsak, farge, status }) => {
      const original = refusjonsandelerForTreArbeidsgivere[0];
      render(
        <RefusjonsTidslinje
          refusjonsandeler={[
            {
              ...original,
              kilde,
              refusjonsperioder: [
                {
                  ...original.refusjonsperioder[0],
                  tom: '2025-03-31',
                  refusjonUtfall,
                  refusjonPrMnd: beløp,
                  overstyringÅrsak,
                },
              ],
            },
          ]}
          formaterArbeidsgiverNavn={andel => andel.arbeidsgiverIdent}
          onSelectAndel={vi.fn()}
        />,
        { wrapper: ({ children }) => <RawIntlProvider value={intl}>{children}</RawIntlProvider> },
      );

      const periode = screen.getByRole('button', { name: new RegExp(status) });
      expect(periode).toHaveAttribute('data-color', farge);
      expect(!!within(periode).queryByTitle('Avslått periode')).toBe(refusjonUtfall === 'AVSLÅTT');
      expect(!!within(periode).queryByTitle('Utfall for fristvilkåret mangler')).toBe(refusjonUtfall === undefined);
      expect(!!within(periode).queryByTitle('Endret av saksbehandler')).toBe(!!overstyringÅrsak);
    },
  );
});
