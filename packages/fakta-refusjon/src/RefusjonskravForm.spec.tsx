import type { ComponentProps } from 'react';
import { RawIntlProvider } from 'react-intl';

import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';

import { createIntl, TIDENES_ENDE } from '@navikt/ft-utils';

import { arbeidsgiverOpplysningerPerId } from '../testdata/arbeidsgiverOpplysningerPerId';
import { dokumenter } from '../testdata/dokumenter';
import { refusjonsandelerMedFristAvslåttMedNullbeløp } from '../testdata/fristAvslåttMedNullbeløp';
import { refusjonsandelerForTreArbeidsgivere } from '../testdata/treArbeidsgivere';
import { RefusjonskravForm } from './RefusjonskravForm';
import type { AksjonspunktRefusjon, OverstyrRefusjonskravSubmitType } from './types/aksjonspunkt';
import type { RefusjonKilde, RefusjonsandelDto, RefusjonsperiodeDto, RefusjonUtfallÅrsak } from './types/dataTypes';
import type { OverstyrRefusjonFormValues, RefusjonPeriode } from './types/formValues';

import messages from '../i18n/nb_NO.json';

const intl = createIntl(messages);

type FormProps = ComponentProps<typeof RefusjonskravForm>;
type OverstyrtAndel = OverstyrRefusjonskravSubmitType['overstyrteAndeler'][number];
type OverstyrtPeriode = OverstyrtAndel['refusjonsperioder'][number];

const [refusjonsandelMedFristAvslag] = refusjonsandelerMedFristAvslåttMedNullbeløp;

const getTidslinjePerioder = () =>
  screen.getAllByRole('listitem').map(periode => within(periode).getAllByRole('button')[0]);

describe('RefusjonskravForm', () => {
  it.each([
    { refusjonPrMnd: 50000 },
    { fom: '2025-01-02' },
    { tom: '2025-02-28' },
  ] satisfies Partial<RefusjonPeriode>[])('krever årsak for mellomlagret endring med lukket rad: %j', async endring => {
    const submitCallback = vi.fn<FormProps['submitCallback']>().mockResolvedValue(undefined);
    const andel: RefusjonsandelDto = {
      ...refusjonsandelerForTreArbeidsgivere[0],
      refusjonsperioder: [refusjonsandelerForTreArbeidsgivere[0].refusjonsperioder[0]],
    };
    renderOverstyring({
      originaleRefusjonsandeler: [andel],
      submitCallback,
      formData: {
        erOverstyring: true,
        begrunnelse: 'Endret refusjon',
        refusjonsandeler: [
          {
            ...andel,
            refusjonsperioder: [{ ...andel.refusjonsperioder[0], ...endring }],
          },
        ],
      },
    });

    expect(screen.queryByRole('combobox')).not.toBeInTheDocument();
    await submitForm();
    expect(submitCallback).not.toHaveBeenCalled();

    expect(screen.getByRole('combobox', { name: 'Årsak til overstyring' })).toHaveFocus();
    await velgÅrsaker();
    await userEvent.click(screen.getByRole('button', { name: 'Vis mindre' }));
    await submitForm();
    expect(submitCallback).toHaveBeenCalledWith(
      expect.objectContaining({
        overstyrteAndeler: [
          expect.objectContaining({
            refusjonsperioder: [expect.objectContaining({ overstyringÅrsak: 'UTMELDT' })],
          }),
        ],
      }),
    );
    expect(submitCallback.mock.calls[0][0]).not.toHaveProperty('refusjonskrav');
  });

  it('åpner bare ugyldige rader og fokuserer første felt med feil i sortert tabell', async () => {
    const submitCallback = vi.fn<FormProps['submitCallback']>().mockResolvedValue(undefined);
    const originaleRefusjonsandeler = refusjonsandelerForTreArbeidsgivere.map(andel => ({
      ...andel,
      refusjonsperioder: [andel.refusjonsperioder[0]],
    }));
    renderOverstyring({
      originaleRefusjonsandeler,
      submitCallback,
      formData: {
        erOverstyring: true,
        begrunnelse: '',
        refusjonsandeler: originaleRefusjonsandeler.map((andel, index) => ({
          ...andel,
          refusjonsperioder: [
            {
              ...andel.refusjonsperioder[0],
              refusjonPrMnd: index < 2 ? null : andel.refusjonsperioder[0].refusjonPrMnd,
            },
          ],
        })),
      },
    });

    const sortering = screen.getByRole('button', { name: 'Arbeidsgiver' });
    await userEvent.click(sortering);
    await userEvent.click(sortering);
    const øversteUgyldigeRad = screen.getByRole('row', { name: /Ostehøvel Outlet AS/ });
    await userEvent.click(screen.getByRole('button', { name: 'Bekreft og fortsett' }));

    expect(
      within(screen.getByRole('row', { name: /Brunostfabrikken/ })).getByRole('button', { name: 'Vis mindre' }),
    ).toBeVisible();
    expect(
      within(screen.getByRole('row', { name: /Nordlys Teknologi AS/ })).getByRole('button', { name: 'Vis mer' }),
    ).toBeVisible();
    const radknapp = within(øversteUgyldigeRad).getByRole('button', { name: 'Vis mindre' });
    const felt = screen.getAllByRole('textbox', { name: 'Refusjonsbeløp per måned' })[0];
    expect(document.getElementById(radknapp.getAttribute('aria-controls') ?? '')).toContainElement(felt);
    expect(felt).toHaveFocus();
    expect(screen.getByRole('textbox', { name: 'Begrunnelse' })).toHaveAttribute('aria-invalid', 'true');
    expect(submitCallback).not.toHaveBeenCalled();
  });

  it('beholder skjemafelt, ekspansjon og dokumentkobling til riktig andel etter sortering', async () => {
    const original = refusjonsandelerForTreArbeidsgivere[0];
    const åpneDokument = vi.fn<FormProps['åpneDokument']>();
    const submitCallback = vi.fn<FormProps['submitCallback']>().mockResolvedValue(undefined);
    renderOverstyring({
      åpneDokument,
      submitCallback,
      originaleRefusjonsandeler: [
        {
          ...original,
          kilde: 'SAKSBEHANDLER',
          journalpostId: '123456790',
          refusjonsperioder: [original.refusjonsperioder[1]],
        },
        { ...original, refusjonsperioder: [original.refusjonsperioder[0]] },
      ],
    });
    const rader = () =>
      screen.getAllByRole('row', { name: /Brunostfabrikken og ostehøvelproduksjonen i Nord-Norge AS/ });
    await userEvent.click(screen.getByRole('button', { name: 'Refusjon fra' }));
    expect(within(rader()[0]).getAllByRole('cell')[1]).toHaveTextContent('01.01.2025');
    await userEvent.click(within(rader()[0]).getByRole('button', { name: 'Vis mer' }));
    const beløp = within(getÅpentAndelInnhold('Brunostfabrikken og ostehøvelproduksjonen i Nord-Norge AS')).getByRole(
      'textbox',
      {
        name: 'Refusjonsbeløp per måned',
      },
    );
    await userEvent.clear(beløp);
    await userEvent.type(beløp, '43000');
    await velgÅrsaker();
    await userEvent.click(screen.getByRole('button', { name: 'Refusjon fra' }));
    expect(within(rader()[0]).getByRole('button', { name: 'Vis mer' })).toBeVisible();
    expect(within(rader()[1]).getByRole('button', { name: 'Vis mindre' })).toBeVisible();
    await userEvent.click(within(rader()[0]).getByRole('button', { name: 'Vis mer' }));
    await userEvent.click(
      within(getÅpentAndelInnhold('Brunostfabrikken og ostehøvelproduksjonen i Nord-Norge AS', 0)).getByRole('button', {
        name: 'Åpne inntektsmelding',
      }),
    );
    expect(åpneDokument).toHaveBeenLastCalledWith('123456790', '222222222');
    await userEvent.click(
      within(getÅpentAndelInnhold('Brunostfabrikken og ostehøvelproduksjonen i Nord-Norge AS', 1)).getByRole('button', {
        name: 'Åpne inntektsmelding',
      }),
    );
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

  it('viser bekreftede perioder og beløp under redigering og etter submit frem til nye props mottas', async () => {
    const original = refusjonsandelerForTreArbeidsgivere[0];
    const submitCallback = vi.fn<FormProps['submitCallback']>().mockResolvedValue(undefined);
    const props: RefusjonsandelDto = {
      ...original,
      refusjonsperioder: [original.refusjonsperioder[0]],
    };
    const { rerender } = renderOverstyring({ originaleRefusjonsandeler: [props], submitCallback });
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
        originaleRefusjonsandeler={[
          {
            ...props,
            refusjonsperioder: [
              { ...props.refusjonsperioder[0], tom: '2025-01-31', refusjonPrMnd: 49000 },
              { ...props.refusjonsperioder[0], fom: '2025-02-01', refusjonPrMnd: 0 },
            ],
          },
        ]}
        dokumenter={dokumenter}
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

  it('beholder DTO-strukturen i skjemadata og sorterer periodene innenfor hver andel', () => {
    const setFormData = vi.fn<FormProps['setFormData']>();
    const andel = refusjonsandelerForTreArbeidsgivere[0];
    const refusjonsandeler: RefusjonsandelDto[] = [
      {
        ...andel,
        refusjonsperioder: [andel.refusjonsperioder[1], andel.refusjonsperioder[0]],
      },
    ];
    const { unmount } = renderForm({ originaleRefusjonsandeler: refusjonsandeler, setFormData });

    unmount();

    expect(setFormData).toHaveBeenCalledWith({
      erOverstyring: false,
      begrunnelse: '',
      refusjonsandeler: [
        {
          ...andel,
          refusjonsperioder: [
            { ...andel.refusjonsperioder[0], opprinneligFom: andel.refusjonsperioder[0].fom },
            {
              ...andel.refusjonsperioder[1],
              opprinneligFom: andel.refusjonsperioder[1].fom,
            },
          ],
        },
      ],
    } satisfies OverstyrRefusjonFormValues);
    expect(refusjonsandeler[0].refusjonsperioder[0].fom).toBe('2025-04-01');
  });

  it('samler periodene i én rad per andel uten å åpne aksjonspunktvurderinger', async () => {
    renderForm();

    const tabell = within(await screen.findByRole('table'));
    const brunostRad = tabell.getByRole('row', { name: /Brunostfabrikken og ostehøvelproduksjonen i Nord-Norge AS/ });
    expect(
      tabell.getAllByRole('row', { name: /Brunostfabrikken og ostehøvelproduksjonen i Nord-Norge AS/ }),
    ).toHaveLength(1);
    expect(tabell.getAllByRole('row', { name: /Ostehøvel Outlet AS/ })).toHaveLength(1);
    expect(tabell.getAllByRole('row', { name: /Nordlys Teknologi AS/ })).toHaveLength(1);

    const celler = within(brunostRad).getAllByRole('cell');
    expect(celler).toHaveLength(6);
    expect(celler[0].textContent).toBe('Brunostfabrikken og ostehøvelproduksjonen i Nord-Norge AS (999999999)');
    expect(screen.getAllByText('Brunostfabrikken og ostehøvelproduksjonen i Nord-Norge AS (999999999)')).toHaveLength(
      2,
    );
    expect(celler[1]).toHaveTextContent('01.01.2025 - 31.03.2025');
    expect(celler[1]).toHaveTextContent('01.04.2025 - 30.06.2025');
    expect(celler[2].textContent).toMatch(/42\s000.*37\s500/);
    expect(celler[3].textContent).toBe('20.12.2024');
    expect(tabell.getByRole('columnheader', { name: 'Sendt inn' })).toBeInTheDocument();
    expect(tabell.queryByRole('columnheader', { name: 'Utfall' })).not.toBeInTheDocument();
    expect(tabell.queryByText('Overstyrt')).not.toBeInTheDocument();
    expect(screen.queryByRole('radio')).not.toBeInTheDocument();
    expect(screen.queryByTitle('Utfall mangler')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Vis mindre' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Bekreft og fortsett' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Overstyr' })).toBeEnabled();
  });

  it.each([false, true])('markerer overstyrte rader: %s', async erOverstyrt => {
    renderForm({
      originaleRefusjonsandeler: [
        {
          ...refusjonsandelerForTreArbeidsgivere[0],
          ...(erOverstyrt ? { kilde: 'SAKSBEHANDLER' as const } : {}),
        },
        ...refusjonsandelerForTreArbeidsgivere.slice(1),
      ],
    });
    const tabell = within(await screen.findByRole('table'));
    expect(tabell.queryAllByText('Overstyrt')).toHaveLength(erOverstyrt ? 1 : 0);
  });

  it.each([
    { readOnly: false, erOverstyrer: true },
    { readOnly: false, erOverstyrer: false },
    { readOnly: true, erOverstyrer: true },
  ] satisfies Pick<FormProps, 'readOnly' | 'erOverstyrer'>[])(
    'viser fristavslag og låste detaljer før overstyring: $readOnly / $erOverstyrer',
    async props => {
      renderForm({ ...props, originaleRefusjonsandeler: [refusjonsandelMedFristAvslag] });

      const rad = within(
        screen.getByRole('row', { name: /Brunostfabrikken og ostehøvelproduksjonen i Nord-Norge AS/ }),
      );
      expect(rad.getByText('Etter frist')).toBeVisible();
      await userEvent.click(rad.getByRole('button', { name: 'Vis mer' }));
      const periode = within(
        within(getÅpentAndelInnhold('Brunostfabrikken og ostehøvelproduksjonen i Nord-Norge AS')).getByRole('region', {
          name: 'Periode 1',
        }),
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
    },
  );

  it.each(['AVSLÅTT', 'INNVILGET', 'REDUSERT', undefined] as const)(
    'viser avslått-tag basert på refusjonUtfall i skjemakonteksten: %s',
    async refusjonUtfall => {
      const andel = refusjonsandelerForTreArbeidsgivere[0];
      renderForm({
        originaleRefusjonsandeler: [
          {
            ...andel,
            refusjonsperioder: [{ ...andel.refusjonsperioder[0], refusjonUtfall: 'INNVILGET' }],
          },
        ],
        formData: {
          erOverstyring: false,
          begrunnelse: '',
          refusjonsandeler: [
            {
              ...andel,
              refusjonsperioder: [{ ...andel.refusjonsperioder[0], refusjonUtfall }],
            },
          ],
        },
      });

      await userEvent.click(screen.getByRole('button', { name: 'Vis mer' }));

      const periode = within(screen.getByRole('region', { name: 'Periode 1' }));
      expect(!!periode.queryByText('Avslått periode')).toBe(refusjonUtfall === 'AVSLÅTT');
    },
  );

  it('låser fristavslag og første innvilgede startdato, men lar innvilgede perioder endres og deles', async () => {
    const submitCallback = vi.fn<FormProps['submitCallback']>().mockResolvedValue(undefined);
    renderForm({ originaleRefusjonsandeler: [refusjonsandelMedFristAvslag], submitCallback });
    await userEvent.click(screen.getByRole('button', { name: 'Overstyr' }));

    const innhold = within(getÅpentAndelInnhold('Brunostfabrikken og ostehøvelproduksjonen i Nord-Norge AS'));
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
      {
        fom: '2025-01-01',
        tom: '2025-03-31',
        refusjonPrMnd: 0,
        refusjonUtfall: 'AVSLÅTT',
        overstyringÅrsak: undefined,
      },
      {
        fom: '2025-04-01',
        tom: '2025-04-30',
        refusjonPrMnd: 35000,
        refusjonUtfall: 'INNVILGET',
        overstyringÅrsak: 'UTMELDT',
      },
      {
        fom: '2025-05-01',
        tom: '2025-06-30',
        refusjonPrMnd: 10000,
        refusjonUtfall: 'INNVILGET',
        overstyringÅrsak: 'UTMELDT',
      },
    ] satisfies OverstyrtPeriode[]);
  });

  it('låser hele avslåtte kravet uten overstyringsårsak', async () => {
    renderForm({
      originaleRefusjonsandeler: [
        {
          ...refusjonsandelMedFristAvslag,
          refusjonsperioder: refusjonsandelMedFristAvslag.refusjonsperioder.map(periode => ({
            ...periode,
            refusjonUtfall: 'AVSLÅTT',
          })),
        },
      ],
    });
    await userEvent.click(screen.getByRole('button', { name: 'Overstyr' }));

    const innhold = within(getÅpentAndelInnhold('Brunostfabrikken og ostehøvelproduksjonen i Nord-Norge AS'));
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
      renderForm({ originaleRefusjonsandeler: [refusjonsandel] });
      await userEvent.click(screen.getByRole('button', { name: 'Overstyr' }));
      await userEvent.click(screen.getByRole('button', { name: 'Legg til periode' }));

      const nyPeriode = () =>
        within(
          within(getÅpentAndelInnhold('Brunostfabrikken og ostehøvelproduksjonen i Nord-Norge AS')).getByRole(
            'region',
            { name: 'Periode 3' },
          ),
        );
      await userEvent.type(nyPeriode().getByRole('textbox', { name: 'Periode fra og med' }), dato);
      await userEvent.type(nyPeriode().getByRole('textbox', { name: 'Refusjonsbeløp per måned' }), '10000');
      expect(nyPeriode().getByRole('button', { name: 'Fjern periode 3' })).toBeEnabled();

      const rad = within(
        screen.getByRole('row', { name: /Brunostfabrikken og ostehøvelproduksjonen i Nord-Norge AS/ }),
      );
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
    renderForm({ originaleRefusjonsandeler: [refusjonsandelerForTreArbeidsgivere[0]] });
    await userEvent.click(screen.getByRole('button', { name: 'Overstyr' }));
    const periode = () =>
      within(
        within(getÅpentAndelInnhold('Brunostfabrikken og ostehøvelproduksjonen i Nord-Norge AS')).getByRole('region', {
          name: 'Periode 2',
        }),
      );
    const startdato = periode().getByRole('textbox', { name: 'Periode fra og med' });
    await userEvent.clear(startdato);
    await userEvent.type(startdato, '01.01.2025');

    const rad = within(screen.getByRole('row', { name: /Brunostfabrikken og ostehøvelproduksjonen i Nord-Norge AS/ }));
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
      endre: perioder => [{ ...perioder[0], overstyringÅrsak: 'UTMELDT' }, perioder[1]],
    },
  ] satisfies {
    endring: string;
    endre: (perioder: RefusjonPeriode[]) => RefusjonPeriode[];
  }[])('stopper $endring fra mellomlagrede skjemadata, også ved direkte innsending', async ({ endre }) => {
    const submitCallback = vi.fn<FormProps['submitCallback']>().mockResolvedValue(undefined);
    renderForm({
      originaleRefusjonsandeler: [refusjonsandelMedFristAvslag],
      submitCallback,
      formData: {
        erOverstyring: true,
        begrunnelse: 'Endret refusjon',
        refusjonsandeler: [
          {
            ...refusjonsandelMedFristAvslag,
            refusjonsperioder: endre(refusjonsandelMedFristAvslag.refusjonsperioder),
          },
        ],
      },
    });
    await userEvent.click(screen.getByRole('button', { name: 'Vis mer' }));
    expect(
      within(getÅpentAndelInnhold('Brunostfabrikken og ostehøvelproduksjonen i Nord-Norge AS')).getByRole('alert'),
    ).toHaveTextContent(
      'Perioder som er avslått fordi refusjonskravet ble sendt inn etter fristen, kan ikke endres, deles opp eller slettes.',
    );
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
      const submitCallback = vi.fn<FormProps['submitCallback']>().mockResolvedValue(undefined);
      renderForm({ aksjonspunkt, submitCallback });
      if (!harVærtOverstyrt) {
        await userEvent.click(screen.getByRole('button', { name: 'Overstyr' }));
      }
      const rad = within(
        screen.getByRole('row', { name: /Brunostfabrikken og ostehøvelproduksjonen i Nord-Norge AS/ }),
      );
      expect(screen.queryByRole('button', { name: 'Overstyr' })).not.toBeInTheDocument();
      expect(screen.queryAllByRole('button', { name: 'Avbryt overstyring' })).toHaveLength(harVærtOverstyrt ? 0 : 1);
      if (harVærtOverstyrt) {
        await userEvent.click(rad.getByRole('button', { name: 'Vis mer' }));
      }
      const begrunnelse = screen.getByRole('textbox', { name: 'Begrunnelse' });
      await userEvent.clear(begrunnelse);
      await userEvent.type(begrunnelse, 'Overstyrt');
      expect(
        within(getÅpentAndelInnhold('Brunostfabrikken og ostehøvelproduksjonen i Nord-Norge AS')).getAllByRole(
          'textbox',
          { name: 'Periode fra og med' },
        ),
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
  ] satisfies (Pick<RefusjonsandelDto, 'arbeidsforholdId'> & { forventetTittel: string })[])(
    'bruker aktør-id som arbeidsgiverident med tittelen "$forventetTittel"',
    async ({ arbeidsforholdId, forventetTittel }) => {
      const submitCallback = vi.fn<FormProps['submitCallback']>().mockResolvedValue(undefined);
      renderOverstyring({
        submitCallback,
        originaleRefusjonsandeler: [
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
    const submitCallback = vi.fn<FormProps['submitCallback']>().mockResolvedValue(undefined);
    const andel: RefusjonsandelDto = {
      ...refusjonsandelerForTreArbeidsgivere[0],
      arbeidsforholdId: 'arbeidsgiver-1',
      refusjonsperioder: [refusjonsandelerForTreArbeidsgivere[0].refusjonsperioder[0]],
    };
    renderOverstyring({ submitCallback, originaleRefusjonsandeler: [andel] });

    const rad = screen.getByRole('row', { name: /Brunostfabrikken og ostehøvelproduksjonen i Nord-Norge AS/ });
    const arbeidsgiverTittel = 'Brunostfabrikken og ostehøvelproduksjonen i Nord-Norge AS (999999999)...er-1';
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
    const submitCallback = vi.fn<FormProps['submitCallback']>().mockResolvedValue(undefined);
    const andel = refusjonsandelerForTreArbeidsgivere[0];
    const refusjonsandeler = ['arbeidsgiver-1', 'arbeidsgiver-2'].map<RefusjonsandelDto>(arbeidsforholdId => ({
      ...andel,
      arbeidsforholdId,
      refusjonsperioder: [andel.refusjonsperioder[0]],
    }));
    renderOverstyring({ submitCallback, originaleRefusjonsandeler: refusjonsandeler });

    expect(
      screen.getAllByRole('row', { name: /Brunostfabrikken og ostehøvelproduksjonen i Nord-Norge AS/ }),
    ).toHaveLength(2);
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
  ] satisfies Pick<RefusjonsandelDto, 'arbeidsgiverIdent' | 'arbeidsforholdId'>[])(
    'gjenbruker mellomlagrede beløp for riktig ident og ID: $arbeidsgiverIdent / $arbeidsforholdId',
    async andreArbeidsgiver => {
      const andel = refusjonsandelerForTreArbeidsgivere[0];
      const refusjonsandeler: RefusjonsandelDto[] = [
        { ...andel, arbeidsforholdId: 'arbeidsgiver-1', refusjonsperioder: [andel.refusjonsperioder[0]] },
        { ...andel, ...andreArbeidsgiver, refusjonsperioder: [andel.refusjonsperioder[0]] },
      ];
      renderOverstyring({
        originaleRefusjonsandeler: refusjonsandeler,
        formData: {
          erOverstyring: true,
          begrunnelse: 'Mellomlagret overstyring',
          refusjonsandeler: refusjonsandeler.map((original, index) => ({
            ...original,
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
      originaleRefusjonsandeler: [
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
    const andreRad = screen.getAllByRole('row', {
      name: /Brunostfabrikken og ostehøvelproduksjonen i Nord-Norge AS/,
    })[1];
    const åpneKnapp = within(andreRad).getByRole('button', { name: 'Vis mer' });
    await userEvent.click(åpneKnapp);
    const innhold = within(getÅpentAndelInnhold('Brunostfabrikken og ostehøvelproduksjonen i Nord-Norge AS', 1));
    await userEvent.click(innhold.getByRole('button', { name: 'Legg til periode' }));
    const dato = innhold.getByRole('textbox', { name: 'Periode fra og med' });
    await userEvent.type(dato, '15.01.2025');
    await userEvent.type(innhold.getAllByRole('textbox', { name: 'Refusjonsbeløp per måned' })[1], '0');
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
      const submitCallback = vi.fn<FormProps['submitCallback']>().mockResolvedValue(undefined);
      const andel: RefusjonsandelDto = { ...refusjonsandelerForTreArbeidsgivere[0], arbeidsforholdId };
      renderOverstyring({
        submitCallback,
        originaleRefusjonsandeler: [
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
          refusjonsperioder: [
            expect.objectContaining({
              fom: '2025-02-01',
              tom: '2025-02-28',
              refusjonPrMnd: 10000,
            }),
          ],
        },
        {
          arbeidsgiverIdent: andel.arbeidsgiverIdent,
          ...(arbeidsforholdId ? { arbeidsforholdId } : {}),
          kilde: 'INNTEKTSMELDING',
          refusjonsperioder: [
            expect.objectContaining({
              fom: '2025-01-01',
              tom: '2025-01-31',
              refusjonPrMnd: 42000,
            }),
          ],
        },
      ] satisfies OverstyrtAndel[]);
    },
  );

  it.each([
    { fom: '2025-02-01', tom: '2025-02-28' },
    { fom: '2025-03-31', tom: '2025-03-31' },
  ] satisfies Pick<RefusjonsperiodeDto, 'fom' | 'tom'>[])(
    'stopper innsending og åpner lukkede rader med overlappende krav fra ulike kilder: $fom',
    async periode => {
      const submitCallback = vi.fn<FormProps['submitCallback']>().mockResolvedValue(undefined);
      const andel = refusjonsandelerForTreArbeidsgivere[0];
      renderOverstyring({
        submitCallback,
        originaleRefusjonsandeler: [
          { ...andel, refusjonsperioder: [andel.refusjonsperioder[0]] },
          {
            ...andel,
            kilde: 'SAKSBEHANDLER',
            refusjonsperioder: [{ ...andel.refusjonsperioder[0], ...periode, refusjonPrMnd: 10000 }],
          },
          refusjonsandelerForTreArbeidsgivere[2],
        ],
      });
      await userEvent.type(screen.getByRole('textbox', { name: 'Begrunnelse' }), 'Overstyrt');

      expect(screen.getByRole('alert')).toHaveTextContent(
        'Refusjonskrav fra ulike kilder overlapper for samme arbeidsgiver.',
      );
      const sortering = screen.getByRole('button', { name: 'Refusjon fra' });
      await userEvent.click(sortering);
      await userEvent.click(sortering);
      const rader = screen.getAllByRole('row', { name: /Brunostfabrikken/ });
      expect(rader[0]).toHaveTextContent('10 000 kr');
      expect(within(rader[0]).getByRole('button', { name: 'Vis mer' })).toBeVisible();
      expect(within(rader[1]).getByRole('button', { name: 'Vis mer' })).toBeVisible();

      await submitForm();

      expect(submitCallback).not.toHaveBeenCalled();
      expect(within(rader[0]).getByRole('button', { name: 'Vis mindre' })).toHaveFocus();
      expect(within(rader[1]).getByRole('button', { name: 'Vis mindre' })).toBeVisible();
      expect(
        within(screen.getByRole('row', { name: /Nordlys Teknologi AS/ })).getByRole('button', { name: 'Vis mer' }),
      ).toBeVisible();
    },
  );

  it.each([
    { navn: 'beløp', endring: { refusjonPrMnd: 50000 }, forventetKilde: 'SAKSBEHANDLER' },
    { navn: 'startdato', endring: { fom: '2025-01-02' }, forventetKilde: 'SAKSBEHANDLER' },
    { navn: 'sluttdato', endring: { tom: '2025-02-28' }, forventetKilde: 'SAKSBEHANDLER' },
    { navn: 'årsak', endring: { overstyringÅrsak: 'UTMELDT' }, forventetKilde: 'SAKSBEHANDLER' },
    { navn: 'uendret beløp som tekst', endring: { refusjonPrMnd: '42000' }, forventetKilde: 'INNTEKTSMELDING' },
  ] satisfies {
    navn: string;
    endring: Partial<RefusjonPeriode>;
    forventetKilde: RefusjonKilde;
  }[])(
    'utleder kilde ved $navn og beholder original kilde på uendrede andeler',
    async ({ endring, forventetKilde }) => {
      const submitCallback = vi.fn<FormProps['submitCallback']>().mockResolvedValue(undefined);
      const refusjonsandeler: RefusjonsandelDto[] = [
        {
          ...refusjonsandelerForTreArbeidsgivere[0],
          refusjonsperioder: [refusjonsandelerForTreArbeidsgivere[0].refusjonsperioder[0]],
        },
        refusjonsandelerForTreArbeidsgivere[1],
        { ...refusjonsandelerForTreArbeidsgivere[2], kilde: 'SAKSBEHANDLER' },
      ];
      renderOverstyring({
        submitCallback,
        originaleRefusjonsandeler: refusjonsandeler,
        formData: {
          erOverstyring: true,
          begrunnelse: 'Overstyrt',
          refusjonsandeler: refusjonsandeler.map((andel, index) => ({
            ...andel,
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
      expect(submitCallback.mock.calls[0][0].overstyrteAndeler.map(({ kilde }) => kilde)).toEqual([
        forventetKilde,
        'INNTEKTSMELDING',
        'SAKSBEHANDLER',
      ]);
      expect(refusjonsandeler[0].kilde).toBe('INNTEKTSMELDING');
    },
  );

  it('sender saksbehandler som kilde når en periode fjernes uten å endre de gjenværende periodene', async () => {
    const submitCallback = vi.fn<FormProps['submitCallback']>().mockResolvedValue(undefined);
    const andel = refusjonsandelerForTreArbeidsgivere[0];
    renderOverstyring({
      submitCallback,
      originaleRefusjonsandeler: [andel],
      formData: {
        erOverstyring: true,
        begrunnelse: 'Siste periode er fjernet',
        refusjonsandeler: [
          {
            ...andel,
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
        refusjonsperioder: [
          expect.objectContaining({
            fom: '2025-01-01',
            tom: '2025-03-31',
            refusjonPrMnd: 42000,
          }),
        ],
      }),
    );
  });

  it.each(['IKKE_INNENFOR_FRIST', 'UTMELDT', 'ALLEREDE_DIREKTE_UTBETALT'] satisfies RefusjonUtfallÅrsak[])(
    'forhåndsutfyller mottatt overstyringsårsak %s og sender den ved beløpsendring',
    async overstyringÅrsak => {
      const submitCallback = vi.fn<FormProps['submitCallback']>().mockResolvedValue(undefined);
      const setFormData = vi.fn<FormProps['setFormData']>();
      const andel = refusjonsandelerForTreArbeidsgivere[0];
      const { unmount } = renderOverstyring({
        submitCallback,
        setFormData,
        originaleRefusjonsandeler: [
          { ...andel, refusjonsperioder: [{ ...andel.refusjonsperioder[0], overstyringÅrsak }] },
        ],
      });
      await userEvent.click(screen.getByRole('button', { name: 'Vis mer' }));
      const innhold = within(getÅpentAndelInnhold('Brunostfabrikken og ostehøvelproduksjonen i Nord-Norge AS'));
      expect(innhold.getByRole('combobox', { name: 'Årsak til overstyring' })).toHaveValue(overstyringÅrsak);
      const beløp = innhold.getByRole('textbox', { name: 'Refusjonsbeløp per måned' });
      await userEvent.clear(beløp);
      await userEvent.type(beløp, '50000');
      expect(innhold.getByRole('combobox', { name: 'Årsak til overstyring' })).toHaveValue(overstyringÅrsak);
      await userEvent.type(screen.getByRole('textbox', { name: 'Begrunnelse' }), 'Overstyrt');
      await waitFor(() => expect(screen.getByRole('button', { name: 'Bekreft og fortsett' })).toBeEnabled());
      await userEvent.click(screen.getByRole('button', { name: 'Bekreft og fortsett' }));

      await waitFor(() => expect(submitCallback).toHaveBeenCalledTimes(1));
      expect(submitCallback.mock.calls[0][0].overstyrteAndeler[0].refusjonsperioder[0]).toEqual(
        expect.objectContaining({ refusjonPrMnd: 50000, overstyringÅrsak }),
      );
      unmount();
      expect(setFormData.mock.calls[0][0].refusjonsandeler[0].refusjonsperioder[0].overstyringÅrsak).toBe(
        overstyringÅrsak,
      );
    },
  );

  it.each([
    { readOnly: true, erOverstyrer: true },
    { readOnly: false, erOverstyrer: false },
    { readOnly: true, erOverstyrer: false },
  ] satisfies Pick<FormProps, 'readOnly' | 'erOverstyrer'>[])(
    'hindrer redigering og innsending uten tilgang: $readOnly / $erOverstyrer',
    async props => {
      const submitCallback = vi.fn<FormProps['submitCallback']>().mockResolvedValue(undefined);
      const andel = refusjonsandelerForTreArbeidsgivere[0];
      renderOverstyring({
        ...props,
        submitCallback,
        aksjonspunkt: [{ kode: 'OVERSTYR_REFUSJONSKRAV', status: 'UTFO', begrunnelse: 'Tidligere overstyrt refusjon' }],
        originaleRefusjonsandeler: [
          {
            ...andel,
            refusjonsperioder: [{ ...andel.refusjonsperioder[0], refusjonUtfall: 'AVSLÅTT' }],
          },
        ],
      });
      await userEvent.click(screen.getByRole('button', { name: 'Vis mer' }));
      const innhold = getÅpentAndelInnhold('Brunostfabrikken og ostehøvelproduksjonen i Nord-Norge AS');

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
    },
  );

  it('viser tidligere overstyring med utført aksjonspunkt uten overstyringsrolle', async () => {
    const submitCallback = vi.fn<FormProps['submitCallback']>().mockResolvedValue(undefined);
    renderForm({
      aksjonspunkt: [{ kode: 'OVERSTYR_REFUSJONSKRAV', status: 'UTFO' }],
      erOverstyrer: false,
      submitCallback,
      originaleRefusjonsandeler: [{ ...refusjonsandelerForTreArbeidsgivere[0], kilde: 'SAKSBEHANDLER' }],
    });
    expect(
      within(screen.getByRole('row', { name: /Brunostfabrikken og ostehøvelproduksjonen i Nord-Norge AS/ })).getByText(
        'Overstyrt',
      ),
    ).toBeVisible();
    await userEvent.click(screen.getByRole('button', { name: 'Vis mer' }));
    const innhold = within(getÅpentAndelInnhold('Brunostfabrikken og ostehøvelproduksjonen i Nord-Norge AS'));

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
    const setFormData = vi.fn<FormProps['setFormData']>();
    const { unmount } = renderOverstyring({ setFormData });
    await userEvent.type(screen.getByRole('textbox', { name: 'Begrunnelse' }), 'Mellomlagret overstyring');
    await userEvent.click(screen.getByRole('button', { name: 'Vis mer' }));
    const innhold = within(getÅpentAndelInnhold('Brunostfabrikken og ostehøvelproduksjonen i Nord-Norge AS'));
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
    expect(within(screen.getByRole('table')).getByText('999999999')).toBeVisible();
    expect(screen.getByRole('heading', { name: '999999999' })).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Overstyr' })).not.toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Begrunnelse' })).toHaveValue('Mellomlagret overstyring');
    expect(screen.queryByRole('button', { name: 'Avbryt overstyring' })).not.toBeInTheDocument();
    expect(getTidslinjePerioder()).toHaveLength(1);
    await userEvent.click(getTidslinjePerioder()[0]);
    expect(
      within(getÅpentAndelInnhold('999999999'))
        .getAllByRole('textbox', { name: 'Refusjonsbeløp per måned' })
        .map(felt => (felt as HTMLInputElement).value),
    ).toEqual(['50000', '0']);
    expect(
      within(getÅpentAndelInnhold('999999999')).getAllByRole('combobox', {
        name: 'Årsak til overstyring',
      })[0],
    ).toHaveValue('UTMELDT');
    await waitFor(() => expect(screen.getByRole('button', { name: 'Bekreft og fortsett' })).toBeEnabled());
  });

  it('avbryter alle endringer og lar overstyring aktiveres på nytt', async () => {
    renderOverstyring({ aksjonspunkt: [] });
    await userEvent.click(screen.getByRole('button', { name: 'Overstyr' }));
    expect(screen.getByRole('button', { name: 'Avbryt overstyring' })).toBeVisible();
    const innhold = getÅpentAndelInnhold('Brunostfabrikken og ostehøvelproduksjonen i Nord-Norge AS');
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
      within(getÅpentAndelInnhold('Brunostfabrikken og ostehøvelproduksjonen i Nord-Norge AS')).getByRole('button', {
        name: 'Legg til periode',
      }),
    );
    await userEvent.clear(screen.getByRole('textbox', { name: 'Begrunnelse' }));
    await userEvent.type(screen.getByRole('textbox', { name: 'Begrunnelse' }), 'Endret begrunnelse');
    await userEvent.click(screen.getByRole('button', { name: 'Avbryt overstyring' }));

    expect(screen.queryByRole('button', { name: 'Bekreft og fortsett' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Overstyr' })).toBeEnabled();
    expect(getTidslinjePerioder()).toHaveLength(1);
    await expectTidslinjePeriode(0, '01.01.2025 - 31.03.2025');
    expect(screen.queryByTitle('Endret av saksbehandler')).not.toBeInTheDocument();
    expect(within(screen.getByRole('table')).queryByText('Overstyrt')).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Overstyr' }));

    const gjenåpnet = getÅpentAndelInnhold('Brunostfabrikken og ostehøvelproduksjonen i Nord-Norge AS');
    expect(within(gjenåpnet).queryByRole('textbox', { name: 'Periode fra og med' })).not.toBeInTheDocument();
    expect(within(gjenåpnet).getByText('01.01.2025')).toBeInTheDocument();
    expect(within(gjenåpnet).getByRole('textbox', { name: 'Refusjonsbeløp per måned' })).toHaveValue('42000');
    expect(within(gjenåpnet).queryByRole('combobox')).not.toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Begrunnelse' })).toHaveValue('');
    await userEvent.type(screen.getByRole('textbox', { name: 'Begrunnelse' }), 'Ny begrunnelse');
    await waitFor(() => expect(screen.getByRole('button', { name: 'Bekreft og fortsett' })).toBeEnabled());
  });

  it.each([
    { readOnly: false, erOverstyrer: true },
    { readOnly: false, erOverstyrer: false },
    { readOnly: true, erOverstyrer: true },
  ] satisfies Pick<FormProps, 'readOnly' | 'erOverstyrer'>[])(
    'åpner riktig rad fra tidslinjen uten å aktivere overstyring: $readOnly / $erOverstyrer',
    async props => {
      const submitCallback = vi.fn<FormProps['submitCallback']>().mockResolvedValue(undefined);
      renderForm({
        ...props,
        submitCallback,
        originaleRefusjonsandeler: refusjonsandelerForTreArbeidsgivere.toReversed(),
      });
      await userEvent.click(screen.getByRole('button', { name: 'Arbeidsgiver' }));
      await userEvent.click(getTidslinjePerioder()[3]);

      const innhold = within(getÅpentAndelInnhold('Nordlys Teknologi AS'));
      expect(innhold.getByText('28000')).toBeVisible();
      expect(innhold.queryByRole('textbox')).not.toBeInTheDocument();
      expect(innhold.queryByRole('button', { name: 'Legg til periode' })).not.toBeInTheDocument();
      expect(
        within(
          screen.getByRole('row', { name: /Brunostfabrikken og ostehøvelproduksjonen i Nord-Norge AS/ }),
        ).getByRole('button', { name: 'Vis mer' }),
      ).toBeVisible();
      expect(screen.queryByRole('button', { name: 'Avbryt overstyring' })).not.toBeInTheDocument();
      expect(screen.queryByRole('button', { name: 'Bekreft og fortsett' })).not.toBeInTheDocument();
      await submitForm();
      expect(submitCallback).not.toHaveBeenCalled();
    },
  );

  it('åpner riktig andel fra tidslinjen med mus og tastatur uten å lukke ved gjentatt klikk', async () => {
    renderOverstyring({
      originaleRefusjonsandeler: refusjonsandelerForTreArbeidsgivere.map(andel => ({
        ...andel,
        refusjonsperioder: andel.refusjonsperioder.map(periode => ({ ...periode, refusjonUtfall: 'INNVILGET' })),
      })),
    });
    const perioder = getTidslinjePerioder();
    const brunostRad = screen.getByRole('row', { name: /Brunostfabrikken og ostehøvelproduksjonen i Nord-Norge AS/ });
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
      originaleRefusjonsandeler: refusjonsandelerForTreArbeidsgivere.toReversed(),
      formData: {
        erOverstyring: true,
        begrunnelse: 'Mellomlagret overstyring',
        refusjonsandeler: refusjonsandelerForTreArbeidsgivere.map(andel => ({
          ...andel,
        })),
      },
    });

    await userEvent.click(getTidslinjePerioder()[3]);
    expect(
      within(getÅpentAndelInnhold('Nordlys Teknologi AS')).getByRole('textbox', {
        name: 'Refusjonsbeløp per måned',
      }),
    ).toHaveValue('28000');
    expect(
      within(screen.getByRole('row', { name: /Brunostfabrikken og ostehøvelproduksjonen i Nord-Norge AS/ })).getByRole(
        'button',
        { name: 'Vis mer' },
      ),
    ).toBeVisible();
  });

  it('sender oppdelte perioder med høyere beløp, null og valgte årsaker', async () => {
    const submitCallback = vi.fn<FormProps['submitCallback']>().mockResolvedValue(undefined);
    renderOverstyring({ submitCallback });
    await userEvent.type(screen.getByRole('textbox', { name: 'Begrunnelse' }), 'Overstyrt');
    await userEvent.click(screen.getByRole('button', { name: 'Vis mer' }));
    const innhold = within(getÅpentAndelInnhold('Brunostfabrikken og ostehøvelproduksjonen i Nord-Norge AS'));
    const beløp = innhold.getByRole('textbox', { name: 'Refusjonsbeløp per måned' });
    await userEvent.clear(beløp);
    await userEvent.type(beløp, '50000');
    await userEvent.selectOptions(
      innhold.getByRole('combobox', { name: 'Årsak til overstyring' }),
      'IKKE_INNENFOR_FRIST',
    );

    await userEvent.click(innhold.getByRole('button', { name: 'Legg til periode' }));
    const nyPeriode = within(innhold.getByRole('region', { name: 'Periode 2' }));
    await userEvent.type(nyPeriode.getByRole('textbox', { name: 'Periode fra og med' }), '01.02.2025');
    await userEvent.type(nyPeriode.getByRole('textbox', { name: 'Refusjonsbeløp per måned' }), '0');
    await userEvent.selectOptions(
      nyPeriode.getByRole('combobox', { name: 'Årsak til overstyring' }),
      'ALLEREDE_DIREKTE_UTBETALT',
    );
    await userEvent.click(screen.getByRole('button', { name: 'Bekreft og fortsett' }));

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
                refusjonUtfall: 'INNVILGET',
                overstyringÅrsak: 'IKKE_INNENFOR_FRIST',
              },
              {
                fom: '2025-02-01',
                tom: '2025-03-31',
                refusjonPrMnd: 0,
                refusjonUtfall: 'INNVILGET',
                overstyringÅrsak: 'ALLEREDE_DIREKTE_UTBETALT',
              },
            ],
          },
        ],
      } satisfies OverstyrRefusjonskravSubmitType),
    );
  });

  it('viser årsak ved endret beløp og for begge perioder ved oppdeling', async () => {
    renderOverstyring();
    await userEvent.click(screen.getByRole('button', { name: 'Vis mer' }));
    const innhold = within(getÅpentAndelInnhold('Brunostfabrikken og ostehøvelproduksjonen i Nord-Norge AS'));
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
            refusjonsperioder: [{ ...andel.refusjonsperioder[0], overstyringÅrsak: 'IKKE_INNENFOR_FRIST' }],
          },
        ],
      },
    });
    await userEvent.click(screen.getByRole('button', { name: 'Vis mer' }));
    const innhold = within(getÅpentAndelInnhold('Brunostfabrikken og ostehøvelproduksjonen i Nord-Norge AS'));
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
  ] satisfies [string, RefusjonUtfallÅrsak][])(
    'bevarer og viser valgt årsak %s når beløpet tilbakestilles',
    async (navn, overstyringÅrsak) => {
      const submitCallback = vi.fn<FormProps['submitCallback']>().mockResolvedValue(undefined);
      renderOverstyring({ submitCallback });
      await userEvent.type(screen.getByRole('textbox', { name: 'Begrunnelse' }), 'Overstyrt');
      await userEvent.click(screen.getByRole('button', { name: 'Vis mer' }));
      const innhold = within(getÅpentAndelInnhold('Brunostfabrikken og ostehøvelproduksjonen i Nord-Norge AS'));
      const beløp = innhold.getByRole('textbox', { name: 'Refusjonsbeløp per måned' });
      await userEvent.clear(beløp);
      await userEvent.type(beløp, '50000');
      await userEvent.selectOptions(innhold.getByRole('combobox', { name: 'Årsak til overstyring' }), overstyringÅrsak);
      expect(innhold.getByRole('combobox', { name: 'Årsak til overstyring' })).toHaveDisplayValue(navn);
      await userEvent.clear(beløp);
      await userEvent.type(beløp, '42000');
      expect(innhold.getByRole('combobox', { name: 'Årsak til overstyring' })).toHaveDisplayValue(navn);
      await userEvent.click(screen.getByRole('button', { name: 'Vis mindre' }));
      await userEvent.click(screen.getByRole('button', { name: 'Bekreft og fortsett' }));
      await waitFor(() => expect(submitCallback).toHaveBeenCalledTimes(1));
      expect(submitCallback.mock.calls[0][0].overstyrteAndeler[0].refusjonsperioder).toEqual([
        expect.objectContaining({ refusjonPrMnd: 42000, overstyringÅrsak }),
      ]);
    },
  );

  it.each(['2025-02-28', '2025-05-31'])('sender siste tom %s når sluttdatoen er flyttet', async tom => {
    const submitCallback = vi.fn<FormProps['submitCallback']>().mockResolvedValue(undefined);
    const andel = refusjonsandelerForTreArbeidsgivere[0];
    renderOverstyring({
      submitCallback,
      formData: {
        erOverstyring: true,
        begrunnelse: 'Overstyrt',
        refusjonsandeler: [
          {
            ...andel,
            refusjonsperioder: [{ ...andel.refusjonsperioder[0], tom, overstyringÅrsak: 'UTMELDT' }],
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
    const submitCallback = vi.fn<FormProps['submitCallback']>().mockResolvedValue(undefined);
    const andel = refusjonsandelerForTreArbeidsgivere[0];
    renderOverstyring({
      submitCallback,
      originaleRefusjonsandeler: [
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
            refusjonsperioder: [{ ...andel.refusjonsperioder[0], tom }],
          },
        ],
      },
    });

    await expectTidslinjePeriode(0, '01.01.2025 -');
    expect(getTidslinjePerioder()).toHaveLength(1);
    await userEvent.type(screen.getByRole('textbox', { name: 'Begrunnelse' }), 'Overstyrt');
    await userEvent.click(screen.getByRole('button', { name: 'Vis mer' }));
    const innhold = within(getÅpentAndelInnhold('Brunostfabrikken og ostehøvelproduksjonen i Nord-Norge AS'));
    await userEvent.click(innhold.getByRole('button', { name: 'Legg til periode' }));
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
    const submitCallback = vi.fn<FormProps['submitCallback']>().mockResolvedValue(undefined);
    renderOverstyring({ submitCallback });
    await userEvent.type(screen.getByRole('textbox', { name: 'Begrunnelse' }), 'Overstyrt');
    await userEvent.click(screen.getByRole('button', { name: 'Vis mer' }));
    await userEvent.clear(screen.getByRole('textbox', { name: 'Refusjonsbeløp per måned' }));
    await userEvent.click(screen.getByRole('button', { name: 'Vis mindre' }));
    await submitForm();
    expect(submitCallback).not.toHaveBeenCalled();
    const beløp = screen.getByRole('textbox', { name: 'Refusjonsbeløp per måned' });
    expect(beløp).toHaveFocus();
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
    const submitCallback = vi.fn<FormProps['submitCallback']>().mockResolvedValue(undefined);
    renderOverstyring({ submitCallback });
    await userEvent.type(screen.getByRole('textbox', { name: 'Begrunnelse' }), 'Overstyrt');
    await userEvent.click(screen.getByRole('button', { name: 'Vis mer' }));
    const beløp = within(getÅpentAndelInnhold('Brunostfabrikken og ostehøvelproduksjonen i Nord-Norge AS')).getByRole(
      'textbox',
      {
        name: 'Refusjonsbeløp per måned',
      },
    );
    await userEvent.clear(beløp);
    await userEvent.type(beløp, verdi);

    await userEvent.click(screen.getByRole('button', { name: 'Bekreft og fortsett' }));
    expect(await screen.findByText('Tallet kan ikke ha desimaler')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Vis mindre' }));
    await submitForm();
    expect(submitCallback).not.toHaveBeenCalled();
  });

  it('godtar maksbeløpet ved direkte innsending med lukket rad', async () => {
    const submitCallback = vi.fn<FormProps['submitCallback']>().mockResolvedValue(undefined);
    const andel = refusjonsandelerForTreArbeidsgivere[0];
    renderOverstyring({
      submitCallback,
      originaleRefusjonsandeler: [
        { ...andel, refusjonsperioder: [{ ...andel.refusjonsperioder[0], refusjonPrMnd: 178956970 }] },
      ],
    });
    await userEvent.type(screen.getByRole('textbox', { name: 'Begrunnelse' }), 'Bekrefter refusjonen');
    expect(screen.queryByRole('textbox', { name: 'Refusjonsbeløp per måned' })).not.toBeInTheDocument();

    await submitForm();
    expect(submitCallback).toHaveBeenCalledWith(
      expect.objectContaining({
        overstyrteAndeler: [
          expect.objectContaining({
            refusjonsperioder: [expect.objectContaining({ refusjonPrMnd: 178956970 })],
          }),
        ],
      }),
    );
  });

  it.each([178956971, '178956971'])('avviser beløp over maksgrensen %s uten montert beløpsfelt', async beløp => {
    const submitCallback = vi.fn<FormProps['submitCallback']>().mockResolvedValue(undefined);
    const andel = {
      ...refusjonsandelerForTreArbeidsgivere[0],
      refusjonsperioder: [
        { ...refusjonsandelerForTreArbeidsgivere[0].refusjonsperioder[0], refusjonPrMnd: Number(beløp) },
      ],
    };
    renderOverstyring({
      submitCallback,
      originaleRefusjonsandeler: [andel],
      formData: {
        erOverstyring: true,
        begrunnelse: 'Bekrefter refusjonen',
        refusjonsandeler: [{ ...andel, refusjonsperioder: [{ ...andel.refusjonsperioder[0], refusjonPrMnd: beløp }] }],
      },
    });
    expect(screen.queryByRole('textbox', { name: 'Refusjonsbeløp per måned' })).not.toBeInTheDocument();

    await submitForm();
    expect(submitCallback).not.toHaveBeenCalled();
  });

  it.each([37500.5, '37500.50'])(
    'blokkerer mellomlagrede desimalbeløp "%s" når raden er lukket',
    async refusjonPrMnd => {
      const submitCallback = vi.fn<FormProps['submitCallback']>().mockResolvedValue(undefined);
      const andel: RefusjonsandelDto = {
        ...refusjonsandelerForTreArbeidsgivere[0],
        refusjonsperioder: [refusjonsandelerForTreArbeidsgivere[0].refusjonsperioder[0]],
      };
      renderOverstyring({
        submitCallback,
        originaleRefusjonsandeler: [andel],
        formData: {
          erOverstyring: true,
          begrunnelse: 'Mellomlagret overstyring',
          refusjonsandeler: [
            {
              ...andel,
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
      const submitCallback = vi.fn<FormProps['submitCallback']>().mockResolvedValue(undefined);
      renderOverstyring({ submitCallback });
      await userEvent.type(screen.getByRole('textbox', { name: 'Begrunnelse' }), 'Overstyrt');
      await userEvent.click(screen.getByRole('button', { name: 'Vis mer' }));
      const beløp = within(getÅpentAndelInnhold('Brunostfabrikken og ostehøvelproduksjonen i Nord-Norge AS')).getByRole(
        'textbox',
        {
          name: 'Refusjonsbeløp per måned',
        },
      );
      await userEvent.clear(beløp);
      if (verdi) {
        await userEvent.type(beløp, verdi);
      }

      const celler = within(
        screen.getByRole('row', { name: /Brunostfabrikken og ostehøvelproduksjonen i Nord-Norge AS/ }),
      ).getAllByRole('cell');
      expect(celler[1]).toBeEmptyDOMElement();
      expect(celler[2]).toBeEmptyDOMElement();
      expect(celler[3].textContent).toBe('20.12.2024');
      expect(screen.queryAllByRole('listitem')).toHaveLength(1);
      expect(beløp).toHaveValue(verdi);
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
    const innhold = within(getÅpentAndelInnhold('Brunostfabrikken og ostehøvelproduksjonen i Nord-Norge AS'));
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
    const submitCallback = vi.fn<FormProps['submitCallback']>().mockResolvedValue(undefined);
    renderOverstyring({ submitCallback });
    await userEvent.type(screen.getByRole('textbox', { name: 'Begrunnelse' }), 'Overstyrt');
    await userEvent.click(screen.getByRole('button', { name: 'Vis mer' }));
    const innhold = within(getÅpentAndelInnhold('Brunostfabrikken og ostehøvelproduksjonen i Nord-Norge AS'));
    await userEvent.click(innhold.getByRole('button', { name: 'Legg til periode' }));
    const dato = innhold.getByRole('textbox', { name: 'Periode fra og med' });
    await userEvent.type(innhold.getAllByRole('textbox', { name: 'Refusjonsbeløp per måned' })[1], '0');
    await velgÅrsaker();

    for (const verdi of ['', '01.02.', '32.02.2025', '31.12.2024', '01.04.2025']) {
      await userEvent.clear(dato);
      if (verdi) {
        await userEvent.type(dato, verdi);
      }
      expect(getTidslinjePerioder()).toHaveLength(1);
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

  it.each([undefined, 'REDUSERT'] satisfies RefusjonsperiodeDto['refusjonUtfall'][])(
    'setter INNVILGET på nye perioder uten å endre opprinnelig utfall %s',
    async refusjonUtfall => {
      const submitCallback = vi.fn<FormProps['submitCallback']>().mockResolvedValue(undefined);
      const setFormData = vi.fn<FormProps['setFormData']>();
      const original = refusjonsandelerForTreArbeidsgivere[0];
      const andel: RefusjonsandelDto = {
        ...original,
        refusjonsperioder: [{ ...original.refusjonsperioder[0], refusjonUtfall }],
      };
      const { unmount } = renderOverstyring({ originaleRefusjonsandeler: [andel], submitCallback, setFormData });
      await userEvent.click(screen.getByRole('button', { name: 'Vis mer' }));
      await userEvent.click(screen.getByRole('button', { name: 'Legg til periode' }));
      await userEvent.type(screen.getByRole('textbox', { name: 'Periode fra og med' }), '01.02.2025');
      await userEvent.type(screen.getAllByRole('textbox', { name: 'Refusjonsbeløp per måned' })[1], '1000');
      await velgÅrsaker();
      await userEvent.type(screen.getByRole('textbox', { name: 'Begrunnelse' }), 'Ny refusjonsperiode');
      await userEvent.click(screen.getByRole('button', { name: 'Bekreft og fortsett' }));

      await waitFor(() => expect(submitCallback).toHaveBeenCalledTimes(1));
      expect(submitCallback.mock.calls[0][0].overstyrteAndeler[0].refusjonsperioder).toEqual([
        expect.objectContaining({ fom: '2025-01-01', refusjonUtfall }),
        expect.objectContaining({ fom: '2025-02-01', refusjonUtfall: 'INNVILGET' }),
      ]);
      unmount();
      expect(setFormData.mock.calls[0][0].refusjonsandeler[0].refusjonsperioder[1].refusjonUtfall).toBe('INNVILGET');
    },
  );

  it.each([undefined, 'INNVILGET', 'AVSLÅTT', 'REDUSERT'] satisfies RefusjonsperiodeDto['refusjonUtfall'][])(
    'bevarer utfallet %s ved innsending av uendrede perioder og mellomlagring',
    async refusjonUtfall => {
      const submitCallback = vi.fn<FormProps['submitCallback']>().mockResolvedValue(undefined);
      const setFormData = vi.fn<FormProps['setFormData']>();
      const original = refusjonsandelerForTreArbeidsgivere[0];
      const andel: RefusjonsandelDto = {
        ...original,
        refusjonsperioder: [{ ...original.refusjonsperioder[0], refusjonUtfall }],
      };
      const { unmount } = renderOverstyring({
        originaleRefusjonsandeler: [andel],
        submitCallback,
        setFormData,
        formData: {
          erOverstyring: true,
          begrunnelse: 'Overstyrt',
          refusjonsandeler: [
            {
              ...andel,
              refusjonsperioder: [{ ...andel.refusjonsperioder[0], refusjonUtfall }],
            },
          ],
        },
      });

      await userEvent.click(screen.getByRole('button', { name: 'Bekreft og fortsett' }));
      await waitFor(() => expect(submitCallback).toHaveBeenCalledTimes(1));
      expect(submitCallback.mock.calls[0][0].overstyrteAndeler[0].refusjonsperioder[0]).toHaveProperty(
        'refusjonUtfall',
        refusjonUtfall,
      );
      unmount();
      expect(setFormData.mock.calls[0][0].refusjonsandeler[0].refusjonsperioder[0].refusjonUtfall).toBe(refusjonUtfall);
    },
  );

  it.each(['INNVILGET', 'REDUSERT'] satisfies RefusjonsperiodeDto['refusjonUtfall'][])(
    'bevarer utfallet %s når beløpet overstyres',
    async refusjonUtfall => {
      const submitCallback = vi.fn<FormProps['submitCallback']>().mockResolvedValue(undefined);
      const original = refusjonsandelerForTreArbeidsgivere[0];
      renderOverstyring({
        submitCallback,
        originaleRefusjonsandeler: [
          {
            ...original,
            refusjonsperioder: [{ ...original.refusjonsperioder[0], refusjonUtfall }],
          },
        ],
      });

      await userEvent.click(screen.getByRole('button', { name: 'Vis mer' }));
      const beløp = within(getÅpentAndelInnhold('Brunostfabrikken og ostehøvelproduksjonen i Nord-Norge AS')).getByRole(
        'textbox',
        {
          name: 'Refusjonsbeløp per måned',
        },
      );
      await userEvent.clear(beløp);
      await userEvent.type(beløp, '500');
      await velgÅrsaker();
      await userEvent.type(screen.getByRole('textbox', { name: 'Begrunnelse' }), 'Endret refusjonsbeløp');
      await userEvent.click(screen.getByRole('button', { name: 'Bekreft og fortsett' }));
      await waitFor(() => expect(submitCallback).toHaveBeenCalledTimes(1));
      expect(submitCallback.mock.calls[0][0].overstyrteAndeler[0].refusjonsperioder).toEqual([
        expect.objectContaining({ refusjonPrMnd: 500, refusjonUtfall, overstyringÅrsak: 'UTMELDT' }),
      ]);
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
  ] satisfies { perioder: Pick<RefusjonsperiodeDto, 'fom' | 'tom'>[]; forventetMelding: string }[])(
    'viser opprinnelige perioder i feilmeldingen ved ugyldig oppdeling: $perioder',
    async ({ perioder, forventetMelding }) => {
      const andel = refusjonsandelerForTreArbeidsgivere[0];
      renderOverstyring({
        originaleRefusjonsandeler: [
          {
            ...andel,
            refusjonsperioder: perioder.map(periode => ({ ...andel.refusjonsperioder[0], ...periode })),
          },
        ],
      });
      await userEvent.click(screen.getByRole('button', { name: 'Vis mer' }));
      const innhold = within(getÅpentAndelInnhold('Brunostfabrikken og ostehøvelproduksjonen i Nord-Norge AS'));
      expect(innhold.queryByRole('alert')).not.toBeInTheDocument();

      await userEvent.click(innhold.getByRole('button', { name: 'Legg til periode' }));
      expect(innhold.getByRole('alert')).toHaveTextContent(forventetMelding);

      await userEvent.click(innhold.getByRole('button', { name: `Fjern periode ${perioder.length + 1}` }));
      expect(innhold.queryByRole('alert')).not.toBeInTheDocument();
    },
  );

  it('låser første startdato og stopper ugyldige perioder og beløp, også når raden lukkes', async () => {
    const submitCallback = vi.fn<FormProps['submitCallback']>().mockResolvedValue(undefined);
    renderOverstyring({ submitCallback });
    await userEvent.type(screen.getByRole('textbox', { name: 'Begrunnelse' }), 'Overstyrt');
    await userEvent.click(screen.getByRole('button', { name: 'Vis mer' }));
    const innhold = getÅpentAndelInnhold('Brunostfabrikken og ostehøvelproduksjonen i Nord-Norge AS');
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
    await velgÅrsaker();
    await submitForm();
    expect(await within(innhold).findByRole('alert')).toHaveTextContent(
      'Periodene kan ikke starte før opprinnelig fra-dato og må være uten hull eller overlapp. Opprinnelige perioder: 01.01.2025 - 31.03.2025.',
    );
    expect(screen.getByRole('button', { name: 'Vis mindre' })).toHaveFocus();
    await userEvent.click(screen.getByRole('button', { name: 'Vis mindre' }));
    await submitForm();
    expect(submitCallback).not.toHaveBeenCalled();
    const gjenåpnetFom = within(innhold).getByRole('textbox', { name: 'Periode fra og med' });
    await userEvent.clear(gjenåpnetFom);
    await userEvent.type(gjenåpnetFom, '01.02.2025');
    const beløp = within(innhold).getAllByRole('textbox', { name: 'Refusjonsbeløp per måned' })[0];
    await userEvent.clear(beløp);
    await userEvent.type(beløp, '-1');
    await velgÅrsaker();
    await submitForm();
    expect(await within(innhold).findByText('Feltet kan kun inneholde tall')).toBeVisible();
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
    const submitCallback = vi.fn<FormProps['submitCallback']>().mockResolvedValue(undefined);
    const andel = refusjonsandelerForTreArbeidsgivere[0];
    renderOverstyring({
      submitCallback,
      originaleRefusjonsandeler: [
        {
          ...andel,
          refusjonsperioder: [
            { ...andel.refusjonsperioder[0], refusjonUtfall: 'INNVILGET' },
            { ...andel.refusjonsperioder[1], refusjonUtfall: 'INNVILGET' },
          ],
        },
      ],
    });
    await userEvent.click(screen.getByRole('button', { name: 'Vis mer' }));
    const innhold = getÅpentAndelInnhold('Brunostfabrikken og ostehøvelproduksjonen i Nord-Norge AS');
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
    const submitCallback = vi.fn<FormProps['submitCallback']>().mockResolvedValue(undefined);
    const andel = refusjonsandelerForTreArbeidsgivere[0];
    renderOverstyring({
      submitCallback,
      originaleRefusjonsandeler: [
        {
          ...andel,
          refusjonsperioder: [andel.refusjonsperioder[0], { ...andel.refusjonsperioder[1], tom }],
        },
      ],
    });
    await userEvent.click(screen.getByRole('button', { name: 'Vis mer' }));
    await userEvent.click(
      within(getÅpentAndelInnhold('Brunostfabrikken og ostehøvelproduksjonen i Nord-Norge AS')).getByRole('button', {
        name: 'Fjern periode 2',
      }),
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
    const submitCallback = vi.fn<FormProps['submitCallback']>().mockResolvedValue(undefined);
    const andel = refusjonsandelerForTreArbeidsgivere[0];
    renderOverstyring({
      submitCallback,
      originaleRefusjonsandeler: [andel],
      formData: {
        erOverstyring: true,
        begrunnelse: 'Periodene er slått sammen',
        refusjonsandeler: [
          {
            ...andel,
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
      within(getÅpentAndelInnhold('Brunostfabrikken og ostehøvelproduksjonen i Nord-Norge AS')).getByRole('button', {
        name: 'Fjern periode 2',
      }),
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
    const submitCallback = vi.fn<FormProps['submitCallback']>().mockResolvedValue(undefined);
    const andel = refusjonsandelerForTreArbeidsgivere[0];
    const refusjonsandeler: RefusjonsandelDto[] = [
      { ...andel, refusjonsperioder: andel.refusjonsperioder.toReversed() },
    ];
    renderOverstyring({ submitCallback, originaleRefusjonsandeler: refusjonsandeler });
    await userEvent.click(screen.getByRole('button', { name: 'Vis mer' }));
    const innhold = within(getÅpentAndelInnhold('Brunostfabrikken og ostehøvelproduksjonen i Nord-Norge AS'));
    await userEvent.click(innhold.getByRole('button', { name: 'Legg til periode' }));
    await userEvent.type(innhold.getAllByRole('textbox', { name: 'Periode fra og med' })[1], '01.05.2025');
    await userEvent.type(innhold.getAllByRole('textbox', { name: 'Refusjonsbeløp per måned' })[2], '10000');
    await velgÅrsaker();
    await userEvent.type(screen.getByRole('textbox', { name: 'Begrunnelse' }), 'Ny periode');
    await userEvent.click(screen.getByRole('button', { name: 'Bekreft og fortsett' }));

    await waitFor(() => expect(submitCallback).toHaveBeenCalledTimes(1));
    expect(submitCallback.mock.calls[0][0].overstyrteAndeler[0].refusjonsperioder.at(-1)).toEqual(
      expect.objectContaining({
        fom: '2025-05-01',
        tom: '2025-06-30',
        refusjonPrMnd: 10000,
      }),
    );
    expect(refusjonsandeler[0].refusjonsperioder[0].fom).toBe('2025-04-01');
  });

  it.each([
    { tom: '2025-02-28', fom: '01.02.2025' },
    { tom: '2025-05-31', fom: '01.02.2025' },
    { tom: '2025-05-31', fom: '01.04.2025' },
    { tom: undefined, fom: '01.04.2025' },
  ] satisfies Pick<RefusjonPeriode, 'fom' | 'tom'>[])(
    'beholder gjeldende slutt $tom ved ny delperiode fra $fom',
    async ({ tom, fom }) => {
      const submitCallback = vi.fn<FormProps['submitCallback']>().mockResolvedValue(undefined);
      const andel = refusjonsandelerForTreArbeidsgivere[0];
      renderOverstyring({
        submitCallback,
        formData: {
          erOverstyring: true,
          begrunnelse: 'Mellomlagret overstyring',
          refusjonsandeler: [
            {
              ...andel,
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
    },
  );

  it('beholder kronologisk siste slutt ved append fra en usortert mellomlagret feltliste', async () => {
    const submitCallback = vi.fn<FormProps['submitCallback']>().mockResolvedValue(undefined);
    const andel = refusjonsandelerForTreArbeidsgivere[0];
    renderOverstyring({
      submitCallback,
      originaleRefusjonsandeler: [andel],
      formData: {
        erOverstyring: true,
        begrunnelse: 'Mellomlagret oppdeling',
        refusjonsandeler: [
          {
            ...andel,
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

describe('RefusjonskravForm med bare opphør', () => {
  const andel: RefusjonsandelDto = {
    ...refusjonsandelerForTreArbeidsgivere[0],
    refusjonsperioder: [
      { fom: '2025-01-01', tom: '2025-03-31', refusjonPrMnd: 20000, refusjonUtfall: 'INNVILGET' },
      { fom: '2025-04-01', tom: '2025-06-30', refusjonPrMnd: 10000, refusjonUtfall: 'REDUSERT' },
    ],
  };
  const gyldigePerioder: RefusjonPeriode[] = [
    { ...andel.refusjonsperioder[0], opprinneligFom: '2025-01-01' },
    { ...andel.refusjonsperioder[1], opprinneligFom: '2025-04-01', overstyringÅrsak: 'UTMELDT' },
    {
      opprinneligFom: '',
      fom: '2025-05-01',
      tom: TIDENES_ENDE,
      refusjonPrMnd: 0,
      refusjonUtfall: 'INNVILGET',
      overstyringÅrsak: 'UTMELDT',
    },
  ];

  it('venter med feltfeil til innsending og lar feil rettes fortløpende', async () => {
    const submitCallback = vi.fn<FormProps['submitCallback']>().mockResolvedValue(undefined);
    renderOverstyring({ kunOpphørAvRefusjon: true, originaleRefusjonsandeler: [andel], submitCallback });
    await userEvent.click(screen.getByRole('button', { name: 'Vis mer' }));
    await userEvent.click(screen.getByRole('button', { name: 'Opphør refusjon' }));
    const dato = screen.getByRole('textbox', { name: 'Opphørsdato' });
    const årsak = screen.getByRole('combobox', { name: 'Årsak til overstyring' });

    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Bekreft og fortsett' })).toBeEnabled();
    await userEvent.click(dato);
    await userEvent.click(screen.getByRole('button', { name: 'Åpne datovelger' }));
    expect(await screen.findByRole('dialog')).toBeVisible();
    expect(dato).not.toHaveAttribute('aria-invalid', 'true');
    await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'onsdag 2' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    await waitFor(() => expect(screen.getByRole('button', { name: 'Åpne datovelger' })).toHaveFocus());
    expect(dato).not.toHaveAttribute('aria-invalid', 'true');
    await userEvent.clear(dato);
    await userEvent.type(dato, '02.07.2025');
    expect(dato).not.toHaveAttribute('aria-invalid', 'true');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    await userEvent.tab();
    expect(dato).not.toHaveAttribute('aria-invalid', 'true');
    await userEvent.tab();
    expect(dato).not.toHaveAttribute('aria-invalid', 'true');
    expect(årsak).not.toHaveAttribute('aria-invalid', 'true');

    await userEvent.click(årsak);
    await userEvent.tab();
    expect(årsak).not.toHaveAttribute('aria-invalid', 'true');
    await userEvent.click(screen.getByRole('button', { name: 'Bekreft og fortsett' }));
    expect(await screen.findByText(/Velg en opphørsdato innenfor perioden/)).toBeVisible();
    expect(dato).toHaveAttribute('aria-invalid', 'true');
    await waitFor(() => expect(årsak).toHaveAttribute('aria-invalid', 'true'));
    expect(submitCallback).not.toHaveBeenCalled();
    await userEvent.clear(dato);
    await userEvent.type(dato, '01.05.2025');
    await waitFor(() => expect(dato).not.toHaveAttribute('aria-invalid', 'true'));
    await userEvent.selectOptions(årsak, 'UTMELDT');
    await waitFor(() => expect(årsak).not.toHaveAttribute('aria-invalid', 'true'));
    await userEvent.type(screen.getByRole('textbox', { name: 'Begrunnelse' }), 'Opphører refusjon');
    await waitFor(() => expect(screen.getByRole('button', { name: 'Bekreft og fortsett' })).toBeEnabled());
    await userEvent.click(screen.getByRole('button', { name: 'Bekreft og fortsett' }));
    await waitFor(() => expect(submitCallback).toHaveBeenCalledTimes(1));

    await userEvent.click(screen.getByRole('button', { name: 'Fjern periode 3' }));
    await userEvent.click(screen.getByRole('button', { name: 'Opphør refusjon' }));
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Opphørsdato' })).not.toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByRole('combobox', { name: 'Årsak til overstyring' })).not.toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByRole('button', { name: 'Bekreft og fortsett' })).toBeEnabled();
  });

  it('viser opphørsfeil etter innsending med lukket rad og lar feltene rettes før ny innsending', async () => {
    const submitCallback = vi.fn<FormProps['submitCallback']>().mockResolvedValue(undefined);
    renderOverstyring({ kunOpphørAvRefusjon: true, originaleRefusjonsandeler: [andel], submitCallback });
    await userEvent.type(screen.getByRole('textbox', { name: 'Begrunnelse' }), 'Opphører refusjon');
    await userEvent.click(screen.getByRole('button', { name: 'Vis mer' }));
    await userEvent.click(screen.getByRole('button', { name: 'Opphør refusjon' }));
    await userEvent.click(screen.getByRole('button', { name: 'Vis mindre' }));
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Bekreft og fortsett' }));
    expect(submitCallback).not.toHaveBeenCalled();
    expect(await screen.findByRole('alert')).toHaveTextContent('Velg en gyldig opphørsdato og årsak.');

    const opphørsdato = screen.getByRole('textbox', { name: 'Opphørsdato' });
    expect(opphørsdato).toHaveFocus();
    await userEvent.type(opphørsdato, '01.05.2025');
    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Årsak til overstyring' }), 'UTMELDT');
    await waitFor(() => expect(screen.queryByRole('alert')).not.toBeInTheDocument());
    await userEvent.click(screen.getByRole('button', { name: 'Vis mindre' }));
    await userEvent.click(screen.getByRole('button', { name: 'Bekreft og fortsett' }));
    await waitFor(() => expect(submitCallback).toHaveBeenCalledTimes(1));
  });

  it('låser eksisterende felt og sender ett løpende opphør med felles årsak uten å endre andre andeler', async () => {
    const submitCallback = vi.fn<FormProps['submitCallback']>().mockResolvedValue(undefined);
    const annenAndel = refusjonsandelerForTreArbeidsgivere[1];
    renderOverstyring({
      kunOpphørAvRefusjon: true,
      originaleRefusjonsandeler: [andel, annenAndel],
      submitCallback,
    });
    await userEvent.click(screen.getAllByRole('button', { name: 'Vis mer' })[0]);
    expect(screen.queryByRole('textbox', { name: 'Refusjonsbeløp per måned' })).not.toBeInTheDocument();
    expect(screen.queryByRole('textbox', { name: 'Periode fra og med' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Fjern periode/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Legg til periode' })).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Opphør refusjon' }));
    expect(screen.queryByRole('button', { name: 'Opphør refusjon' })).not.toBeInTheDocument();
    expect(screen.queryByText('Periode til og med')).not.toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: /Fjern periode/ })).toHaveLength(1);
    await userEvent.type(screen.getByRole('textbox', { name: 'Opphørsdato' }), '01.05.2025');
    expect(screen.getAllByRole('combobox', { name: 'Årsak til overstyring' })).toHaveLength(1);
    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Årsak til overstyring' }), 'UTMELDT');
    await userEvent.type(screen.getByRole('textbox', { name: 'Begrunnelse' }), 'Opphører refusjon');
    await waitFor(() => expect(screen.getByRole('button', { name: 'Bekreft og fortsett' })).toBeEnabled());
    await userEvent.click(screen.getByRole('button', { name: 'Bekreft og fortsett' }));

    await waitFor(() => expect(submitCallback).toHaveBeenCalledTimes(1));
    expect(submitCallback.mock.calls[0][0]).toEqual({
      '@type': 'OVERSTYR_REFUSJONSKRAV',
      kode: 'OVERSTYR_REFUSJONSKRAV',
      begrunnelse: 'Opphører refusjon',
      overstyrteAndeler: [
        {
          arbeidsgiverIdent: andel.arbeidsgiverIdent,
          kilde: 'SAKSBEHANDLER',
          refusjonsperioder: [
            andel.refusjonsperioder[0],
            { ...andel.refusjonsperioder[1], tom: '2025-04-30', overstyringÅrsak: 'UTMELDT' },
            {
              fom: '2025-05-01',
              tom: TIDENES_ENDE,
              refusjonPrMnd: 0,
              refusjonUtfall: 'INNVILGET',
              overstyringÅrsak: 'UTMELDT',
            },
          ],
        },
        {
          arbeidsgiverIdent: annenAndel.arbeidsgiverIdent,
          kilde: annenAndel.kilde,
          refusjonsperioder: annenAndel.refusjonsperioder,
        },
      ],
    });
  });

  it('legger til nytt opphør etter sletting av et tidligere opphør og sender inn ny dato og årsak', async () => {
    const submitCallback = vi.fn<FormProps['submitCallback']>().mockResolvedValue(undefined);
    const original: RefusjonsandelDto = {
      ...andel,
      kilde: 'SAKSBEHANDLER',
      refusjonsperioder: [
        andel.refusjonsperioder[0],
        { ...andel.refusjonsperioder[1], overstyringÅrsak: 'UTMELDT' },
        {
          fom: '2025-07-01',
          tom: TIDENES_ENDE,
          refusjonPrMnd: 0,
          refusjonUtfall: 'INNVILGET',
          overstyringÅrsak: 'UTMELDT',
        },
      ],
    };
    renderOverstyring({ kunOpphørAvRefusjon: true, originaleRefusjonsandeler: [original], submitCallback });
    await userEvent.click(screen.getByRole('button', { name: 'Vis mer' }));
    await userEvent.click(screen.getByRole('button', { name: 'Fjern periode 3' }));
    await userEvent.click(screen.getByRole('button', { name: 'Opphør refusjon' }));
    expect(screen.queryByRole('button', { name: 'Opphør refusjon' })).not.toBeInTheDocument();
    await userEvent.type(screen.getByRole('textbox', { name: 'Begrunnelse' }), 'Flytter opphøret');
    await userEvent.click(screen.getByRole('button', { name: 'Bekreft og fortsett' }));
    expect(submitCallback).not.toHaveBeenCalled();
    await userEvent.type(screen.getByRole('textbox', { name: 'Opphørsdato' }), '01.08.2025');
    await userEvent.selectOptions(
      screen.getByRole('combobox', { name: 'Årsak til overstyring' }),
      'ALLEREDE_DIREKTE_UTBETALT',
    );
    await userEvent.click(screen.getByRole('button', { name: 'Bekreft og fortsett' }));

    await waitFor(() => expect(submitCallback).toHaveBeenCalledTimes(1));
    expect(submitCallback.mock.calls[0][0].overstyrteAndeler[0].refusjonsperioder).toEqual([
      andel.refusjonsperioder[0],
      { ...andel.refusjonsperioder[1], tom: '2025-07-31', overstyringÅrsak: 'ALLEREDE_DIREKTE_UTBETALT' },
      {
        fom: '2025-08-01',
        tom: TIDENES_ENDE,
        refusjonPrMnd: 0,
        refusjonUtfall: 'INNVILGET',
        overstyringÅrsak: 'ALLEREDE_DIREKTE_UTBETALT',
      },
    ]);
  });

  it('beholder opprinnelig årsak ved opphør etter siste sluttdato og gjenoppretter den når opphøret fjernes', async () => {
    const setFormData = vi.fn<FormProps['setFormData']>();
    const original: RefusjonsandelDto = {
      ...andel,
      refusjonsperioder: andel.refusjonsperioder.map(periode => ({
        ...periode,
        overstyringÅrsak: 'ALLEREDE_DIREKTE_UTBETALT',
      })),
    };
    const { unmount } = renderOverstyring({
      kunOpphørAvRefusjon: true,
      originaleRefusjonsandeler: [original],
      setFormData,
    });
    await userEvent.click(screen.getByRole('button', { name: 'Vis mer' }));
    await userEvent.click(screen.getByRole('button', { name: 'Opphør refusjon' }));
    const dato = screen.getByRole('textbox', { name: 'Opphørsdato' });
    await userEvent.type(dato, '01.05.2025');
    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Årsak til overstyring' }), 'UTMELDT');
    await userEvent.clear(dato);
    await userEvent.type(dato, '01.07.2025');
    expect(screen.getAllByText('Allerede utbetalt direkte')).toHaveLength(3);
    await userEvent.click(screen.getByRole('button', { name: 'Fjern periode 3' }));
    expect(screen.queryByRole('textbox', { name: 'Opphørsdato' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Opphør refusjon' })).toBeInTheDocument();
    unmount();
    expect(setFormData.mock.calls[0][0].refusjonsandeler[0].refusjonsperioder).toEqual(
      original.refusjonsperioder.map(periode => ({ ...periode, opprinneligFom: periode.fom })),
    );
  });

  it.each([{ refusjonPrMnd: 0 }, { refusjonUtfall: 'AVSLÅTT' }] satisfies Partial<RefusjonsperiodeDto>[])(
    'låser andelen når siste periode er %j',
    async endring => {
      renderOverstyring({
        kunOpphørAvRefusjon: true,
        originaleRefusjonsandeler: [
          {
            ...andel,
            refusjonsperioder: [{ ...andel.refusjonsperioder[1], ...endring }, andel.refusjonsperioder[0]],
          },
        ],
      });
      await userEvent.click(screen.getByRole('button', { name: 'Vis mer' }));
      expect(screen.queryByRole('button', { name: 'Opphør refusjon' })).not.toBeInTheDocument();
      expect(screen.queryByRole('button', { name: 'Legg til periode' })).not.toBeInTheDocument();
      expect(screen.queryByRole('textbox', { name: 'Refusjonsbeløp per måned' })).not.toBeInTheDocument();
      expect(screen.getByText(/Du kan ikke opphøre refusjonen/)).toBeVisible();
      expect(screen.queryByText('Periode til og med')).not.toBeInTheDocument();
    },
  );

  it('mellomlagrer og gjenopptar opphøret med samme dato og felles årsak', async () => {
    const setFormData = vi.fn<FormProps['setFormData']>();
    const props: Partial<FormProps> = {
      kunOpphørAvRefusjon: true,
      originaleRefusjonsandeler: [andel],
      setFormData,
    };
    const { unmount } = renderOverstyring(props);
    await userEvent.click(screen.getByRole('button', { name: 'Vis mer' }));
    await userEvent.click(screen.getByRole('button', { name: 'Opphør refusjon' }));
    await userEvent.type(screen.getByRole('textbox', { name: 'Opphørsdato' }), '01.05.2025');
    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Årsak til overstyring' }), 'UTMELDT');
    await userEvent.type(screen.getByRole('textbox', { name: 'Begrunnelse' }), 'Opphører refusjon');
    unmount();
    const submitCallback = vi.fn<FormProps['submitCallback']>().mockResolvedValue(undefined);
    renderOverstyring({ ...props, formData: setFormData.mock.calls[0][0], submitCallback });
    await userEvent.click(screen.getByRole('button', { name: 'Vis mer' }));
    expect(screen.getByRole('textbox', { name: 'Opphørsdato' })).toHaveValue('01.05.2025');
    expect(screen.getByRole('combobox', { name: 'Årsak til overstyring' })).toHaveValue('UTMELDT');
    expect(screen.queryByRole('button', { name: 'Opphør refusjon' })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Bekreft og fortsett' }));
    await waitFor(() => expect(submitCallback).toHaveBeenCalledTimes(1));
  });

  it('forkaster nytt opphør ved avbryt', async () => {
    renderForm({ kunOpphørAvRefusjon: true, originaleRefusjonsandeler: [andel] });
    await userEvent.click(screen.getByRole('button', { name: 'Overstyr' }));
    await userEvent.click(screen.getByRole('button', { name: 'Opphør refusjon' }));
    await userEvent.type(screen.getByRole('textbox', { name: 'Opphørsdato' }), '01.05.2025');
    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Årsak til overstyring' }), 'UTMELDT');
    await userEvent.click(screen.getByRole('button', { name: 'Avbryt overstyring' }));
    await userEvent.click(screen.getByRole('button', { name: 'Overstyr' }));
    expect(screen.queryByRole('textbox', { name: 'Opphørsdato' })).not.toBeInTheDocument();
    expect(screen.queryByRole('combobox', { name: 'Årsak til overstyring' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Opphør refusjon' })).toBeVisible();
  });

  it.each([
    { readOnly: true, erOverstyrer: true },
    { readOnly: false, erOverstyrer: false },
  ])('hindrer opphør uten tilgang: %j', async tilgang => {
    const submitCallback = vi.fn<FormProps['submitCallback']>().mockResolvedValue(undefined);
    renderOverstyring({
      ...tilgang,
      kunOpphørAvRefusjon: true,
      originaleRefusjonsandeler: [andel],
      submitCallback,
      formData: {
        erOverstyring: true,
        begrunnelse: 'Opphører refusjon',
        refusjonsandeler: [{ ...andel, refusjonsperioder: gyldigePerioder }],
      },
    });
    await userEvent.click(screen.getByRole('button', { name: 'Vis mer' }));
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Opphør refusjon' })).not.toBeInTheDocument();
    await submitForm();
    expect(submitCallback).not.toHaveBeenCalled();
  });

  it('avviser opphør som overlapper et senere krav fra en annen kilde', async () => {
    renderOverstyring({
      kunOpphørAvRefusjon: true,
      originaleRefusjonsandeler: [
        andel,
        {
          ...andel,
          kilde: 'SAKSBEHANDLER',
          refusjonsperioder: [
            { fom: '2025-07-01', tom: TIDENES_ENDE, refusjonPrMnd: 5000, refusjonUtfall: 'INNVILGET' },
          ],
        },
      ],
      formData: {
        erOverstyring: true,
        begrunnelse: 'Opphører refusjon',
        refusjonsandeler: [
          { ...andel, refusjonsperioder: gyldigePerioder },
          {
            ...andel,
            kilde: 'SAKSBEHANDLER',
            refusjonsperioder: [
              { fom: '2025-07-01', tom: TIDENES_ENDE, refusjonPrMnd: 5000, refusjonUtfall: 'INNVILGET' },
            ],
          },
        ],
      },
    });
    expect(screen.getByText(/Refusjonskrav fra ulike kilder overlapper/)).toBeVisible();
  });

  it.each([undefined, false])('beholder fri redigering når propen er %s', async kunOpphørAvRefusjon => {
    renderOverstyring({ kunOpphørAvRefusjon, originaleRefusjonsandeler: [andel] });
    await userEvent.click(screen.getByRole('button', { name: 'Vis mer' }));
    expect(screen.getAllByRole('textbox', { name: 'Refusjonsbeløp per måned' })).toHaveLength(2);
    expect(screen.getByRole('button', { name: 'Legg til periode' })).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Opphør refusjon' })).not.toBeInTheDocument();
  });
});

const renderForm = (props: Partial<ComponentProps<typeof RefusjonskravForm>> = {}) =>
  render(
    <RefusjonskravForm
      aksjonspunkt={[]}
      originaleRefusjonsandeler={refusjonsandelerForTreArbeidsgivere}
      dokumenter={dokumenter}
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
  const refusjonsandeler: RefusjonsandelDto[] = props.originaleRefusjonsandeler ?? [
    {
      ...refusjonsandelerForTreArbeidsgivere[0],
      refusjonsperioder: [
        { ...refusjonsandelerForTreArbeidsgivere[0].refusjonsperioder[0], refusjonUtfall: 'INNVILGET' },
      ],
    },
  ];
  return renderForm({
    aksjonspunkt: [{ kode: 'OVERSTYR_REFUSJONSKRAV', status: 'UTFO' }],
    arbeidsgiverOpplysningerPerId,
    ...props,
    originaleRefusjonsandeler: refusjonsandeler,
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
