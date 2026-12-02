import type { ComponentProps } from 'react';
import { RawIntlProvider } from 'react-intl';

import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';

import { RhfForm } from '@navikt/ft-form-hooks';
import { createIntl, formaterArbeidsgiver, TIDENES_ENDE } from '@navikt/ft-utils';

import { arbeidsgiverOpplysningerPerId } from '../../../testdata/arbeidgiverOpplysningerPerId';
import { dokumenterPåSaken } from '../../../testdata/dokumenter';
import { refusjonsandelerForTreArbeidsgivere, refusjonsandelMedFristAvslag } from '../../../testdata/refusjonsandeler';
import type { AksjonspunktRefusjon } from '../../types/aksjonspunkt';
import type { RefusjonsandelDto } from '../../types/dataTypes';
import type { OverstyrRefusjonFormValues, RefusjonsAndelFormValues } from './formValues';
import { RefusjonskravForm } from './RefusjonskravForm';

import messages from '../../../i18n/nb_NO.json';

vi.mock(import('@navikt/ft-form-hooks'), async importOriginal => {
  const original = await importOriginal();
  return { ...original, RhfForm: vi.fn(original.RhfForm) };
});

const intl = createIntl(messages);

const getTidslinjePerioder = () =>
  screen.getAllByRole('listitem').map(periode => within(periode).getAllByRole('button')[0]);

describe('RefusjonskravForm', () => {
  it.each([{ refusjonPrMnd: 50000 }, { fom: '2025-01-02' }, { tom: '2025-02-28' }])(
    'krever årsak for mellomlagret endring med lukket rad: %j',
    async endring => {
      const submitCallback = vi.fn().mockResolvedValue(undefined);
      const andel = {
        ...refusjonsandelerForTreArbeidsgivere[0],
        refusjonsperioder: [refusjonsandelerForTreArbeidsgivere[0].refusjonsperioder[0]],
      };
      renderOverstyring({
        refusjonsandeler: [andel],
        submitCallback,
        formData: {
          erOverstyring: true,
          begrunnelse: 'Endret refusjon',
          refusjonsandeler: [
            {
              ...andel,
              arbeidsgiverTittel: 'Brunostfabrikken AS',
              refusjonsperioder: [{ ...andel.refusjonsperioder[0], ...endring }],
            },
          ],
        },
      });

      expect(screen.queryByRole('combobox')).not.toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Bekreft og fortsett' })).toBeDisabled();
      await submitForm();
      expect(submitCallback).not.toHaveBeenCalled();

      await userEvent.click(screen.getByRole('button', { name: 'Vis mer' }));
      await velgÅrsaker();
      await userEvent.click(screen.getByRole('button', { name: 'Vis mindre' }));
      await submitForm();
      expect(submitCallback).toHaveBeenCalledWith(
        expect.objectContaining({
          overstyrteAndeler: [
            expect.objectContaining({
              refusjonsperioder: [expect.objectContaining({ utfallÅrsak: 'UTMELDT' })],
            }),
          ],
        }),
      );
      expect(submitCallback.mock.calls[0][0]).not.toHaveProperty('refusjonskrav');
    },
  );

  it('sorterer begge kolonner i begge retninger uten å flytte skjemafelt, ekspansjon eller dokumentkobling', async () => {
    const submitCallback = vi.fn().mockResolvedValue(undefined);
    const åpneDokument = vi.fn();
    const refusjonsandeler = refusjonsandelerForTreArbeidsgivere.toReversed();
    renderOverstyring({ refusjonsandeler, submitCallback, åpneDokument });
    const radnavn = () =>
      within(screen.getByRole('table'))
        .getAllByRole('row')
        .filter(rad => within(rad).queryAllByRole('cell').length === 7)
        .map(rad => within(rad).getAllByRole('cell')[0].textContent?.split(' (')[0]);
    const fraKolonne = screen.getByRole('columnheader', { name: 'Refusjon fra' });
    const arbeidsgiverKolonne = screen.getByRole('columnheader', { name: 'Arbeidsgiver' });

    expect(radnavn()).toEqual(['Brunostfabrikken AS', 'Ostehøvel Outlet AS', 'Nordlys Teknologi AS']);
    expect(fraKolonne).toHaveAttribute('aria-sort', 'ascending');
    await userEvent.click(getTidslinjePerioder()[1]);
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    const beløp = within(getÅpentAndelInnhold('Ostehøvel Outlet AS')).getByRole('textbox', {
      name: 'Refusjonsbeløp per måned',
    });
    await userEvent.clear(beløp);
    await userEvent.type(beløp, '33000');
    await velgÅrsaker();
    await userEvent.click(within(fraKolonne).getByRole('button'));
    expect(radnavn()).toEqual(['Nordlys Teknologi AS', 'Ostehøvel Outlet AS', 'Brunostfabrikken AS']);
    expect(fraKolonne).toHaveAttribute('aria-sort', 'descending');

    await userEvent.click(within(arbeidsgiverKolonne).getByRole('button'));
    expect(radnavn()).toEqual(['Brunostfabrikken AS', 'Nordlys Teknologi AS', 'Ostehøvel Outlet AS']);
    expect(arbeidsgiverKolonne).toHaveAttribute('aria-sort', 'ascending');
    await userEvent.click(within(arbeidsgiverKolonne).getByRole('button'));
    expect(radnavn()).toEqual(['Ostehøvel Outlet AS', 'Nordlys Teknologi AS', 'Brunostfabrikken AS']);
    expect(arbeidsgiverKolonne).toHaveAttribute('aria-sort', 'descending');
    expect(
      within(getÅpentAndelInnhold('Ostehøvel Outlet AS')).getByRole('textbox', {
        name: 'Refusjonsbeløp per måned',
      }),
    ).toHaveValue('33000');
    const ostehøvelRad = within(screen.getByRole('row', { name: /Ostehøvel Outlet AS/ }));
    await userEvent.click(ostehøvelRad.getByRole('button', { name: 'Åpne PDF' }));
    expect(åpneDokument).toHaveBeenLastCalledWith('123456790', '222222222');
    await userEvent.click(ostehøvelRad.getByRole('button', { name: 'Vis mindre' }));
    await userEvent.click(getTidslinjePerioder()[1]);
    expect(ostehøvelRad.getByRole('button', { name: 'Vis mindre' })).toBeVisible();
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    await userEvent.type(screen.getByRole('textbox', { name: 'Begrunnelse' }), 'Endret refusjon');
    const bekreftKnapp = screen.getByRole('button', { name: 'Bekreft og fortsett' });
    await waitFor(() => expect(bekreftKnapp).toBeEnabled());
    await userEvent.click(bekreftKnapp);
    await waitFor(() => expect(submitCallback).toHaveBeenCalledTimes(1));
    expect(submitCallback.mock.calls[0][0].overstyrteAndeler).toEqual([
      expect.objectContaining({
        arbeidsgiverIdent: '777777777',
        refusjonsperioder: [expect.objectContaining({ refusjonPrMnd: 28000 })],
      }),
      expect.objectContaining({
        arbeidsgiverIdent: '888888888',
        refusjonsperioder: [expect.objectContaining({ refusjonPrMnd: 33000 })],
      }),
      expect.objectContaining({
        arbeidsgiverIdent: '999999999',
        refusjonsperioder: [
          expect.objectContaining({ refusjonPrMnd: 42000 }),
          expect.objectContaining({ refusjonPrMnd: 37500 }),
        ],
      }),
    ]);
    expect(refusjonsandeler).toEqual(refusjonsandelerForTreArbeidsgivere.toReversed());
  });

  it('skiller andeler for samme arbeidsgiver med ulik kilde ved sortering', async () => {
    const original = refusjonsandelerForTreArbeidsgivere[0];
    const åpneDokument = vi.fn();
    const submitCallback = vi.fn().mockResolvedValue(undefined);
    renderOverstyring({
      åpneDokument,
      submitCallback,
      refusjonsandeler: [
        {
          ...original,
          kilde: 'SAKSBEHANDLER',
          journalpostId: '123456790',
          refusjonsperioder: [original.refusjonsperioder[1]],
        },
        { ...original, refusjonsperioder: [original.refusjonsperioder[0]] },
      ],
    });
    const rader = () => screen.getAllByRole('row', { name: /Brunostfabrikken AS/ });
    expect(within(rader()[0]).getAllByRole('cell')[1]).toHaveTextContent('01.01.2025');
    await userEvent.click(within(rader()[0]).getByRole('button', { name: 'Vis mer' }));
    const beløp = within(getÅpentAndelInnhold('Brunostfabrikken AS')).getByRole('textbox', {
      name: 'Refusjonsbeløp per måned',
    });
    await userEvent.clear(beløp);
    await userEvent.type(beløp, '43000');
    await velgÅrsaker();
    await userEvent.click(screen.getByRole('button', { name: 'Refusjon fra' }));
    expect(within(rader()[0]).getByRole('button', { name: 'Vis mer' })).toBeVisible();
    expect(within(rader()[1]).getByRole('button', { name: 'Vis mindre' })).toBeVisible();
    await userEvent.click(within(rader()[0]).getByRole('button', { name: 'Åpne PDF' }));
    expect(åpneDokument).toHaveBeenLastCalledWith('123456790', '222222222');
    await userEvent.click(within(rader()[1]).getByRole('button', { name: 'Åpne PDF' }));
    expect(åpneDokument).toHaveBeenLastCalledWith('123456789', '111111111');
    await userEvent.type(screen.getByRole('textbox', { name: 'Begrunnelse' }), 'Endret første periode');
    await userEvent.click(screen.getByRole('button', { name: 'Bekreft og fortsett' }));
    await waitFor(() => expect(submitCallback).toHaveBeenCalledTimes(1));
    expect(submitCallback.mock.calls[0][0].overstyrteAndeler).toEqual([
      expect.objectContaining({
        arbeidsgiverIdent: original.arbeidsgiverIdent,
        refusjonsperioder: [expect.objectContaining({ fom: '2025-04-01', refusjonPrMnd: 37500 })],
      }),
      expect.objectContaining({
        arbeidsgiverIdent: original.arbeidsgiverIdent,
        refusjonsperioder: [expect.objectContaining({ fom: '2025-01-01', refusjonPrMnd: 43000 })],
      }),
    ]);
  });

  it('beholder deterministisk rekkefølge ved lik refusjonsstart og håndterer tomme perioder', async () => {
    renderForm({
      refusjonsandeler: [
        { ...refusjonsandelerForTreArbeidsgivere[2], refusjonsperioder: [] },
        refusjonsandelerForTreArbeidsgivere[0],
        {
          ...refusjonsandelerForTreArbeidsgivere[1],
          refusjonsperioder: [{ ...refusjonsandelerForTreArbeidsgivere[1].refusjonsperioder[0], fom: '2025-01-01' }],
        },
      ],
    });
    const navn = () =>
      within(screen.getByRole('table'))
        .getAllByRole('row')
        .slice(1)
        .map(rad => within(rad).getAllByRole('cell')[0].textContent);
    const opprinneligRekkefølge = navn();
    expect(opprinneligRekkefølge.at(-1)).toContain('Nordlys Teknologi AS');
    await userEvent.click(screen.getByRole('button', { name: 'Refusjon fra' }));
    expect(navn()).toEqual(opprinneligRekkefølge);
    await userEvent.click(screen.getByRole('button', { name: 'Refusjon fra' }));
    expect(navn()).toEqual(opprinneligRekkefølge);
  });

  it('viser bekreftede perioder og beløp under redigering og etter submit frem til nye props mottas', async () => {
    const original = refusjonsandelerForTreArbeidsgivere[0];
    const submitCallback = vi.fn().mockResolvedValue(undefined);
    const props = {
      ...original,
      refusjonsperioder: [original.refusjonsperioder[0]],
    };
    const { rerender } = renderOverstyring({ refusjonsandeler: [props], submitCallback });
    await userEvent.click(screen.getByRole('button', { name: 'Vis mer' }));
    const beløp = screen.getByRole('textbox', { name: 'Refusjonsbeløp per måned' });
    await userEvent.clear(beløp);
    await userEvent.type(beløp, '50000');
    await userEvent.type(screen.getByRole('textbox', { name: 'Begrunnelse' }), 'Endret refusjon');
    await userEvent.click(screen.getByRole('button', { name: 'Legg til periode' }));
    await userEvent.type(screen.getByRole('textbox', { name: 'Periode fra og med' }), '01.02.2025');
    await userEvent.type(screen.getAllByRole('textbox', { name: 'Refusjonsbeløp per måned' })[1], '0');
    await velgÅrsaker();
    expect(getTidslinjePerioder()).toHaveLength(1);
    await userEvent.hover(getTidslinjePerioder()[0]);
    const tooltip = await screen.findByRole('dialog', {}, { timeout: 2000 });
    expect(within(tooltip).getByText(/42\s000/)).toHaveTextContent('kr');
    expect(tooltip).toHaveTextContent('01.01.2025 - 31.03.2025');
    await userEvent.unhover(getTidslinjePerioder()[0]);
    await userEvent.click(screen.getByRole('button', { name: 'Bekreft og fortsett' }));
    await waitFor(() => expect(submitCallback).toHaveBeenCalledTimes(1));
    expect(getTidslinjePerioder()).toHaveLength(1);
    rerender(
      <RefusjonskravForm
        aksjonspunkt={[{ kode: 'OVERSTYR_REFUSJONSKRAV', status: 'UTFO' }]}
        refusjonsandeler={[
          {
            ...props,
            refusjonsperioder: [
              { ...props.refusjonsperioder[0], tom: '2025-01-31', refusjonPrMnd: 49000 },
              { ...props.refusjonsperioder[0], fom: '2025-02-01', refusjonPrMnd: 0 },
            ],
          },
        ]}
        dokumenter={dokumenterPåSaken}
        åpneDokument={vi.fn()}
        arbeidsgiverOpplysningerPerId={arbeidsgiverOpplysningerPerId}
        readOnly={false}
        erOverstyrer
        submitCallback={submitCallback}
        setFormData={vi.fn()}
      />,
    );
    expect(getTidslinjePerioder()).toHaveLength(2);
    await userEvent.hover(getTidslinjePerioder()[0]);
    expect(within(await screen.findByRole('dialog', {}, { timeout: 2000 })).getByText(/49\s000/)).toHaveTextContent(
      'kr',
    );
    expect(screen.getAllByRole('textbox', { name: 'Refusjonsbeløp per måned' })[0]).toHaveValue('50000');
  });

  it.each([
    { utfall: 'INNVILGET', beløp: 0, kilde: 'INNTEKTSMELDING', farge: 'neutral', status: 'Ingen refusjon' },
    { utfall: undefined, beløp: 0, kilde: 'INNTEKTSMELDING', farge: 'neutral', status: 'Ingen refusjon' },
    { utfall: undefined, beløp: 42000, kilde: 'INNTEKTSMELDING', farge: 'neutral', status: 'Refusjon' },
    { utfall: 'INNVILGET', beløp: 42000, kilde: 'INNTEKTSMELDING', farge: 'success', status: 'Refusjon' },
    { utfall: 'REDUSERT', beløp: 42000, kilde: 'INNTEKTSMELDING', farge: 'info', status: 'Refusjon' },
    { utfall: 'INNVILGET', beløp: 42000, kilde: 'SAKSBEHANDLER', farge: 'warning', status: 'Overstyrt' },
    { utfall: 'INNVILGET', beløp: 0, kilde: 'SAKSBEHANDLER', farge: 'warning', status: 'Overstyrt' },
    { utfall: 'AVSLÅTT', beløp: 0, kilde: 'SAKSBEHANDLER', farge: 'danger', status: 'Avslått periode' },
    { utfall: 'AVSLÅTT', beløp: 42000, kilde: 'INNTEKTSMELDING', farge: 'danger', status: 'Avslått periode' },
  ] satisfies {
    utfall: RefusjonsandelDto['refusjonsperioder'][number]['utfall'];
    beløp: number;
    kilde: RefusjonsandelDto['kilde'];
    farge: string;
    status: string;
  }[])('viser $status med $farge for $kilde / $utfall / $beløp', ({ utfall, beløp, kilde, farge, status }) => {
    const original = refusjonsandelerForTreArbeidsgivere[0];
    renderForm({
      refusjonsandeler: [
        {
          ...original,
          kilde,
          refusjonsperioder: [{ ...original.refusjonsperioder[0], utfall, refusjonPrMnd: beløp }],
        },
      ],
    });
    const periode = getTidslinjePerioder()[0];
    expect(periode).toHaveAttribute('data-color', farge);
    expect(periode).toHaveAccessibleName(new RegExp(status));
    expect(!!within(periode).queryByTitle('Avslått periode')).toBe(utfall === 'AVSLÅTT');
    expect(!!within(periode).queryByTitle('Endret av saksbehandler')).toBe(
      kilde === 'SAKSBEHANDLER' && utfall !== 'AVSLÅTT',
    );
  });

  it('beholder bekreftet tidslinje og kladd når innsendingen feiler', async () => {
    const original = refusjonsandelerForTreArbeidsgivere[0];
    const submitCallback = vi.fn().mockRejectedValue(new Error('Lagring feilet'));
    const formData: OverstyrRefusjonFormValues = {
      erOverstyring: true,
      begrunnelse: 'Endret refusjon',
      refusjonsandeler: [
        {
          ...original,
          arbeidsgiverTittel: 'Brunostfabrikken AS (999999999)',
          refusjonsperioder: [{ ...original.refusjonsperioder[0], refusjonPrMnd: 50000, overstyringsÅrsak: 'UTMELDT' }],
        },
      ],
    };
    const formSpy = vi.mocked(RhfForm);
    formSpy.mockClear();
    renderOverstyring({ formData, submitCallback });
    const onSubmit = formSpy.mock.lastCall?.[0].onSubmit;
    if (!onSubmit) {
      throw new Error('Fant ikke innsending av skjemaet');
    }

    await act(async () => {
      await expect(onSubmit(formData)).rejects.toThrow('Lagring feilet');
    });
    expect(submitCallback).toHaveBeenCalledTimes(1);
    await userEvent.hover(getTidslinjePerioder()[0]);
    expect(within(await screen.findByRole('dialog', {}, { timeout: 2000 })).getByText(/42\s000/)).toHaveTextContent(
      'kr',
    );
    await userEvent.click(screen.getByRole('button', { name: 'Vis mer' }));
    expect(screen.getByRole('textbox', { name: 'Refusjonsbeløp per måned' })).toHaveValue('50000');
    expect(screen.getByRole('textbox', { name: 'Begrunnelse' })).toHaveValue('Endret refusjon');
  });

  it('beholder DTO-strukturen i skjemadata og sorterer periodene innenfor hver andel', () => {
    const setFormData = vi.fn();
    const andel = refusjonsandelerForTreArbeidsgivere[0];
    const refusjonsandeler = [
      {
        ...andel,
        refusjonsperioder: [
          { ...andel.refusjonsperioder[1], utfallBegrunnelse: 'Tidligere vurdert' },
          andel.refusjonsperioder[0],
        ],
      },
    ];
    const { unmount } = renderForm({ refusjonsandeler, setFormData });

    unmount();

    expect(setFormData).toHaveBeenCalledWith({
      erOverstyring: false,
      begrunnelse: '',
      refusjonsandeler: [
        {
          ...andel,
          arbeidsgiverTittel: 'Brunostfabrikken AS (999999999)',
          refusjonsperioder: [
            { ...andel.refusjonsperioder[0], opprinneligFom: andel.refusjonsperioder[0].fom },
            {
              ...andel.refusjonsperioder[1],
              opprinneligFom: andel.refusjonsperioder[1].fom,
              utfallBegrunnelse: 'Tidligere vurdert',
            },
          ],
        },
      ],
    });
    expect(refusjonsandeler[0].refusjonsperioder[0].fom).toBe('2025-04-01');
  });

  it('samler periodene i én rad per andel uten å åpne aksjonspunktvurderinger', () => {
    renderForm();

    const tabell = within(screen.getByRole('table'));
    const brunostRad = tabell.getByRole('row', { name: /Brunostfabrikken AS/ });
    expect(tabell.getAllByRole('row', { name: /Brunostfabrikken AS/ })).toHaveLength(1);
    expect(tabell.getAllByRole('row', { name: /Ostehøvel Outlet AS/ })).toHaveLength(1);
    expect(tabell.getAllByRole('row', { name: /Nordlys Teknologi AS/ })).toHaveLength(1);

    const celler = within(brunostRad).getAllByRole('cell');
    expect(celler).toHaveLength(7);
    expect(celler[0].textContent).toBe('Brunostfabrikken AS (999999999)');
    expect(screen.getAllByText('Brunostfabrikken AS (999999999)')).toHaveLength(2);
    expect(celler[1]).toHaveTextContent('01.01.2025 - 31.03.2025');
    expect(celler[1]).toHaveTextContent('01.04.2025 - 30.06.2025');
    expect(celler[2].textContent).toMatch(/42\s000.*37\s500/);
    expect(celler[3].textContent).toBe('20.12.2024');
    expect(tabell.getByRole('columnheader', { name: 'Sendt inn' })).toBeInTheDocument();
    expect(tabell.queryByRole('columnheader', { name: 'Utfall' })).not.toBeInTheDocument();
    expect(tabell.queryByText('Overstyrt')).not.toBeInTheDocument();
    expect(within(celler[5]).getByRole('button', { name: 'Åpne PDF' })).toBeInTheDocument();
    expect(screen.queryByRole('radio')).not.toBeInTheDocument();
    expect(screen.queryByTitle('Utfall mangler')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Vis mindre' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Bekreft og fortsett' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Overstyr' })).toBeEnabled();
  });

  it.each([false, true])('viser merknadskolonnen og markerer overstyrte rader: %s', erOverstyrt => {
    renderForm({
      refusjonsandeler: [
        {
          ...refusjonsandelerForTreArbeidsgivere[0],
          ...(erOverstyrt ? { kilde: 'SAKSBEHANDLER' as const } : {}),
        },
        ...refusjonsandelerForTreArbeidsgivere.slice(1),
      ],
    });
    const tabell = within(screen.getByRole('table'));
    const antallKolonner = 7;

    expect(tabell.getAllByRole('columnheader')).toHaveLength(antallKolonner);
    for (const rad of tabell.getAllByRole('row').slice(1)) {
      expect(within(rad).getAllByRole('cell')).toHaveLength(antallKolonner);
    }
    expect(tabell.queryAllByText('Overstyrt')).toHaveLength(erOverstyrt ? 1 : 0);
    const merknad = within(tabell.getAllByRole('row')[1]).getAllByRole('cell')[4];
    expect(merknad.textContent).toBe(erOverstyrt ? 'Overstyrt' : '');
  });

  it.each([
    { readOnly: false, erOverstyrer: true },
    { readOnly: false, erOverstyrer: false },
    { readOnly: true, erOverstyrer: true },
  ])('viser fristavslag og låste detaljer før overstyring: $readOnly / $erOverstyrer', async props => {
    renderForm({ ...props, refusjonsandeler: [refusjonsandelMedFristAvslag] });

    const rad = within(screen.getByRole('row', { name: /Brunostfabrikken AS/ }));
    expect(rad.getByText('Etter frist')).toBeVisible();
    await userEvent.click(rad.getByRole('button', { name: 'Vis mer' }));
    const periode = within(
      within(getÅpentAndelInnhold('Brunostfabrikken AS')).getByRole('region', { name: 'Periode 1' }),
    );
    expect(periode.getByText('Avslått periode')).toBeVisible();
    expect(periode.getByText('01.01.2025')).toBeVisible();
    expect(periode.getByText('31.03.2025')).toBeVisible();
    expect(
      periode.getByText('Perioden kan ikke overstyres fordi refusjonskravet ble sendt inn etter fristen.'),
    ).toBeVisible();
    expect(periode.queryByRole('textbox')).not.toBeInTheDocument();
    expect(periode.queryByRole('combobox')).not.toBeInTheDocument();

    await userEvent.hover(getTidslinjePerioder()[0]);
    expect(
      within(await screen.findByRole('dialog', {}, { timeout: 2000 })).getByText(
        'Refusjonskravet er avslått fordi det ble sendt inn etter fristen. Pengene utbetales direkte til bruker.',
      ),
    ).toBeVisible();
  });

  it('låser fristavslag og første innvilgede startdato, men lar innvilgede perioder endres og deles', async () => {
    const submitCallback = vi.fn().mockResolvedValue(undefined);
    renderForm({ refusjonsandeler: [refusjonsandelMedFristAvslag], submitCallback });
    await userEvent.click(screen.getByRole('button', { name: 'Overstyr' }));

    const innhold = within(getÅpentAndelInnhold('Brunostfabrikken AS'));
    expect(within(innhold.getByRole('region', { name: 'Periode 1' })).queryByRole('textbox')).not.toBeInTheDocument();
    const innvilget = within(innhold.getByRole('region', { name: 'Periode 2' }));
    expect(innvilget.getByText('01.04.2025')).toBeVisible();
    expect(innvilget.queryByRole('textbox', { name: 'Periode fra og med' })).not.toBeInTheDocument();
    expect(innhold.queryByRole('button', { name: /Fjern periode/ })).not.toBeInTheDocument();
    const beløp = innvilget.getByRole('textbox', { name: 'Refusjonsbeløp per måned' });
    await userEvent.clear(beløp);
    await userEvent.type(beløp, '35000');

    await userEvent.click(innhold.getByRole('button', { name: 'Legg til periode' }));
    const nyPeriode = within(innhold.getByRole('region', { name: 'Periode 3' }));
    await userEvent.type(nyPeriode.getByRole('textbox', { name: 'Periode fra og med' }), '01.05.2025');
    await userEvent.type(nyPeriode.getByRole('textbox', { name: 'Refusjonsbeløp per måned' }), '10000');
    expect(nyPeriode.getByRole('button', { name: 'Fjern periode 3' })).toBeEnabled();
    await velgÅrsaker();
    await userEvent.type(screen.getByRole('textbox', { name: 'Begrunnelse' }), 'Endret innvilget refusjon');
    await userEvent.click(screen.getByRole('button', { name: 'Bekreft og fortsett' }));

    await waitFor(() => expect(submitCallback).toHaveBeenCalledTimes(1));
    expect(submitCallback.mock.calls[0][0].overstyrteAndeler[0].refusjonsperioder).toEqual([
      { fom: '2025-01-01', tom: '2025-03-31', refusjonPrMnd: 0, utfallÅrsak: undefined },
      { fom: '2025-04-01', tom: '2025-04-30', refusjonPrMnd: 35000, utfallÅrsak: 'UTMELDT' },
      { fom: '2025-05-01', tom: '2025-06-30', refusjonPrMnd: 10000, utfallÅrsak: 'UTMELDT' },
    ]);
  });

  it('lar ikke flere fristavslåtte perioder slettes eller nye perioder legges til når hele kravet er avslått', async () => {
    renderForm({
      refusjonsandeler: [
        {
          ...refusjonsandelMedFristAvslag,
          refusjonsperioder: refusjonsandelMedFristAvslag.refusjonsperioder.map(periode => ({
            ...periode,
            utfall: 'AVSLÅTT',
            utfallÅrsak: 'IKKE_INNENFOR_FRIST',
          })),
        },
      ],
    });
    await userEvent.click(screen.getByRole('button', { name: 'Overstyr' }));

    const innhold = within(getÅpentAndelInnhold('Brunostfabrikken AS'));
    expect(innhold.getAllByText('Avslått periode')).toHaveLength(2);
    expect(innhold.queryByRole('textbox')).not.toBeInTheDocument();
    expect(innhold.queryByRole('combobox')).not.toBeInTheDocument();
    expect(innhold.queryByRole('button', { name: /Fjern periode|Legg til periode/ })).not.toBeInTheDocument();
  });

  it.each([
    { refusjonsandel: refusjonsandelMedFristAvslag, dato: '01.01.2025' },
    { refusjonsandel: refusjonsandelMedFristAvslag, dato: '01.04.2025' },
    { refusjonsandel: refusjonsandelerForTreArbeidsgivere[0], dato: '01.01.2025' },
  ])(
    'lar nye perioder med beskyttet dato $dato rettes og slettes etter gjenåpning',
    async ({ refusjonsandel, dato }) => {
      renderForm({ refusjonsandeler: [refusjonsandel] });
      await userEvent.click(screen.getByRole('button', { name: 'Overstyr' }));
      await userEvent.click(screen.getByRole('button', { name: 'Legg til periode' }));

      const nyPeriode = () =>
        within(within(getÅpentAndelInnhold('Brunostfabrikken AS')).getByRole('region', { name: 'Periode 3' }));
      await userEvent.type(nyPeriode().getByRole('textbox', { name: 'Periode fra og med' }), dato);
      await userEvent.type(nyPeriode().getByRole('textbox', { name: 'Refusjonsbeløp per måned' }), '10000');
      expect(nyPeriode().getByRole('button', { name: 'Fjern periode 3' })).toBeEnabled();

      const rad = within(screen.getByRole('row', { name: /Brunostfabrikken AS/ }));
      await userEvent.click(rad.getByRole('button', { name: 'Vis mindre' }));
      await userEvent.click(rad.getByRole('button', { name: 'Vis mer' }));
      expect(nyPeriode().queryByText('Avslått periode')).not.toBeInTheDocument();
      const startdato = nyPeriode().getByRole('textbox', { name: 'Periode fra og med' });
      await userEvent.clear(startdato);
      await userEvent.type(startdato, '01.05.2025');
      expect(startdato).toHaveValue('01.05.2025');
      await userEvent.click(nyPeriode().getByRole('button', { name: 'Fjern periode 3' }));
      expect(screen.queryByRole('region', { name: 'Periode 3' })).not.toBeInTheDocument();
    },
  );

  it('lar en eksisterende redigerbar periode rettes når datoen flyttes til en beskyttet dato', async () => {
    renderForm({ refusjonsandeler: [refusjonsandelerForTreArbeidsgivere[0]] });
    await userEvent.click(screen.getByRole('button', { name: 'Overstyr' }));
    const periode = () =>
      within(within(getÅpentAndelInnhold('Brunostfabrikken AS')).getByRole('region', { name: 'Periode 2' }));
    const startdato = periode().getByRole('textbox', { name: 'Periode fra og med' });
    await userEvent.clear(startdato);
    await userEvent.type(startdato, '01.01.2025');

    const rad = within(screen.getByRole('row', { name: /Brunostfabrikken AS/ }));
    await userEvent.click(rad.getByRole('button', { name: 'Vis mindre' }));
    await userEvent.click(rad.getByRole('button', { name: 'Vis mer' }));
    const gjenåpnetStartdato = periode().getByRole('textbox', { name: 'Periode fra og med' });
    await userEvent.clear(gjenåpnetStartdato);
    await userEvent.type(gjenåpnetStartdato, '01.04.2025');
    expect(gjenåpnetStartdato).toHaveValue('01.04.2025');
    expect(periode().getByRole('button', { name: 'Fjern periode 2' })).toBeEnabled();
  });

  it.each([
    {
      endring: 'endret beløp',
      endre: perioder => [{ ...perioder[0], refusjonPrMnd: 1000 }, perioder[1]],
    },
    {
      endring: 'flyttet avslått startdato',
      endre: perioder => [{ ...perioder[0], fom: '2025-02-01' }, perioder[1]],
    },
    {
      endring: 'flyttet første innvilgede startdato bakover',
      endre: perioder => [perioder[0], { ...perioder[1], fom: '2025-03-01' }],
    },
    {
      endring: 'flyttet første innvilgede startdato fremover',
      endre: perioder => [perioder[0], { ...perioder[1], fom: '2025-05-01' }],
    },
    { endring: 'slettet avslått periode', endre: perioder => [perioder[1]] },
    { endring: 'slettet første innvilgede periode', endre: perioder => [perioder[0]] },
    {
      endring: 'delt avslått periode',
      endre: perioder => [perioder[0], { ...perioder[0], fom: '2025-02-01' }, perioder[1]],
    },
    {
      endring: 'lagt til årsak på avslått periode',
      endre: perioder => [{ ...perioder[0], overstyringsÅrsak: 'UTMELDT' }, perioder[1]],
    },
  ] satisfies {
    endring: string;
    endre: (perioder: RefusjonsAndelFormValues['refusjonsperioder']) => RefusjonsAndelFormValues['refusjonsperioder'];
  }[])('stopper $endring fra mellomlagrede skjemadata, også ved direkte innsending', async ({ endre }) => {
    const submitCallback = vi.fn().mockResolvedValue(undefined);
    renderForm({
      refusjonsandeler: [refusjonsandelMedFristAvslag],
      submitCallback,
      formData: {
        erOverstyring: true,
        begrunnelse: 'Endret refusjon',
        refusjonsandeler: [
          {
            ...refusjonsandelMedFristAvslag,
            arbeidsgiverTittel: 'Brunostfabrikken AS',
            refusjonsperioder: endre(refusjonsandelMedFristAvslag.refusjonsperioder),
          },
        ],
      },
    });
    await userEvent.click(screen.getByRole('button', { name: 'Vis mer' }));
    expect(within(getÅpentAndelInnhold('Brunostfabrikken AS')).getByRole('alert')).toHaveTextContent(
      'Perioder som er avslått fordi refusjonskravet ble sendt inn etter fristen, kan ikke endres, deles opp eller slettes.',
    );
    expect(screen.getByRole('button', { name: 'Bekreft og fortsett' })).toBeDisabled();
    await submitForm();
    expect(submitCallback).not.toHaveBeenCalled();
  });

  it.each([
    { aksjonspunkt: [], harVærtOverstyrt: false },
    {
      aksjonspunkt: [{ kode: 'OVERSTYR_REFUSJONSKRAV', status: 'UTFO', begrunnelse: 'Tidligere overstyrt' }],
      harVærtOverstyrt: true,
    },
  ] satisfies { aksjonspunkt: AksjonspunktRefusjon[]; harVærtOverstyrt: boolean }[])(
    'sender overstyring med og uten tidligere aksjonspunkt: $aksjonspunkt',
    async ({ aksjonspunkt, harVærtOverstyrt }) => {
      const submitCallback = vi.fn().mockResolvedValue(undefined);
      renderForm({ aksjonspunkt, submitCallback });
      if (!harVærtOverstyrt) {
        await userEvent.click(screen.getByRole('button', { name: 'Overstyr' }));
      }
      const rad = within(screen.getByRole('row', { name: /Brunostfabrikken AS/ }));
      expect(screen.queryByRole('button', { name: 'Overstyr' })).not.toBeInTheDocument();
      expect(screen.queryAllByRole('button', { name: 'Avbryt overstyring' })).toHaveLength(harVærtOverstyrt ? 0 : 1);
      if (harVærtOverstyrt) {
        await userEvent.click(rad.getByRole('button', { name: 'Vis mer' }));
      }
      const begrunnelse = screen.getByRole('textbox', { name: 'Begrunnelse' });
      await userEvent.clear(begrunnelse);
      await userEvent.type(begrunnelse, 'Overstyrt');
      expect(
        within(getÅpentAndelInnhold('Brunostfabrikken AS')).getAllByRole('textbox', { name: 'Periode fra og med' }),
      ).toHaveLength(1);
      await userEvent.click(screen.getByRole('button', { name: 'Bekreft og fortsett' }));

      await waitFor(() =>
        expect(submitCallback).toHaveBeenCalledWith(
          expect.objectContaining({
            '@type': 'OVERSTYR_REFUSJONSKRAV',
            kode: 'OVERSTYR_REFUSJONSKRAV',
            begrunnelse: 'Overstyrt',
            overstyrteAndeler: expect.arrayContaining([
              expect.objectContaining({
                arbeidsgiverIdent: '999999999',
                refusjonsperioder: expect.arrayContaining([
                  expect.objectContaining({ fom: '2025-01-01', refusjonPrMnd: 42000 }),
                ]),
              }),
            ]),
          }),
        ),
      );
    },
  );

  it.each([
    { arbeidsforholdId: undefined, forventetTittel: '1234567890123' },
    { arbeidsforholdId: 'arbeidsgiver-1', forventetTittel: '1234567890123...er-1' },
  ])(
    'bruker aktør-id som arbeidsgiverident med tittelen "$forventetTittel"',
    async ({ arbeidsforholdId, forventetTittel }) => {
      const submitCallback = vi.fn().mockResolvedValue(undefined);
      renderOverstyring({
        submitCallback,
        refusjonsandeler: [
          {
            ...refusjonsandelerForTreArbeidsgivere[0],
            arbeidsgiverIdent: '1234567890123',
            arbeidsforholdId,
          },
        ],
      });

      const aktørRad = screen.getByRole('row', { name: /1234567890123/ });
      expect(within(aktørRad).getAllByRole('cell')[0].textContent).toBe(forventetTittel);
      await userEvent.type(screen.getByRole('textbox', { name: 'Begrunnelse' }), 'Overstyrt');
      await userEvent.click(screen.getByRole('button', { name: 'Bekreft og fortsett' }));

      await waitFor(() => expect(submitCallback).toHaveBeenCalledTimes(1));
      expect(submitCallback.mock.calls[0][0].overstyrteAndeler[0].arbeidsgiverIdent).toBe('1234567890123');
    },
  );

  it('beholder arbeidsgiverIdent til visning og sender mottatt arbeidsforholdId', async () => {
    const submitCallback = vi.fn().mockResolvedValue(undefined);
    const andel = {
      ...refusjonsandelerForTreArbeidsgivere[0],
      arbeidsforholdId: 'arbeidsgiver-1',
      refusjonsperioder: [refusjonsandelerForTreArbeidsgivere[0].refusjonsperioder[0]],
    };
    renderOverstyring({ submitCallback, refusjonsandeler: [andel] });

    const rad = screen.getByRole('row', { name: /Brunostfabrikken AS/ });
    const arbeidsgiverTittel = 'Brunostfabrikken AS (999999999)...er-1';
    expect(within(rad).getAllByRole('cell')[0].textContent).toBe(arbeidsgiverTittel);
    expect(screen.getAllByText(arbeidsgiverTittel)).toHaveLength(2);
    await userEvent.type(screen.getByRole('textbox', { name: 'Begrunnelse' }), 'Overstyrt');
    await submitForm();

    expect(submitCallback).toHaveBeenCalledTimes(1);
    expect(submitCallback.mock.calls[0][0].overstyrteAndeler[0]).toEqual(
      expect.objectContaining({
        arbeidsgiverIdent: andel.arbeidsgiverIdent,
        arbeidsforholdId: andel.arbeidsforholdId,
      }),
    );
  });

  it('skiller krav med samme arbeidsgiverIdent og kilde, men ulike arbeidsforholdId', async () => {
    const submitCallback = vi.fn().mockResolvedValue(undefined);
    const andel = refusjonsandelerForTreArbeidsgivere[0];
    const refusjonsandeler = ['arbeidsgiver-1', 'arbeidsgiver-2'].map(arbeidsforholdId => ({
      ...andel,
      arbeidsforholdId,
      refusjonsperioder: [andel.refusjonsperioder[0]],
    }));
    renderOverstyring({ submitCallback, refusjonsandeler });

    expect(screen.getAllByRole('row', { name: /Brunostfabrikken AS/ })).toHaveLength(2);
    await userEvent.type(screen.getByRole('textbox', { name: 'Begrunnelse' }), 'Overstyrt');
    await submitForm();

    expect(submitCallback).toHaveBeenCalledTimes(1);
    expect(submitCallback.mock.calls[0][0].overstyrteAndeler).toEqual([
      expect.objectContaining({ arbeidsforholdId: 'arbeidsgiver-1' }),
      expect.objectContaining({ arbeidsforholdId: 'arbeidsgiver-2' }),
    ]);
  });

  it.each([
    { arbeidsgiverIdent: '999999999', arbeidsforholdId: 'arbeidsgiver-2' },
    { arbeidsgiverIdent: '888888888', arbeidsforholdId: 'arbeidsgiver-1' },
  ])(
    'gjenbruker mellomlagrede beløp for riktig ident og ID: $arbeidsgiverIdent / $arbeidsforholdId',
    async andreArbeidsgiver => {
      const andel = refusjonsandelerForTreArbeidsgivere[0];
      const refusjonsandeler = [
        { ...andel, arbeidsforholdId: 'arbeidsgiver-1', refusjonsperioder: [andel.refusjonsperioder[0]] },
        { ...andel, ...andreArbeidsgiver, refusjonsperioder: [andel.refusjonsperioder[0]] },
      ];
      renderOverstyring({
        refusjonsandeler,
        formData: {
          erOverstyring: true,
          begrunnelse: 'Mellomlagret overstyring',
          refusjonsandeler: refusjonsandeler.map((original, index) => ({
            ...original,
            arbeidsgiverTittel: formaterArbeidsgiver(
              arbeidsgiverOpplysningerPerId[original.arbeidsgiverIdent],
              original.arbeidsforholdId,
            ),
            refusjonsperioder: [{ ...original.refusjonsperioder[0], refusjonPrMnd: index === 0 ? 45000 : 46000 }],
          })),
        },
      });

      await userEvent.click(
        within(
          screen.getByRole('row', {
            name: new RegExp(`${andreArbeidsgiver.arbeidsgiverIdent}.*${andreArbeidsgiver.arbeidsforholdId.slice(-4)}`),
          }),
        ).getByRole('button', { name: 'Vis mer' }),
      );
      const innhold = within(screen.getByRole('region', { name: 'Periode 1' }));
      expect(innhold.getByRole('textbox', { name: 'Refusjonsbeløp per måned' })).toHaveValue('46000');
    },
  );

  it('skiller andeler for samme arbeidsgiver med ulik kilde', async () => {
    const andel = refusjonsandelerForTreArbeidsgivere[0];
    renderOverstyring({
      refusjonsandeler: [
        {
          ...andel,
          refusjonsperioder: [{ ...andel.refusjonsperioder[0], tom: '2025-01-31' }],
        },
        {
          ...andel,
          kilde: 'SAKSBEHANDLER',
          refusjonsperioder: [{ ...andel.refusjonsperioder[0], fom: '2025-02-01', tom: '2025-02-28' }],
        },
      ],
    });
    await userEvent.type(screen.getByRole('textbox', { name: 'Begrunnelse' }), 'Overstyrt');
    const andreRad = screen.getAllByRole('row', { name: /Brunostfabrikken AS/ })[1];
    const åpneKnapp = within(andreRad).getByRole('button', { name: 'Vis mer' });
    await userEvent.click(åpneKnapp);
    const innhold = within(getÅpentAndelInnhold('Brunostfabrikken AS', 1));
    await userEvent.click(innhold.getByRole('button', { name: 'Legg til periode' }));
    const dato = innhold.getByRole('textbox', { name: 'Periode fra og med' });
    await userEvent.type(dato, '15.01.2025');
    await userEvent.type(innhold.getAllByRole('textbox', { name: 'Refusjonsbeløp per måned' })[1], '0');
    expect(screen.getByRole('button', { name: 'Bekreft og fortsett' })).toBeDisabled();
    expect(innhold.getByRole('alert')).toHaveTextContent('01.02.2025 - 28.02.2025');

    await userEvent.clear(dato);
    await userEvent.type(dato, '15.02.2025');

    await velgÅrsaker();
    expect(screen.getByRole('button', { name: 'Bekreft og fortsett' })).toBeEnabled();
    await expectTidslinjePeriode(0, '01.01.2025 - 31.01.2025');
    await expectTidslinjePeriode(1, '01.02.2025 - 28.02.2025');
    expect(getTidslinjePerioder()).toHaveLength(2);
  });

  it.each([undefined, 'arbeidsgiver-1'])(
    'bevarer kilde i separate krav for samme arbeidsgiver med arbeidsforholdId %s',
    async arbeidsforholdId => {
      const submitCallback = vi.fn().mockResolvedValue(undefined);
      const andel = { ...refusjonsandelerForTreArbeidsgivere[0], arbeidsforholdId };
      renderOverstyring({
        submitCallback,
        refusjonsandeler: [
          {
            ...andel,
            kilde: 'SAKSBEHANDLER',
            refusjonsperioder: [
              { ...andel.refusjonsperioder[0], fom: '2025-02-01', tom: '2025-02-28', refusjonPrMnd: 10000 },
            ],
          },
          { ...andel, refusjonsperioder: [{ ...andel.refusjonsperioder[0], tom: '2025-01-31' }] },
        ],
      });
      await userEvent.type(screen.getByRole('textbox', { name: 'Begrunnelse' }), 'Overstyrt');
      await userEvent.click(screen.getByRole('button', { name: 'Bekreft og fortsett' }));

      await waitFor(() => expect(submitCallback).toHaveBeenCalledTimes(1));
      expect(submitCallback.mock.calls[0][0].overstyrteAndeler).toEqual([
        {
          arbeidsgiverIdent: andel.arbeidsgiverIdent,
          ...(arbeidsforholdId ? { arbeidsforholdId } : {}),
          kilde: 'SAKSBEHANDLER',
          refusjonsperioder: [expect.objectContaining({ fom: '2025-02-01', tom: '2025-02-28', refusjonPrMnd: 10000 })],
        },
        {
          arbeidsgiverIdent: andel.arbeidsgiverIdent,
          ...(arbeidsforholdId ? { arbeidsforholdId } : {}),
          kilde: 'INNTEKTSMELDING',
          refusjonsperioder: [expect.objectContaining({ fom: '2025-01-01', tom: '2025-01-31', refusjonPrMnd: 42000 })],
        },
      ]);
    },
  );

  it.each([
    { fom: '2025-02-01', tom: '2025-02-28' },
    { fom: '2025-03-31', tom: '2025-03-31' },
  ])('stopper overlappende krav fra ulike kilder, også ved direkte innsending: $fom', async periode => {
    const submitCallback = vi.fn().mockResolvedValue(undefined);
    const andel = refusjonsandelerForTreArbeidsgivere[0];
    renderOverstyring({
      submitCallback,
      refusjonsandeler: [
        { ...andel, refusjonsperioder: [andel.refusjonsperioder[0]] },
        {
          ...andel,
          kilde: 'SAKSBEHANDLER',
          refusjonsperioder: [{ ...andel.refusjonsperioder[0], ...periode, refusjonPrMnd: 10000 }],
        },
      ],
    });
    await userEvent.type(screen.getByRole('textbox', { name: 'Begrunnelse' }), 'Overstyrt');

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Refusjonskrav fra ulike kilder overlapper for samme arbeidsgiver.',
    );
    expect(screen.getByRole('button', { name: 'Bekreft og fortsett' })).toBeDisabled();
    await submitForm();
    expect(submitCallback).not.toHaveBeenCalled();
  });

  it.each([
    { navn: 'beløp', endring: { refusjonPrMnd: 50000 }, forventetKilde: 'SAKSBEHANDLER' },
    { navn: 'startdato', endring: { fom: '2025-01-02' }, forventetKilde: 'SAKSBEHANDLER' },
    { navn: 'sluttdato', endring: { tom: '2025-02-28' }, forventetKilde: 'SAKSBEHANDLER' },
    { navn: 'årsak', endring: { overstyringsÅrsak: 'UTMELDT' }, forventetKilde: 'SAKSBEHANDLER' },
    { navn: 'uendret beløp som tekst', endring: { refusjonPrMnd: '42000' }, forventetKilde: 'INNTEKTSMELDING' },
  ] satisfies {
    navn: string;
    endring: Partial<RefusjonsAndelFormValues['refusjonsperioder'][number]>;
    forventetKilde: string;
  }[])(
    'utleder kilde ved $navn og beholder original kilde på uendrede andeler',
    async ({ endring, forventetKilde }) => {
      const submitCallback = vi.fn().mockResolvedValue(undefined);
      const refusjonsandeler = [
        {
          ...refusjonsandelerForTreArbeidsgivere[0],
          refusjonsperioder: [refusjonsandelerForTreArbeidsgivere[0].refusjonsperioder[0]],
        },
        refusjonsandelerForTreArbeidsgivere[1],
        { ...refusjonsandelerForTreArbeidsgivere[2], kilde: 'SAKSBEHANDLER' as const },
      ];
      renderOverstyring({
        submitCallback,
        refusjonsandeler,
        formData: {
          erOverstyring: true,
          begrunnelse: 'Overstyrt',
          refusjonsandeler: refusjonsandeler.map((andel, index) => ({
            ...andel,
            arbeidsgiverTittel: formaterArbeidsgiver(arbeidsgiverOpplysningerPerId[andel.arbeidsgiverIdent]),
            refusjonsperioder: andel.refusjonsperioder.map(periode => ({
              ...periode,
              ...(index === 0 ? endring : {}),
            })),
          })),
        },
      });

      await userEvent.click(screen.getAllByRole('button', { name: 'Vis mer' })[0]);
      await velgÅrsaker();
      await submitForm();

      expect(submitCallback).toHaveBeenCalledTimes(1);
      expect(submitCallback.mock.calls[0][0].overstyrteAndeler.map(({ kilde }: { kilde: string }) => kilde)).toEqual([
        forventetKilde,
        'INNTEKTSMELDING',
        'SAKSBEHANDLER',
      ]);
      expect(refusjonsandeler[0].kilde).toBe('INNTEKTSMELDING');
    },
  );

  it('sender saksbehandler som kilde når en periode fjernes uten å endre de gjenværende periodene', async () => {
    const submitCallback = vi.fn().mockResolvedValue(undefined);
    const andel = refusjonsandelerForTreArbeidsgivere[0];
    renderOverstyring({
      submitCallback,
      refusjonsandeler: [andel],
      formData: {
        erOverstyring: true,
        begrunnelse: 'Siste periode er fjernet',
        refusjonsandeler: [
          {
            ...andel,
            arbeidsgiverTittel: 'Brunostfabrikken AS',
            refusjonsperioder: [andel.refusjonsperioder[0]],
          },
        ],
      },
    });

    await submitForm();

    expect(submitCallback).toHaveBeenCalledTimes(1);
    expect(submitCallback.mock.calls[0][0].overstyrteAndeler[0]).toEqual(
      expect.objectContaining({
        kilde: 'SAKSBEHANDLER',
        refusjonsperioder: [expect.objectContaining({ fom: '2025-01-01', tom: '2025-03-31', refusjonPrMnd: 42000 })],
      }),
    );
  });

  it.each(['IKKE_INNENFOR_FRIST', 'UTMELDT', 'ALLEREDE_DIREKTE_UTBETALT'] as const)(
    'bevarer mottatt utfallsårsak %s uten å sende den som en manuell overstyringsårsak',
    async utfallÅrsak => {
      const submitCallback = vi.fn().mockResolvedValue(undefined);
      const setFormData = vi.fn();
      const andel = refusjonsandelerForTreArbeidsgivere[0];
      const { unmount } = renderOverstyring({
        submitCallback,
        setFormData,
        refusjonsandeler: [{ ...andel, refusjonsperioder: [{ ...andel.refusjonsperioder[0], utfallÅrsak }] }],
      });
      await userEvent.click(screen.getByRole('button', { name: 'Vis mer' }));
      const innhold = within(getÅpentAndelInnhold('Brunostfabrikken AS'));
      const beløp = innhold.getByRole('textbox', { name: 'Refusjonsbeløp per måned' });
      await userEvent.clear(beløp);
      await userEvent.type(beløp, '50000');
      expect(innhold.getByRole('combobox', { name: 'Årsak til overstyring' })).toHaveValue('');
      await userEvent.type(screen.getByRole('textbox', { name: 'Begrunnelse' }), 'Overstyrt');
      expect(screen.getByRole('button', { name: 'Bekreft og fortsett' })).toBeDisabled();
      await submitForm();
      expect(submitCallback).not.toHaveBeenCalled();
      await userEvent.selectOptions(innhold.getByRole('combobox', { name: 'Årsak til overstyring' }), 'UTMELDT');
      await userEvent.click(screen.getByRole('button', { name: 'Bekreft og fortsett' }));

      await waitFor(() => expect(submitCallback).toHaveBeenCalledTimes(1));
      expect(submitCallback.mock.calls[0][0].overstyrteAndeler[0].refusjonsperioder[0].utfallÅrsak).toBe('UTMELDT');
      unmount();
      expect(setFormData.mock.calls[0][0].refusjonsandeler[0].refusjonsperioder[0].utfallÅrsak).toBe(utfallÅrsak);
    },
  );

  it.each([
    { readOnly: true, erOverstyrer: true },
    { readOnly: false, erOverstyrer: false },
    { readOnly: true, erOverstyrer: false },
  ])('hindrer redigering og innsending uten tilgang: $readOnly / $erOverstyrer', async props => {
    const submitCallback = vi.fn().mockResolvedValue(undefined);
    const andel = refusjonsandelerForTreArbeidsgivere[0];
    renderOverstyring({
      ...props,
      submitCallback,
      aksjonspunkt: [{ kode: 'OVERSTYR_REFUSJONSKRAV', status: 'UTFO', begrunnelse: 'Tidligere overstyrt refusjon' }],
      refusjonsandeler: [
        {
          ...andel,
          refusjonsperioder: [{ ...andel.refusjonsperioder[0], utfall: 'AVSLÅTT', utfallÅrsak: 'IKKE_INNENFOR_FRIST' }],
        },
      ],
    });
    await userEvent.click(screen.getByRole('button', { name: 'Vis mer' }));
    const innhold = getÅpentAndelInnhold('Brunostfabrikken AS');

    expect(screen.queryByRole('button', { name: /Overstyr|Har overstyrt/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Bekreft og fortsett' })).not.toBeInTheDocument();
    expect(within(innhold).queryByRole('textbox')).not.toBeInTheDocument();
    expect(within(innhold).queryByRole('button', { name: 'Legg til periode' })).not.toBeInTheDocument();
    expect(within(innhold).queryByRole('button', { name: 'Lagre' })).not.toBeInTheDocument();
    expect(within(innhold).getByText('01.01.2025')).toBeInTheDocument();
    expect(within(innhold).getByText('42000')).toBeInTheDocument();
    expect(screen.getByText('Tidligere overstyrt refusjon')).toBeInTheDocument();
    expect(within(innhold).queryByText('Årsak til overstyring')).not.toBeInTheDocument();
    expect(within(innhold).queryByText('Ikke innenfor fristen')).not.toBeInTheDocument();
    expect(within(innhold).queryByRole('combobox')).not.toBeInTheDocument();
    await submitForm();
    expect(submitCallback).not.toHaveBeenCalled();
  });

  it('viser tidligere overstyring med utført aksjonspunkt uten overstyringsrolle', async () => {
    const submitCallback = vi.fn().mockResolvedValue(undefined);
    renderForm({
      aksjonspunkt: [{ kode: 'OVERSTYR_REFUSJONSKRAV', status: 'UTFO' }],
      erOverstyrer: false,
      submitCallback,
      refusjonsandeler: [{ ...refusjonsandelerForTreArbeidsgivere[0], kilde: 'SAKSBEHANDLER' }],
    });
    expect(within(screen.getByRole('row', { name: /Brunostfabrikken AS/ })).getByText('Overstyrt')).toBeVisible();
    await userEvent.click(screen.getByRole('button', { name: 'Vis mer' }));
    const innhold = within(getÅpentAndelInnhold('Brunostfabrikken AS'));

    expect(innhold.queryByRole('textbox')).not.toBeInTheDocument();
    expect(innhold.getByText('42000')).toBeInTheDocument();
    expect(innhold.queryByText('Årsak til overstyring')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Overstyr' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Avbryt overstyring' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Bekreft og fortsett' })).not.toBeInTheDocument();
    await submitForm();
    expect(submitCallback).not.toHaveBeenCalled();
  });

  it('gjenopptar en aktiv overstyring fra mellomlagrede skjemadata', async () => {
    const setFormData = vi.fn();
    const { unmount } = renderOverstyring({ setFormData });
    await userEvent.type(screen.getByRole('textbox', { name: 'Begrunnelse' }), 'Mellomlagret overstyring');
    await userEvent.click(screen.getByRole('button', { name: 'Vis mer' }));
    const innhold = within(getÅpentAndelInnhold('Brunostfabrikken AS'));
    await userEvent.clear(innhold.getByRole('textbox', { name: 'Refusjonsbeløp per måned' }));
    await userEvent.type(innhold.getByRole('textbox', { name: 'Refusjonsbeløp per måned' }), '50000');
    await userEvent.selectOptions(innhold.getByRole('combobox', { name: 'Årsak til overstyring' }), 'UTMELDT');
    await userEvent.click(innhold.getByRole('button', { name: 'Legg til periode' }));
    await userEvent.type(innhold.getByRole('textbox', { name: 'Periode fra og med' }), '01.02.2025');
    await userEvent.type(innhold.getAllByRole('textbox', { name: 'Refusjonsbeløp per måned' })[1], '0');
    await velgÅrsaker();
    await userEvent.click(screen.getByRole('button', { name: 'Vis mindre' }));
    unmount();

    renderOverstyring({ formData: setFormData.mock.calls[0][0], arbeidsgiverOpplysningerPerId: {} });
    expect(within(screen.getByRole('table')).getByText('Brunostfabrikken AS (999999999)')).toBeVisible();
    expect(screen.getByText('999999999')).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Overstyr' })).not.toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Begrunnelse' })).toHaveValue('Mellomlagret overstyring');
    expect(screen.queryByRole('button', { name: 'Avbryt overstyring' })).not.toBeInTheDocument();
    expect(getTidslinjePerioder()).toHaveLength(1);
    await userEvent.click(getTidslinjePerioder()[0]);
    expect(
      within(getÅpentAndelInnhold('Brunostfabrikken AS'))
        .getAllByRole('textbox', { name: 'Refusjonsbeløp per måned' })
        .map(felt => (felt as HTMLInputElement).value),
    ).toEqual(['50000', '0']);
    expect(
      within(getÅpentAndelInnhold('Brunostfabrikken AS')).getAllByRole('combobox', {
        name: 'Årsak til overstyring',
      })[0],
    ).toHaveValue('UTMELDT');
    await waitFor(() => expect(screen.getByRole('button', { name: 'Bekreft og fortsett' })).toBeEnabled());
  });

  it('avbryter alle endringer og lar overstyring aktiveres på nytt', async () => {
    renderOverstyring({ aksjonspunkt: [] });
    await userEvent.click(screen.getByRole('button', { name: 'Overstyr' }));
    expect(screen.getByRole('button', { name: 'Avbryt overstyring' })).toBeVisible();
    const innhold = getÅpentAndelInnhold('Brunostfabrikken AS');
    await userEvent.clear(within(innhold).getByRole('textbox', { name: 'Refusjonsbeløp per måned' }));
    await userEvent.type(within(innhold).getByRole('textbox', { name: 'Refusjonsbeløp per måned' }), '50000');
    await userEvent.selectOptions(
      within(innhold).getByRole('combobox', { name: 'Årsak til overstyring' }),
      'IKKE_INNENFOR_FRIST',
    );
    await userEvent.click(within(innhold).getByRole('button', { name: 'Legg til periode' }));
    await userEvent.type(within(innhold).getByRole('textbox', { name: 'Periode fra og med' }), '01.02.2025');
    await userEvent.type(within(innhold).getAllByRole('textbox', { name: 'Refusjonsbeløp per måned' })[1], '0');
    expect(getTidslinjePerioder()).toHaveLength(1);

    await userEvent.click(getTidslinjePerioder()[0]);
    await userEvent.click(
      within(getÅpentAndelInnhold('Brunostfabrikken AS')).getByRole('button', { name: 'Legg til periode' }),
    );
    await userEvent.clear(screen.getByRole('textbox', { name: 'Begrunnelse' }));
    await userEvent.type(screen.getByRole('textbox', { name: 'Begrunnelse' }), 'Endret begrunnelse');
    expect(screen.getByRole('button', { name: 'Bekreft og fortsett' })).toBeDisabled();
    await userEvent.click(screen.getByRole('button', { name: 'Avbryt overstyring' }));

    expect(screen.queryByRole('button', { name: 'Bekreft og fortsett' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Overstyr' })).toBeEnabled();
    expect(getTidslinjePerioder()).toHaveLength(1);
    await expectTidslinjePeriode(0, '01.01.2025 - 31.03.2025');
    expect(screen.queryByTitle('Endret av saksbehandler')).not.toBeInTheDocument();
    expect(within(screen.getByRole('table')).queryByText('Overstyrt')).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Overstyr' }));

    const gjenåpnet = getÅpentAndelInnhold('Brunostfabrikken AS');
    expect(within(gjenåpnet).queryByRole('textbox', { name: 'Periode fra og med' })).not.toBeInTheDocument();
    expect(within(gjenåpnet).getByText('01.01.2025')).toBeInTheDocument();
    expect(within(gjenåpnet).getByRole('textbox', { name: 'Refusjonsbeløp per måned' })).toHaveValue('42000');
    expect(within(gjenåpnet).queryByRole('combobox')).not.toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Begrunnelse' })).toHaveValue('');
    await userEvent.type(screen.getByRole('textbox', { name: 'Begrunnelse' }), 'Ny begrunnelse');
    await waitFor(() => expect(screen.getByRole('button', { name: 'Bekreft og fortsett' })).toBeEnabled());
  });

  it('åpner riktig andel fra tidslinjen med mus og tastatur uten å lukke ved gjentatt klikk', async () => {
    renderOverstyring({
      refusjonsandeler: refusjonsandelerForTreArbeidsgivere.map(andel => ({
        ...andel,
        refusjonsperioder: andel.refusjonsperioder.map(periode => ({ ...periode, utfall: 'INNVILGET' })),
      })),
    });
    const perioder = getTidslinjePerioder();
    const brunostRad = screen.getByRole('row', { name: /Brunostfabrikken AS/ });
    const ostehøvelRad = screen.getByRole('row', { name: /Ostehøvel Outlet AS/ });
    const nordlysRad = screen.getByRole('row', { name: /Nordlys Teknologi AS/ });

    await userEvent.click(perioder[2]);
    expect(within(ostehøvelRad).getByRole('button', { name: 'Vis mindre' })).toBeInTheDocument();
    expect(within(brunostRad).getByRole('button', { name: 'Vis mer' })).toBeInTheDocument();
    expect(within(nordlysRad).getByRole('button', { name: 'Vis mer' })).toBeInTheDocument();
    await userEvent.click(perioder[2]);
    expect(within(ostehøvelRad).getByRole('button', { name: 'Vis mindre' })).toBeInTheDocument();
    await act(async () => perioder[3].focus());
    await userEvent.keyboard(' ');
    expect(within(nordlysRad).getByRole('button', { name: 'Vis mindre' })).toBeInTheDocument();
    expect(within(ostehøvelRad).getByRole('button', { name: 'Vis mindre' })).toBeInTheDocument();
  });

  it('kobler bekreftet tidslinje til riktig mellomlagret andel når DTO-rekkefølgen endres', async () => {
    renderOverstyring({
      refusjonsandeler: refusjonsandelerForTreArbeidsgivere.toReversed(),
      formData: {
        erOverstyring: true,
        begrunnelse: 'Mellomlagret overstyring',
        refusjonsandeler: refusjonsandelerForTreArbeidsgivere.map(andel => ({
          ...andel,
          arbeidsgiverTittel: formaterArbeidsgiver(arbeidsgiverOpplysningerPerId[andel.arbeidsgiverIdent]),
        })),
      },
    });

    await userEvent.click(getTidslinjePerioder()[0]);
    expect(
      within(getÅpentAndelInnhold('Nordlys Teknologi AS')).getByRole('textbox', {
        name: 'Refusjonsbeløp per måned',
      }),
    ).toHaveValue('28000');
    expect(
      within(screen.getByRole('row', { name: /Brunostfabrikken AS/ })).getByRole('button', { name: 'Vis mer' }),
    ).toBeVisible();
  });

  it('deler opp refusjonsperioder og lagrer både høyere beløp og null uten å endre bekreftet tidslinje', async () => {
    const submitCallback = vi.fn().mockResolvedValue(undefined);
    renderOverstyring({ submitCallback });
    await userEvent.type(screen.getByRole('textbox', { name: 'Begrunnelse' }), 'Overstyrt');
    const submitButton = screen.getByRole('button', { name: 'Bekreft og fortsett' });
    expect(submitButton).toBeEnabled();
    await userEvent.click(getTidslinjePerioder()[0]);
    const innhold = getÅpentAndelInnhold('Brunostfabrikken AS');
    expect(within(innhold).queryByRole('combobox')).not.toBeInTheDocument();
    expect(within(innhold).queryByRole('heading')).not.toBeInTheDocument();
    expect(within(innhold).queryByRole('textbox', { name: 'Til og med' })).not.toBeInTheDocument();
    expect(within(innhold).queryByRole('button', { name: /Lagre|Angre|Avbryt/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Avbryt overstyring' })).not.toBeInTheDocument();

    await userEvent.clear(within(innhold).getByRole('textbox', { name: 'Refusjonsbeløp per måned' }));
    await userEvent.type(within(innhold).getByRole('textbox', { name: 'Refusjonsbeløp per måned' }), '50000');
    await userEvent.selectOptions(
      within(innhold).getByRole('combobox', { name: 'Årsak til overstyring' }),
      'IKKE_INNENFOR_FRIST',
    );
    await userEvent.click(within(innhold).getByRole('button', { name: 'Legg til periode' }));
    expect(submitButton).toBeDisabled();
    await submitForm();
    expect(submitCallback).not.toHaveBeenCalled();
    await userEvent.type(within(innhold).getByRole('textbox', { name: 'Periode fra og med' }), '01.02.2025');
    await userEvent.type(within(innhold).getAllByRole('textbox', { name: 'Refusjonsbeløp per måned' })[1], '0');
    await userEvent.selectOptions(
      within(within(innhold).getByRole('region', { name: 'Periode 2' })).getByRole('combobox', {
        name: 'Årsak til overstyring',
      }),
      'ALLEREDE_DIREKTE_UTBETALT',
    );
    expect(screen.getByRole('button', { name: 'Vis mindre' })).toBeInTheDocument();
    expect(submitButton).toBeEnabled();
    await expectTidslinjePeriode(0, '01.01.2025 - 31.03.2025');
    expect(getTidslinjePerioder()).toHaveLength(1);
    await userEvent.click(submitButton);

    await waitFor(() =>
      expect(submitCallback).toHaveBeenCalledWith({
        '@type': 'OVERSTYR_REFUSJONSKRAV',
        kode: 'OVERSTYR_REFUSJONSKRAV',
        begrunnelse: 'Overstyrt',
        overstyrteAndeler: [
          {
            arbeidsgiverIdent: '999999999',
            kilde: 'SAKSBEHANDLER',
            refusjonsperioder: [
              {
                fom: '2025-01-01',
                tom: '2025-01-31',
                refusjonPrMnd: 50000,
                utfallÅrsak: 'IKKE_INNENFOR_FRIST',
              },
              {
                fom: '2025-02-01',
                tom: '2025-03-31',
                refusjonPrMnd: 0,
                utfallÅrsak: 'ALLEREDE_DIREKTE_UTBETALT',
              },
            ],
          },
        ],
      }),
    );

    await userEvent.click(getTidslinjePerioder()[0]);
    const gjenåpnet = getÅpentAndelInnhold('Brunostfabrikken AS');
    expect(
      within(gjenåpnet)
        .getAllByRole('textbox', { name: 'Periode fra og med' })
        .map(felt => (felt as HTMLInputElement).value),
    ).toEqual(['01.02.2025']);
    expect(within(gjenåpnet).getByText('01.01.2025')).toBeInTheDocument();
    expect(
      within(gjenåpnet)
        .getAllByRole('textbox', { name: 'Refusjonsbeløp per måned' })
        .map(felt => (felt as HTMLInputElement).value),
    ).toEqual(['50000', '0']);
    await userEvent.click(within(gjenåpnet).getByRole('button', { name: 'Fjern periode 2' }));
    await expectTidslinjePeriode(0, '01.01.2025 - 31.03.2025');
    expect(getTidslinjePerioder()).toHaveLength(1);
    await userEvent.click(submitButton);
    await waitFor(() => expect(submitCallback).toHaveBeenCalledTimes(2));
    expect(submitCallback.mock.calls[1][0].overstyrteAndeler[0].refusjonsperioder).toEqual([
      expect.objectContaining({ fom: '2025-01-01', tom: '2025-03-31', refusjonPrMnd: 50000 }),
    ]);
  });

  it('viser årsak ved endret beløp og for begge perioder ved oppdeling', async () => {
    renderOverstyring();
    await userEvent.click(screen.getByRole('button', { name: 'Vis mer' }));
    const innhold = within(getÅpentAndelInnhold('Brunostfabrikken AS'));
    const førstePeriode = within(innhold.getByRole('region', { name: 'Periode 1' }));
    const beløp = førstePeriode.getByRole('textbox', { name: 'Refusjonsbeløp per måned' });
    expect(innhold.queryByRole('combobox')).not.toBeInTheDocument();

    await userEvent.clear(beløp);
    await userEvent.type(beløp, '50000');
    expect(førstePeriode.getByRole('combobox', { name: 'Årsak til overstyring' })).toBeInTheDocument();
    await userEvent.clear(beløp);
    await userEvent.type(beløp, '42000');
    expect(innhold.queryByRole('combobox')).not.toBeInTheDocument();

    await userEvent.click(innhold.getByRole('button', { name: 'Legg til periode' }));
    const nyPeriode = within(innhold.getByRole('region', { name: 'Periode 2' }));
    const fjernPeriode = nyPeriode.getByRole('button', { name: 'Fjern periode 2' });
    expect(fjernPeriode.querySelector('svg')).toBeInTheDocument();
    expect(nyPeriode.getByRole('combobox', { name: 'Årsak til overstyring' })).toBeInTheDocument();
    expect(førstePeriode.queryByRole('combobox')).not.toBeInTheDocument();
    await userEvent.type(nyPeriode.getByRole('textbox', { name: 'Periode fra og med' }), '01.02.2025');
    await userEvent.type(nyPeriode.getByRole('textbox', { name: 'Refusjonsbeløp per måned' }), '0');
    expect(førstePeriode.getByRole('combobox', { name: 'Årsak til overstyring' })).toBeInTheDocument();
    await userEvent.click(fjernPeriode);
    expect(innhold.queryByRole('combobox')).not.toBeInTheDocument();
  });

  it('viser en forhåndsutfylt årsak når datoer og beløp er uendret', async () => {
    const andel = refusjonsandelerForTreArbeidsgivere[0];
    renderOverstyring({
      formData: {
        erOverstyring: true,
        begrunnelse: 'Tidligere overstyrt',
        refusjonsandeler: [
          {
            ...andel,
            arbeidsgiverTittel: 'Brunostfabrikken AS',
            refusjonsperioder: [{ ...andel.refusjonsperioder[0], overstyringsÅrsak: 'IKKE_INNENFOR_FRIST' }],
          },
        ],
      },
    });
    await userEvent.click(screen.getByRole('button', { name: 'Vis mer' }));
    const innhold = within(getÅpentAndelInnhold('Brunostfabrikken AS'));
    expect(innhold.getByRole('combobox', { name: 'Årsak til overstyring' })).toHaveValue('IKKE_INNENFOR_FRIST');
    const beløp = innhold.getByRole('textbox', { name: 'Refusjonsbeløp per måned' });
    await userEvent.clear(beløp);
    await userEvent.type(beløp, '50000');
    expect(innhold.getByRole('combobox', { name: 'Årsak til overstyring' })).toHaveValue('IKKE_INNENFOR_FRIST');
  });

  it.each([
    ['Ikke innenfor fristen', 'IKKE_INNENFOR_FRIST'],
    ['Utmeldt', 'UTMELDT'],
    ['Allerede utbetalt direkte', 'ALLEREDE_DIREKTE_UTBETALT'],
  ])('bevarer og viser valgt årsak %s når beløpet tilbakestilles', async (navn, utfallÅrsak) => {
    const submitCallback = vi.fn().mockResolvedValue(undefined);
    renderOverstyring({ submitCallback });
    await userEvent.type(screen.getByRole('textbox', { name: 'Begrunnelse' }), 'Overstyrt');
    await userEvent.click(screen.getByRole('button', { name: 'Vis mer' }));
    const innhold = within(getÅpentAndelInnhold('Brunostfabrikken AS'));
    const beløp = innhold.getByRole('textbox', { name: 'Refusjonsbeløp per måned' });
    await userEvent.clear(beløp);
    await userEvent.type(beløp, '50000');
    await userEvent.selectOptions(innhold.getByRole('combobox', { name: 'Årsak til overstyring' }), utfallÅrsak);
    expect(innhold.getByRole('combobox', { name: 'Årsak til overstyring' })).toHaveDisplayValue(navn);
    await userEvent.clear(beløp);
    await userEvent.type(beløp, '42000');
    expect(innhold.getByRole('combobox', { name: 'Årsak til overstyring' })).toHaveDisplayValue(navn);
    await userEvent.click(screen.getByRole('button', { name: 'Vis mindre' }));
    await userEvent.click(screen.getByRole('button', { name: 'Bekreft og fortsett' }));
    await waitFor(() => expect(submitCallback).toHaveBeenCalledTimes(1));
    expect(submitCallback.mock.calls[0][0].overstyrteAndeler[0].refusjonsperioder).toEqual([
      expect.objectContaining({ refusjonPrMnd: 42000, utfallÅrsak }),
    ]);
  });

  it.each(['2025-02-28', '2025-05-31'])('sender siste tom %s når sluttdatoen er flyttet', async tom => {
    const submitCallback = vi.fn().mockResolvedValue(undefined);
    const andel = refusjonsandelerForTreArbeidsgivere[0];
    renderOverstyring({
      submitCallback,
      formData: {
        erOverstyring: true,
        begrunnelse: 'Overstyrt',
        refusjonsandeler: [
          {
            ...andel,
            arbeidsgiverTittel: 'Brunostfabrikken AS',
            refusjonsperioder: [{ ...andel.refusjonsperioder[0], tom, overstyringsÅrsak: 'UTMELDT' }],
          },
        ],
      },
    });

    const submitButton = screen.getByRole('button', { name: 'Bekreft og fortsett' });
    await waitFor(() => expect(submitButton).toBeEnabled());
    await userEvent.click(submitButton);

    await waitFor(() => expect(submitCallback).toHaveBeenCalledTimes(1));
    expect(submitCallback.mock.calls[0][0].overstyrteAndeler[0].refusjonsperioder).toEqual([
      expect.objectContaining({ fom: '2025-01-01', tom }),
    ]);
  });

  it.each([undefined, '', TIDENES_ENDE])('viser og sender perioder med åpen slutt når tom er %s', async tom => {
    const submitCallback = vi.fn().mockResolvedValue(undefined);
    const andel = refusjonsandelerForTreArbeidsgivere[0];
    renderOverstyring({
      submitCallback,
      refusjonsandeler: [
        {
          ...andel,
          refusjonsperioder: [
            {
              ...andel.refusjonsperioder[0],
              tom: TIDENES_ENDE,
            },
          ],
        },
      ],
      formData: {
        erOverstyring: true,
        begrunnelse: '',
        refusjonsandeler: [
          {
            ...andel,
            arbeidsgiverTittel: 'Brunostfabrikken AS',
            refusjonsperioder: [{ ...andel.refusjonsperioder[0], tom }],
          },
        ],
      },
    });

    await expectTidslinjePeriode(0, '01.01.2025 -');
    expect(getTidslinjePerioder()).toHaveLength(1);
    await userEvent.type(screen.getByRole('textbox', { name: 'Begrunnelse' }), 'Overstyrt');
    await userEvent.click(screen.getByRole('button', { name: 'Vis mer' }));
    const innhold = within(getÅpentAndelInnhold('Brunostfabrikken AS'));
    await userEvent.click(innhold.getByRole('button', { name: 'Legg til periode' }));
    expect(screen.getByRole('button', { name: 'Bekreft og fortsett' })).toBeDisabled();
    const nyPeriode = within(innhold.getByRole('region', { name: 'Periode 2' }));
    await userEvent.type(nyPeriode.getByRole('textbox', { name: 'Periode fra og med' }), '01.08.2025');
    await userEvent.type(nyPeriode.getByRole('textbox', { name: 'Refusjonsbeløp per måned' }), '0');
    expect(getTidslinjePerioder()).toHaveLength(1);
    await velgÅrsaker();
    await userEvent.click(screen.getByRole('button', { name: 'Bekreft og fortsett' }));

    await waitFor(() => expect(submitCallback).toHaveBeenCalledTimes(1));
    expect(submitCallback.mock.calls[0][0].overstyrteAndeler[0].refusjonsperioder).toEqual([
      expect.objectContaining({ fom: '2025-01-01', tom: '2025-07-31' }),
      expect.objectContaining({ fom: '2025-08-01', tom: TIDENES_ENDE }),
    ]);
  });

  it('skiller tomt beløp fra null og sender heltall direkte fra hovedskjemaet', async () => {
    const submitCallback = vi.fn().mockResolvedValue(undefined);
    renderOverstyring({ submitCallback });
    await userEvent.type(screen.getByRole('textbox', { name: 'Begrunnelse' }), 'Overstyrt');
    await userEvent.click(screen.getByRole('button', { name: 'Vis mer' }));
    const beløp = within(getÅpentAndelInnhold('Brunostfabrikken AS')).getByRole('textbox', {
      name: 'Refusjonsbeløp per måned',
    });
    await userEvent.clear(beløp);
    expect(screen.getByRole('button', { name: 'Bekreft og fortsett' })).toBeDisabled();
    await userEvent.click(screen.getByRole('button', { name: 'Vis mindre' }));
    await submitForm();
    expect(submitCallback).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole('button', { name: 'Vis mer' }));
    await userEvent.type(beløp, '37 500');
    expect(beløp).toHaveValue('37500');
    await velgÅrsaker();
    await userEvent.click(screen.getByRole('button', { name: 'Bekreft og fortsett' }));
    await waitFor(() => expect(submitCallback).toHaveBeenCalledTimes(1));
    expect(submitCallback.mock.calls[0][0].overstyrteAndeler[0].refusjonsperioder).toEqual([
      expect.objectContaining({ refusjonPrMnd: 37500 }),
    ]);
  });

  it.each(['37 500,50', '37500.50'])('avviser desimalbeløp "%s"', async verdi => {
    const submitCallback = vi.fn().mockResolvedValue(undefined);
    renderOverstyring({ submitCallback });
    await userEvent.type(screen.getByRole('textbox', { name: 'Begrunnelse' }), 'Overstyrt');
    await userEvent.click(screen.getByRole('button', { name: 'Vis mer' }));
    const beløp = within(getÅpentAndelInnhold('Brunostfabrikken AS')).getByRole('textbox', {
      name: 'Refusjonsbeløp per måned',
    });
    await userEvent.clear(beløp);
    await userEvent.type(beløp, verdi);

    expect(await screen.findByText('Tallet kan ikke ha desimaler')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Bekreft og fortsett' })).toBeDisabled();
    await userEvent.click(screen.getByRole('button', { name: 'Vis mindre' }));
    await submitForm();
    expect(submitCallback).not.toHaveBeenCalled();
  });

  it.each([37500.5, '37500.50'])(
    'blokkerer mellomlagrede desimalbeløp "%s" når raden er lukket',
    async refusjonPrMnd => {
      const submitCallback = vi.fn().mockResolvedValue(undefined);
      const andel = {
        ...refusjonsandelerForTreArbeidsgivere[0],
        refusjonsperioder: [refusjonsandelerForTreArbeidsgivere[0].refusjonsperioder[0]],
      };
      renderOverstyring({
        submitCallback,
        refusjonsandeler: [andel],
        formData: {
          erOverstyring: true,
          begrunnelse: 'Mellomlagret overstyring',
          refusjonsandeler: [
            {
              ...andel,
              arbeidsgiverTittel: formaterArbeidsgiver(arbeidsgiverOpplysningerPerId[andel.arbeidsgiverIdent]),
              refusjonsperioder: [{ ...andel.refusjonsperioder[0], refusjonPrMnd }],
            },
          ],
        },
      });

      expect(screen.queryByRole('textbox', { name: 'Refusjonsbeløp per måned' })).not.toBeInTheDocument();
      await submitForm();
      expect(submitCallback).not.toHaveBeenCalled();
    },
  );

  it.each(['', 'ugyldig', '1e309'])(
    'utelater ikke-endelige beløp fra visningen og beholder faktisk null: "%s"',
    async verdi => {
      const submitCallback = vi.fn().mockResolvedValue(undefined);
      renderOverstyring({ submitCallback });
      await userEvent.type(screen.getByRole('textbox', { name: 'Begrunnelse' }), 'Overstyrt');
      await userEvent.click(screen.getByRole('button', { name: 'Vis mer' }));
      const beløp = within(getÅpentAndelInnhold('Brunostfabrikken AS')).getByRole('textbox', {
        name: 'Refusjonsbeløp per måned',
      });
      await userEvent.clear(beløp);
      if (verdi) {
        await userEvent.type(beløp, verdi);
      }

      const celler = within(screen.getByRole('row', { name: /Brunostfabrikken AS/ })).getAllByRole('cell');
      expect(celler[1]).toBeEmptyDOMElement();
      expect(celler[2]).toBeEmptyDOMElement();
      expect(celler[3].textContent).toBe('20.12.2024');
      expect(screen.queryAllByRole('listitem')).toHaveLength(1);
      expect(beløp).toHaveValue(verdi);
      expect(screen.getByRole('button', { name: 'Bekreft og fortsett' })).toBeDisabled();
      await submitForm();
      expect(submitCallback).not.toHaveBeenCalled();

      await userEvent.clear(beløp);
      await userEvent.type(beløp, '0');
      expect(celler[2]).toHaveTextContent('0 kr');
      expect(getTidslinjePerioder()).toHaveLength(1);
      await userEvent.hover(getTidslinjePerioder()[0]);
      expect(within(await screen.findByRole('dialog', {}, { timeout: 2000 })).getByText(/42\s000/)).toHaveTextContent(
        'kr',
      );
      await velgÅrsaker();
      await waitFor(() => expect(screen.getByRole('button', { name: 'Bekreft og fortsett' })).toBeEnabled());
      await userEvent.click(screen.getByRole('button', { name: 'Bekreft og fortsett' }));
      await waitFor(() => expect(submitCallback).toHaveBeenCalledTimes(1));
      expect(submitCallback.mock.calls[0][0].overstyrteAndeler[0].refusjonsperioder).toEqual([
        expect.objectContaining({ refusjonPrMnd: 0 }),
      ]);
    },
  );

  it.each([
    { forrigeDato: '01.02.2025', måned: 'februar 2025' },
    { forrigeDato: '01.02.', måned: 'januar 2025' },
    { forrigeDato: '', måned: 'januar 2025' },
  ])('åpner ny datovelger i $måned når forrige dato er "$forrigeDato"', async ({ forrigeDato, måned }) => {
    renderOverstyring();
    await userEvent.click(screen.getByRole('button', { name: 'Vis mer' }));
    const innhold = within(getÅpentAndelInnhold('Brunostfabrikken AS'));
    await userEvent.click(innhold.getByRole('button', { name: 'Legg til periode' }));
    if (forrigeDato) {
      await userEvent.type(innhold.getByRole('textbox', { name: 'Periode fra og med' }), forrigeDato);
    }

    await userEvent.click(innhold.getByRole('button', { name: 'Legg til periode' }));
    const nyPeriode = within(innhold.getByRole('region', { name: 'Periode 3' }));
    await userEvent.click(nyPeriode.getByRole('button', { name: 'Åpne datovelger' }));

    expect(screen.getByText(måned, { exact: true })).toBeInTheDocument();
    expect(nyPeriode.getByRole('textbox', { name: 'Periode fra og med' })).toHaveValue('');
  });

  it('utelater ufullstendige og ugyldige datoer fra visningen uten å tillate innsending', async () => {
    const submitCallback = vi.fn().mockResolvedValue(undefined);
    renderOverstyring({ submitCallback });
    await userEvent.type(screen.getByRole('textbox', { name: 'Begrunnelse' }), 'Overstyrt');
    await userEvent.click(screen.getByRole('button', { name: 'Vis mer' }));
    const innhold = within(getÅpentAndelInnhold('Brunostfabrikken AS'));
    await userEvent.click(innhold.getByRole('button', { name: 'Legg til periode' }));
    const dato = innhold.getByRole('textbox', { name: 'Periode fra og med' });
    await userEvent.type(innhold.getAllByRole('textbox', { name: 'Refusjonsbeløp per måned' })[1], '0');

    for (const verdi of ['', '01.02.', '32.02.2025', '31.12.2024', '01.04.2025']) {
      await userEvent.clear(dato);
      if (verdi) {
        await userEvent.type(dato, verdi);
      }
      expect(getTidslinjePerioder()).toHaveLength(1);
      expect(screen.getByRole('button', { name: 'Bekreft og fortsett' })).toBeDisabled();
      await submitForm();
      expect(submitCallback).not.toHaveBeenCalled();
    }

    await userEvent.clear(dato);
    await userEvent.type(dato, '01.02.2025');
    expect(getTidslinjePerioder()).toHaveLength(1);
    await expectTidslinjePeriode(0, '01.01.2025 - 31.03.2025');
    await velgÅrsaker();
    await userEvent.click(screen.getByRole('button', { name: 'Bekreft og fortsett' }));
    await waitFor(() => expect(submitCallback).toHaveBeenCalledTimes(1));
  });

  it.each([undefined, 'INNVILGET', 'AVSLÅTT', 'REDUSERT'] as const)(
    'bevarer utfallet %s i skjemadata uten å sende det ved overstyring',
    async utfall => {
      const submitCallback = vi.fn().mockResolvedValue(undefined);
      const setFormData = vi.fn();
      const andel = refusjonsandelerForTreArbeidsgivere[0];
      const { unmount } = renderOverstyring({
        submitCallback,
        setFormData,
        formData: {
          erOverstyring: true,
          begrunnelse: 'Overstyrt',
          refusjonsandeler: [
            {
              ...andel,
              arbeidsgiverTittel: 'Brunostfabrikken AS',
              refusjonsperioder: [{ ...andel.refusjonsperioder[0], utfall }],
            },
          ],
        },
      });

      await userEvent.click(screen.getByRole('button', { name: 'Bekreft og fortsett' }));
      await waitFor(() => expect(submitCallback).toHaveBeenCalledTimes(1));
      expect(submitCallback.mock.calls[0][0].overstyrteAndeler[0].refusjonsperioder[0]).not.toHaveProperty('utfall');

      await userEvent.click(screen.getByRole('button', { name: 'Vis mer' }));
      const beløp = within(getÅpentAndelInnhold('Brunostfabrikken AS')).getByRole('textbox', {
        name: 'Refusjonsbeløp per måned',
      });
      await userEvent.clear(beløp);
      await userEvent.type(beløp, '500');
      await velgÅrsaker();
      await userEvent.click(screen.getByRole('button', { name: 'Bekreft og fortsett' }));
      await waitFor(() => expect(submitCallback).toHaveBeenCalledTimes(2));
      expect(submitCallback.mock.calls[1][0].overstyrteAndeler[0].refusjonsperioder).toEqual([
        expect.objectContaining({ refusjonPrMnd: 500 }),
      ]);
      expect(submitCallback.mock.calls[1][0].overstyrteAndeler[0].refusjonsperioder[0]).not.toHaveProperty('utfall');
      unmount();
      expect(setFormData.mock.calls[0][0].refusjonsandeler[0].refusjonsperioder[0].utfall).toBe(utfall);
    },
  );

  it.each([
    {
      perioder: [{ fom: '2025-01-01', tom: '2025-03-31' }],
      forventetMelding:
        'Periodene kan ikke starte før opprinnelig fra-dato og må være uten hull eller overlapp. Opprinnelige perioder: 01.01.2025 - 31.03.2025.',
    },
    {
      perioder: [
        { fom: '2025-01-01', tom: '2025-03-31' },
        { fom: '2025-04-01', tom: '2025-06-30' },
      ],
      forventetMelding:
        'Periodene kan ikke starte før opprinnelig fra-dato og må være uten hull eller overlapp. ' +
        'Opprinnelige perioder: 01.01.2025 - 31.03.2025 og 01.04.2025 - 30.06.2025.',
    },
  ])(
    'viser opprinnelige perioder i feilmeldingen ved ugyldig oppdeling: $perioder',
    async ({ perioder, forventetMelding }) => {
      const andel = refusjonsandelerForTreArbeidsgivere[0];
      renderOverstyring({
        refusjonsandeler: [
          {
            ...andel,
            refusjonsperioder: perioder.map(periode => ({ ...andel.refusjonsperioder[0], ...periode })),
          },
        ],
      });
      await userEvent.click(screen.getByRole('button', { name: 'Vis mer' }));
      const innhold = within(getÅpentAndelInnhold('Brunostfabrikken AS'));
      expect(innhold.queryByRole('alert')).not.toBeInTheDocument();

      await userEvent.click(innhold.getByRole('button', { name: 'Legg til periode' }));
      expect(innhold.getByRole('alert')).toHaveTextContent(forventetMelding);

      await userEvent.click(innhold.getByRole('button', { name: `Fjern periode ${perioder.length + 1}` }));
      expect(innhold.queryByRole('alert')).not.toBeInTheDocument();
    },
  );

  it('låser første startdato og stopper ugyldige perioder og beløp, også når raden lukkes', async () => {
    const submitCallback = vi.fn().mockResolvedValue(undefined);
    renderOverstyring({ submitCallback });
    await userEvent.type(screen.getByRole('textbox', { name: 'Begrunnelse' }), 'Overstyrt');
    await userEvent.click(screen.getByRole('button', { name: 'Vis mer' }));
    const innhold = getÅpentAndelInnhold('Brunostfabrikken AS');
    const førstePeriode = within(innhold).getByRole('region', { name: 'Periode 1' });
    expect(within(førstePeriode).queryByRole('textbox', { name: 'Periode fra og med' })).not.toBeInTheDocument();
    expect(within(førstePeriode).getByText('01.01.2025')).toBeInTheDocument();
    expect(within(førstePeriode).queryByRole('button')).not.toBeInTheDocument();

    await userEvent.click(within(innhold).getByRole('button', { name: 'Legg til periode' }));
    const nyFom = within(innhold).getByRole('textbox', { name: 'Periode fra og med' });
    expect(nyFom).toBeEnabled();
    expect(within(innhold).queryByRole('button', { name: 'Fjern periode 1' })).not.toBeInTheDocument();
    await userEvent.type(nyFom, '01.04.2025');
    await userEvent.type(within(innhold).getAllByRole('textbox', { name: 'Refusjonsbeløp per måned' })[1], '0');
    await submitForm();
    expect(await within(innhold).findByRole('alert')).toHaveTextContent(
      'Periodene kan ikke starte før opprinnelig fra-dato og må være uten hull eller overlapp. Opprinnelige perioder: 01.01.2025 - 31.03.2025.',
    );
    expect(screen.getByRole('button', { name: 'Vis mindre' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Bekreft og fortsett' })).toBeDisabled();
    await userEvent.click(screen.getByRole('button', { name: 'Vis mindre' }));
    await submitForm();
    expect(submitCallback).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole('button', { name: 'Vis mer' }));
    await userEvent.clear(nyFom);
    await userEvent.type(nyFom, '01.02.2025');
    const beløp = within(innhold).getAllByRole('textbox', { name: 'Refusjonsbeløp per måned' })[0];
    await userEvent.clear(beløp);
    await userEvent.type(beløp, '-1');
    await submitForm();
    expect(beløp).toHaveAttribute('aria-invalid', 'true');
    expect(submitCallback).not.toHaveBeenCalled();
    expect(within(innhold).getAllByRole('textbox', { name: 'Periode fra og med' })).toHaveLength(1);
    await userEvent.click(within(innhold).getByRole('button', { name: 'Fjern periode 2' }));
    expect(within(innhold).queryByRole('textbox', { name: 'Periode fra og med' })).not.toBeInTheDocument();
    await userEvent.clear(beløp);
    await userEvent.type(beløp, '42000');

    expect(within(førstePeriode).getByText('01.01.2025')).toBeInTheDocument();
    expect(within(innhold).getByRole('textbox', { name: 'Refusjonsbeløp per måned' })).toHaveValue('42000');
    expect(within(innhold).queryByRole('alert')).not.toBeInTheDocument();
    await waitFor(() => expect(screen.getByRole('button', { name: 'Bekreft og fortsett' })).toBeEnabled());
  });

  it('beregner sammenhengende sluttdatoer også når en opprinnelig mellomgrense flyttes', async () => {
    const submitCallback = vi.fn().mockResolvedValue(undefined);
    const andel = refusjonsandelerForTreArbeidsgivere[0];
    renderOverstyring({
      submitCallback,
      refusjonsandeler: [
        {
          ...andel,
          refusjonsperioder: [
            { ...andel.refusjonsperioder[0], utfall: 'INNVILGET' },
            { ...andel.refusjonsperioder[1], utfall: 'INNVILGET' },
          ],
        },
      ],
    });
    await userEvent.click(screen.getByRole('button', { name: 'Vis mer' }));
    const innhold = getÅpentAndelInnhold('Brunostfabrikken AS');
    const opprinneligMellomgrense = within(innhold).getByRole('textbox', { name: 'Periode fra og med' });
    await userEvent.clear(opprinneligMellomgrense);
    await userEvent.type(opprinneligMellomgrense, '01.05.2025');
    await userEvent.clear(within(innhold).getAllByRole('textbox', { name: 'Refusjonsbeløp per måned' })[0]);
    await userEvent.type(within(innhold).getAllByRole('textbox', { name: 'Refusjonsbeløp per måned' })[0], '30000');
    await userEvent.click(within(innhold).getByRole('button', { name: 'Legg til periode' }));
    await userEvent.type(within(innhold).getAllByRole('textbox', { name: 'Periode fra og med' })[1], '01.02.2025');
    await userEvent.type(within(innhold).getAllByRole('textbox', { name: 'Refusjonsbeløp per måned' })[2], '40000');
    await velgÅrsaker();
    await userEvent.type(screen.getByRole('textbox', { name: 'Begrunnelse' }), 'Overstyrt');
    await userEvent.click(screen.getByRole('button', { name: 'Bekreft og fortsett' }));
    await waitFor(() =>
      expect(submitCallback).toHaveBeenCalledWith(
        expect.objectContaining({
          overstyrteAndeler: [
            {
              arbeidsgiverIdent: '999999999',
              kilde: 'SAKSBEHANDLER',
              refusjonsperioder: [
                expect.objectContaining({
                  fom: '2025-01-01',
                  tom: '2025-01-31',
                  refusjonPrMnd: 30000,
                }),
                expect.objectContaining({
                  fom: '2025-02-01',
                  tom: '2025-04-30',
                  refusjonPrMnd: 40000,
                }),
                expect.objectContaining({
                  fom: '2025-05-01',
                  tom: '2025-06-30',
                  refusjonPrMnd: 37500,
                }),
              ],
            },
          ],
        }),
      ),
    );
  });

  it.each(['2025-06-30', TIDENES_ENDE])('beholder sluttdato %s når siste originale periode slettes', async tom => {
    const submitCallback = vi.fn().mockResolvedValue(undefined);
    const andel = refusjonsandelerForTreArbeidsgivere[0];
    renderOverstyring({
      submitCallback,
      refusjonsandeler: [
        {
          ...andel,
          refusjonsperioder: [andel.refusjonsperioder[0], { ...andel.refusjonsperioder[1], tom }],
        },
      ],
    });
    await userEvent.click(screen.getByRole('button', { name: 'Vis mer' }));
    await userEvent.click(
      within(getÅpentAndelInnhold('Brunostfabrikken AS')).getByRole('button', { name: 'Fjern periode 2' }),
    );
    await userEvent.type(screen.getByRole('textbox', { name: 'Begrunnelse' }), 'Periodene er slått sammen');
    await velgÅrsaker();
    await userEvent.click(screen.getByRole('button', { name: 'Bekreft og fortsett' }));

    await waitFor(() => expect(submitCallback).toHaveBeenCalledTimes(1));
    expect(submitCallback.mock.calls[0][0].overstyrteAndeler[0].refusjonsperioder).toEqual([
      expect.objectContaining({ fom: '2025-01-01', tom, refusjonPrMnd: 42000 }),
    ]);
  });

  it('beholder den flyttede sluttdatoen når kronologisk siste periode slettes fra midten av feltlisten', async () => {
    const submitCallback = vi.fn().mockResolvedValue(undefined);
    const andel = refusjonsandelerForTreArbeidsgivere[0];
    renderOverstyring({
      submitCallback,
      refusjonsandeler: [andel],
      formData: {
        erOverstyring: true,
        begrunnelse: 'Periodene er slått sammen',
        refusjonsandeler: [
          {
            ...andel,
            arbeidsgiverTittel: 'Brunostfabrikken AS',
            refusjonsperioder: [
              andel.refusjonsperioder[0],
              { ...andel.refusjonsperioder[1], fom: '2025-05-01', tom: '2025-08-31' },
              { ...andel.refusjonsperioder[0], fom: '2025-02-01' },
            ],
          },
        ],
      },
    });
    await userEvent.click(screen.getByRole('button', { name: 'Vis mer' }));
    await userEvent.click(
      within(getÅpentAndelInnhold('Brunostfabrikken AS')).getByRole('button', { name: 'Fjern periode 2' }),
    );
    await velgÅrsaker();
    await userEvent.click(screen.getByRole('button', { name: 'Bekreft og fortsett' }));

    await waitFor(() => expect(submitCallback).toHaveBeenCalledTimes(1));
    expect(submitCallback.mock.calls[0][0].overstyrteAndeler[0].refusjonsperioder).toEqual([
      expect.objectContaining({ fom: '2025-01-01', tom: '2025-01-31' }),
      expect.objectContaining({ fom: '2025-02-01', tom: '2025-08-31' }),
    ]);
  });

  it('bruker kronologisk siste originalperiode når en ny periode legges til fra en usortert DTO', async () => {
    const submitCallback = vi.fn().mockResolvedValue(undefined);
    const andel = refusjonsandelerForTreArbeidsgivere[0];
    const refusjonsandeler = [{ ...andel, refusjonsperioder: andel.refusjonsperioder.toReversed() }];
    renderOverstyring({ submitCallback, refusjonsandeler });
    await userEvent.click(screen.getByRole('button', { name: 'Vis mer' }));
    const innhold = within(getÅpentAndelInnhold('Brunostfabrikken AS'));
    await userEvent.click(innhold.getByRole('button', { name: 'Legg til periode' }));
    await userEvent.type(innhold.getAllByRole('textbox', { name: 'Periode fra og med' })[1], '01.05.2025');
    await userEvent.type(innhold.getAllByRole('textbox', { name: 'Refusjonsbeløp per måned' })[2], '10000');
    await velgÅrsaker();
    await userEvent.type(screen.getByRole('textbox', { name: 'Begrunnelse' }), 'Ny periode');
    await userEvent.click(screen.getByRole('button', { name: 'Bekreft og fortsett' }));

    await waitFor(() => expect(submitCallback).toHaveBeenCalledTimes(1));
    expect(submitCallback.mock.calls[0][0].overstyrteAndeler[0].refusjonsperioder.at(-1)).toEqual(
      expect.objectContaining({ fom: '2025-05-01', tom: '2025-06-30', refusjonPrMnd: 10000 }),
    );
    expect(refusjonsandeler[0].refusjonsperioder[0].fom).toBe('2025-04-01');
  });

  it.each([
    { tom: '2025-02-28', fom: '01.02.2025' },
    { tom: '2025-05-31', fom: '01.02.2025' },
    { tom: '2025-05-31', fom: '01.04.2025' },
    { tom: undefined, fom: '01.04.2025' },
  ])('beholder gjeldende slutt $tom ved ny delperiode fra $fom', async ({ tom, fom }) => {
    const submitCallback = vi.fn().mockResolvedValue(undefined);
    const andel = refusjonsandelerForTreArbeidsgivere[0];
    renderOverstyring({
      submitCallback,
      formData: {
        erOverstyring: true,
        begrunnelse: 'Mellomlagret overstyring',
        refusjonsandeler: [
          {
            ...andel,
            arbeidsgiverTittel: formaterArbeidsgiver(arbeidsgiverOpplysningerPerId[andel.arbeidsgiverIdent]),
            refusjonsperioder: [{ ...andel.refusjonsperioder[0], tom }],
          },
        ],
      },
    });
    await userEvent.click(screen.getByRole('button', { name: 'Vis mer' }));
    await userEvent.click(screen.getByRole('button', { name: 'Legg til periode' }));
    await userEvent.type(screen.getByRole('textbox', { name: 'Periode fra og med' }), fom);
    await userEvent.type(screen.getAllByRole('textbox', { name: 'Refusjonsbeløp per måned' })[1], '30000');
    await velgÅrsaker();
    await waitFor(() => expect(screen.getByRole('button', { name: 'Bekreft og fortsett' })).toBeEnabled());
    await userEvent.click(screen.getByRole('button', { name: 'Bekreft og fortsett' }));
    await waitFor(() => expect(submitCallback).toHaveBeenCalledTimes(1));
    expect(submitCallback.mock.calls[0][0].overstyrteAndeler[0].refusjonsperioder.at(-1)).toEqual(
      expect.objectContaining({ tom: tom || TIDENES_ENDE, refusjonPrMnd: 30000 }),
    );
  });

  it('beholder kronologisk siste slutt ved append fra en usortert mellomlagret feltliste', async () => {
    const submitCallback = vi.fn().mockResolvedValue(undefined);
    const andel = refusjonsandelerForTreArbeidsgivere[0];
    renderOverstyring({
      submitCallback,
      refusjonsandeler: [andel],
      formData: {
        erOverstyring: true,
        begrunnelse: 'Mellomlagret oppdeling',
        refusjonsandeler: [
          {
            ...andel,
            arbeidsgiverTittel: formaterArbeidsgiver(arbeidsgiverOpplysningerPerId[andel.arbeidsgiverIdent]),
            refusjonsperioder: [
              andel.refusjonsperioder[0],
              { ...andel.refusjonsperioder[1], fom: '2025-05-01', tom: '2025-08-31' },
              { ...andel.refusjonsperioder[0], fom: '2025-02-01' },
            ],
          },
        ],
      },
    });
    await userEvent.click(screen.getByRole('button', { name: 'Vis mer' }));
    await userEvent.click(screen.getByRole('button', { name: 'Legg til periode' }));
    await userEvent.type(screen.getAllByRole('textbox', { name: 'Periode fra og med' })[2], '01.07.2025');
    await userEvent.type(screen.getAllByRole('textbox', { name: 'Refusjonsbeløp per måned' })[3], '30000');
    await velgÅrsaker();
    await waitFor(() => expect(screen.getByRole('button', { name: 'Bekreft og fortsett' })).toBeEnabled());
    await userEvent.click(screen.getByRole('button', { name: 'Bekreft og fortsett' }));
    await waitFor(() => expect(submitCallback).toHaveBeenCalledTimes(1));
    expect(submitCallback.mock.calls[0][0].overstyrteAndeler[0].refusjonsperioder.at(-1)).toEqual(
      expect.objectContaining({ fom: '2025-07-01', tom: '2025-08-31' }),
    );
  });
});

const renderForm = (props: Partial<ComponentProps<typeof RefusjonskravForm>> = {}) =>
  render(
    <RefusjonskravForm
      aksjonspunkt={[]}
      refusjonsandeler={refusjonsandelerForTreArbeidsgivere}
      dokumenter={dokumenterPåSaken}
      åpneDokument={vi.fn()}
      arbeidsgiverOpplysningerPerId={arbeidsgiverOpplysningerPerId}
      readOnly={false}
      erOverstyrer
      submitCallback={vi.fn().mockResolvedValue(undefined)}
      setFormData={() => undefined}
      {...props}
    />,
    { wrapper: ({ children }) => <RawIntlProvider value={intl}>{children}</RawIntlProvider> },
  );

const getÅpentAndelInnhold = (arbeidsgiverTittel: string, index = 0) => {
  const rad = screen.getAllByRole('row', { name: new RegExp(arbeidsgiverTittel) })[index];
  const radKnapp = within(rad).getByRole('button', { name: 'Vis mindre' });
  expect(radKnapp).toHaveAttribute('aria-expanded', 'true');
  const radInnholdId = radKnapp.getAttribute('aria-controls');
  const radInnhold = radInnholdId ? document.getElementById(radInnholdId) : null;
  if (!radInnhold) {
    throw new Error(`Fant ikke radinnholdet for ${arbeidsgiverTittel}`);
  }
  return radInnhold;
};

const submitForm = async () => {
  const form = screen.getByRole('table').closest('form');
  if (!form) {
    throw new Error('Fant ikke refusjonsskjemaet');
  }
  await act(async () => fireEvent.submit(form));
};

const velgÅrsaker = async () => {
  for (const felt of screen.queryAllByRole('combobox', { name: 'Årsak til overstyring' })) {
    await userEvent.selectOptions(felt, 'UTMELDT');
  }
};

const renderOverstyring = (props: Partial<ComponentProps<typeof RefusjonskravForm>> = {}) => {
  const refusjonsandeler = props.refusjonsandeler ?? [
    {
      ...refusjonsandelerForTreArbeidsgivere[0],
      refusjonsperioder: [
        { ...refusjonsandelerForTreArbeidsgivere[0].refusjonsperioder[0], utfall: 'INNVILGET' as const },
      ],
    },
  ];
  return renderForm({
    aksjonspunkt: [{ kode: 'OVERSTYR_REFUSJONSKRAV', status: 'UTFO' }],
    ...props,
    refusjonsandeler,
  });
};

const expectTidslinjePeriode = async (index: number, periode: string) => {
  const tidslinjePeriode = getTidslinjePerioder()[index];
  await userEvent.hover(tidslinjePeriode);
  const tooltip = within(await screen.findByRole('dialog', {}, { timeout: 2000 }));
  expect(tooltip.getByText(periode)).toBeInTheDocument();
  await userEvent.unhover(tidslinjePeriode);
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
};
