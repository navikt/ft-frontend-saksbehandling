import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';

import { TIDENES_ENDE } from '@navikt/ft-utils';

import type { FaktaRefusjonIndexProps } from './FaktaRefusjonIndex';
import * as stories from './FaktaRefusjonIndex.stories';

const {
  Førstegangsoverstyring,
  TidligereOverstyring,
  TilkommetArbeidsforhold,
  FristAvslått,
  IngenRefusjonsandeler,
  OpphørAvRefusjon,
  TidligereOpphørtRefusjon,
} = stories;

const getTidslinjePerioder = () =>
  screen.getAllByRole('listitem').map(periode => within(periode).getAllByRole('button')[0]);

describe('FaktaRefusjonIndex', () => {
  it('beholder overskriften og viser tomtilstand uten tabell eller overstyring når det ikke finnes andeler', () => {
    render(<IngenRefusjonsandeler.Component />);

    expect(screen.getByRole('heading', { level: 2, name: 'Refusjonskrav' })).toBeVisible();
    expect(screen.getAllByRole('heading')).toHaveLength(1);
    expect(
      screen.getByText('Arbeidsgiver har ikke krevd refusjon. Pengene utbetales direkte til bruker.'),
    ).toBeVisible();
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
    expect(screen.queryByRole('list')).not.toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
  });

  it('viser fordelingsgrunnlagets fristavslag og innvilgede periode, og holder avslaget låst under overstyring', async () => {
    render(<FristAvslått.Component />);
    const perioder = getTidslinjePerioder();
    expect(perioder).toHaveLength(2);
    expect(perioder[0]).toHaveAttribute('data-color', 'danger');
    expect(perioder[0]).toHaveAccessibleName(/Avslått periode/);
    expect(perioder[1]).toHaveAttribute('data-color', 'success');

    await userEvent.hover(perioder[1]);
    const innvilgetPeriode = within(await screen.findByRole('dialog', {}, { timeout: 2000 }));
    expect(innvilgetPeriode.getByText('01.09.2026 -')).toBeVisible();
    expect(innvilgetPeriode.getByText(/10\s000/)).toHaveTextContent('kr');
    await userEvent.unhover(perioder[1]);

    await userEvent.click(perioder[0]);
    const rad = within(screen.getByRole('row', { name: /Ostehøvel Outlet AS/ }));
    expect(rad.getByText('Etter frist')).toBeVisible();
    expect(rad.getAllByRole('cell')[2]).toHaveTextContent('20 000 kr');

    await userEvent.click(screen.getByRole('button', { name: 'Overstyr' }));
    const innhold = within(getÅpentAndelInnhold('Ostehøvel Outlet AS'));
    const låstPeriode = within(innhold.getByRole('region', { name: 'Periode 1' }));
    expect(låstPeriode.getByText('Avslått periode')).toBeVisible();
    expect(låstPeriode.queryByRole('textbox')).not.toBeInTheDocument();
    expect(
      within(innhold.getByRole('region', { name: 'Periode 2' })).getByRole('textbox', {
        name: 'Refusjonsbeløp per måned',
      }),
    ).toHaveValue('10000');
  });

  it('viser én innsendt-dato fra dokumentet per andel, uavhengig av periodene', async () => {
    render(<Førstegangsoverstyring.Component />);

    const tabell = within(await screen.findByRole('table'));
    const brunostCeller = within(
      tabell.getByRole('row', { name: /Brunostfabrikken og ostehøvelproduksjonen i Nord-Norge AS/ }),
    ).getAllByRole('cell');
    expect(brunostCeller[3]).toHaveTextContent('20.12.2024');
    const ostehøvelCeller = within(tabell.getByRole('row', { name: /Ostehøvel Outlet AS/ })).getAllByRole('cell');
    expect(ostehøvelCeller[3]).toHaveTextContent('10.04.2025');
    const nordlysCeller = within(tabell.getByRole('row', { name: /Nordlys Teknologi AS/ })).getAllByRole('cell');
    expect(nordlysCeller[3]).toBeEmptyDOMElement();
  });

  it('viser ingen innsendt-dato når dokumentet mangler tidspunkt', async () => {
    render(
      <Førstegangsoverstyring.Component
        dokumenter={[{ journalpostId: '123456789', dokumentId: '111111111', tittel: 'Inntektsmelding' }]}
      />,
    );

    const rad = within(
      await screen.findByRole('row', { name: /Brunostfabrikken og ostehøvelproduksjonen i Nord-Norge AS/ }),
    );
    expect(rad.getAllByRole('cell')[3]).toBeEmptyDOMElement();
    await userEvent.click(rad.getByRole('button', { name: 'Vis mer' }));
    expect(
      within(getÅpentAndelInnhold('Brunostfabrikken og ostehøvelproduksjonen i Nord-Norge AS')).getByRole('button', {
        name: 'Åpne inntektsmelding',
      }),
    ).toBeVisible();
  });

  it.each([undefined, ''])('lar inntektsmeldingen åpnes når dokumentet mangler tittel: %s', async tittel => {
    const åpneDokument = vi.fn<FaktaRefusjonIndexProps['åpneDokument']>();
    render(
      <Førstegangsoverstyring.Component
        dokumenter={[{ journalpostId: '123456789', dokumentId: '111111111', tittel }]}
        åpneDokument={åpneDokument}
      />,
    );

    const rad = within(screen.getByRole('row', { name: /Brunostfabrikken og ostehøvelproduksjonen i Nord-Norge AS/ }));
    await userEvent.click(rad.getByRole('button', { name: 'Vis mer' }));
    await userEvent.click(
      within(getÅpentAndelInnhold('Brunostfabrikken og ostehøvelproduksjonen i Nord-Norge AS')).getByRole('button', {
        name: 'Åpne inntektsmelding',
      }),
    );

    expect(åpneDokument).toHaveBeenCalledWith('123456789', '111111111');
  });

  it.each([
    { index: 0, periode: '01.01.2025 - 31.03.2025', beløp: /42\s000/ },
    { index: 1, periode: '01.04.2025 -', beløp: /37\s500/ },
  ])('viser datoer og månedsbeløp ved hover på tidslinjeperiode $index', async ({ index, periode, beløp }) => {
    render(<Førstegangsoverstyring.Component />);
    await userEvent.hover(getTidslinjePerioder()[index]);

    const tooltip = within(await screen.findByRole('dialog', {}, { timeout: 2000 }));
    expect(tooltip.getByText('Periode')).toBeVisible();
    expect(tooltip.getByText(periode)).toBeVisible();
    expect(tooltip.getByText('Refusjonsbeløp per måned')).toBeVisible();
    expect(tooltip.getByText(beløp)).toHaveTextContent('kr');
    expect(tooltip.queryByText(/9999/)).not.toBeInTheDocument();
  });

  it('viser standardpanelet uten overstyringsrolle eller tidligere overstyring', async () => {
    render(<Førstegangsoverstyring.Component erOverstyrer={false} />);

    expect(await screen.findByRole('heading', { name: 'Refusjonskrav' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Overstyr' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Avbryt overstyring' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Bekreft og fortsett' })).not.toBeInTheDocument();
    expect(screen.queryByRole('textbox', { name: 'Begrunnelse' })).not.toBeInTheDocument();
  });

  it('åpner alle rader ved aktivering og lar dem lukkes enkeltvis', async () => {
    render(<Førstegangsoverstyring.Component />);

    expect(screen.getByRole('heading', { level: 2, name: 'Refusjonskrav' })).toBeInTheDocument();
    expect(screen.queryByText('Vurder refusjonskrav uten registrert utfall')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Overstyr' })).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Bekreft og fortsett' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Avbryt overstyring' })).not.toBeInTheDocument();
    expect(screen.queryByRole('textbox', { name: 'Begrunnelse' })).not.toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: 'Vis mer' })).toHaveLength(3);
    await userEvent.click(screen.getByRole('button', { name: 'Overstyr' }));
    expect(screen.getByRole('button', { name: 'Bekreft og fortsett' })).toBeEnabled();
    expect(screen.queryByRole('button', { name: 'Overstyr' })).not.toBeInTheDocument();
    expect(screen.queryByRole('radio')).not.toBeInTheDocument();
    expect(
      within(screen.getByRole('row', { name: /Brunostfabrikken og ostehøvelproduksjonen i Nord-Norge AS/ })).getByRole(
        'button',
        { name: 'Vis mindre' },
      ),
    ).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: 'Vis mindre' })).toHaveLength(3);
    expect(screen.getByRole('textbox', { name: 'Begrunnelse' })).toBeInTheDocument();
    expect(screen.getAllByRole('textbox', { name: 'Refusjonsbeløp per måned' })).toHaveLength(4);
    await userEvent.click(
      within(screen.getByRole('row', { name: /Brunostfabrikken og ostehøvelproduksjonen i Nord-Norge AS/ })).getByRole(
        'button',
        { name: 'Vis mindre' },
      ),
    );
    await userEvent.type(screen.getByRole('textbox', { name: 'Begrunnelse' }), 'Overstyrt');
    expect(screen.getAllByRole('button', { name: 'Vis mindre' })).toHaveLength(2);
    expect(
      within(screen.getByRole('row', { name: /Brunostfabrikken og ostehøvelproduksjonen i Nord-Norge AS/ })).getByRole(
        'button',
        { name: 'Vis mer' },
      ),
    ).toBeInTheDocument();
    await userEvent.click(getTidslinjePerioder()[0]);
    expect(screen.getAllByRole('button', { name: 'Vis mindre' })).toHaveLength(3);
    expect(screen.getAllByRole('textbox', { name: 'Refusjonsbeløp per måned' })).toHaveLength(4);
  });

  it('lar førstegangsoverstyring aktiveres, avbrytes og aktiveres på nytt', async () => {
    render(<Førstegangsoverstyring.Component />);

    await userEvent.click(screen.getByRole('button', { name: 'Overstyr' }));
    expect(screen.getByRole('button', { name: 'Avbryt overstyring' })).toBeVisible();
    expect(screen.getAllByRole('button', { name: 'Vis mindre' })).toHaveLength(3);
    expect(screen.queryByRole('button', { name: 'Overstyr' })).not.toBeInTheDocument();
    await userEvent.click(
      within(screen.getByRole('row', { name: /Brunostfabrikken og ostehøvelproduksjonen i Nord-Norge AS/ })).getByRole(
        'button',
        { name: 'Vis mindre' },
      ),
    );

    await userEvent.click(screen.getByRole('button', { name: 'Avbryt overstyring' }));
    expect(screen.getByRole('button', { name: 'Overstyr' })).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Avbryt overstyring' })).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Overstyr' }));
    expect(screen.getByRole('button', { name: 'Avbryt overstyring' })).toBeVisible();
    expect(screen.getAllByRole('button', { name: 'Vis mindre' })).toHaveLength(3);
  });

  it('sender førstegangsoverstyring uten aksjonspunkt og mottar utført aksjonspunkt etterpå', async () => {
    const submitCallback = vi.fn<FaktaRefusjonIndexProps['submitCallback']>().mockResolvedValue(undefined);
    const props = {
      ...stories.Førstegangsoverstyring.meta.input.args,
      ...stories.Førstegangsoverstyring.input.args,
      submitCallback,
    };
    const { rerender } = render(<Førstegangsoverstyring.Component {...props} />);

    await userEvent.click(screen.getByRole('button', { name: 'Overstyr' }));
    expect(screen.getByRole('button', { name: 'Avbryt overstyring' })).toBeInTheDocument();
    const innhold = within(
      within(getÅpentAndelInnhold('Brunostfabrikken og ostehøvelproduksjonen i Nord-Norge AS')).getByRole('region', {
        name: 'Periode 1',
      }),
    );
    const beløp = innhold.getByRole('textbox', { name: 'Refusjonsbeløp per måned' });
    await userEvent.clear(beløp);
    await userEvent.type(beløp, '50000');
    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Årsak til overstyring' }), 'UTMELDT');
    await userEvent.type(screen.getByRole('textbox', { name: 'Begrunnelse' }), 'Første overstyring');
    await userEvent.click(screen.getByRole('button', { name: 'Bekreft og fortsett' }));

    await waitFor(() => expect(submitCallback).toHaveBeenCalledTimes(1));
    expect(submitCallback).toHaveBeenCalledWith(
      expect.objectContaining({
        '@type': 'OVERSTYR_REFUSJONSKRAV',
        kode: 'OVERSTYR_REFUSJONSKRAV',
        begrunnelse: 'Første overstyring',
        overstyrteAndeler: expect.arrayContaining([
          expect.objectContaining({
            arbeidsgiverIdent: '999999999',
            refusjonsperioder: expect.arrayContaining([expect.objectContaining({ refusjonPrMnd: 50000 })]),
          }),
        ]),
      }),
    );

    rerender(
      <Førstegangsoverstyring.Component
        {...props}
        aksjonspunkt={[{ kode: 'OVERSTYR_REFUSJONSKRAV', status: 'UTFO', begrunnelse: 'Første overstyring' }]}
      />,
    );

    expect(screen.queryByRole('button', { name: 'Avbryt overstyring' })).not.toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Begrunnelse' })).toHaveValue('Første overstyring');
    expect(
      within(getÅpentAndelInnhold('Brunostfabrikken og ostehøvelproduksjonen i Nord-Norge AS')).getAllByRole(
        'textbox',
        {
          name: 'Refusjonsbeløp per måned',
        },
      )[0],
    ).toHaveValue('50000');
    await waitFor(() => expect(screen.getByRole('button', { name: 'Bekreft og fortsett' })).toBeEnabled());
  });

  it('viser oppdatert refusjonsgrunnlag når panelet åpnes på nytt etter innsending', async () => {
    const submitCallback = vi.fn<FaktaRefusjonIndexProps['submitCallback']>().mockResolvedValue(undefined);
    const props = {
      ...stories.Førstegangsoverstyring.meta.input.args,
      ...stories.Førstegangsoverstyring.input.args,
      submitCallback,
    };
    const { unmount } = render(<Førstegangsoverstyring.Component {...props} />);
    await userEvent.click(screen.getByRole('button', { name: 'Overstyr' }));
    const beløp = within(
      getÅpentAndelInnhold('Brunostfabrikken og ostehøvelproduksjonen i Nord-Norge AS'),
    ).getAllByRole('textbox', {
      name: 'Refusjonsbeløp per måned',
    })[0];
    await userEvent.clear(beløp);
    await userEvent.type(beløp, '50000');
    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Årsak til overstyring' }), 'UTMELDT');
    await userEvent.type(screen.getByRole('textbox', { name: 'Begrunnelse' }), 'Første overstyring');
    await userEvent.click(screen.getByRole('button', { name: 'Bekreft og fortsett' }));
    await waitFor(() => expect(submitCallback).toHaveBeenCalledTimes(1));

    unmount();
    render(
      <TidligereOverstyring.Component
        {...props}
        aksjonspunkt={[{ kode: 'OVERSTYR_REFUSJONSKRAV', status: 'UTFO', begrunnelse: 'Vurdert av backend' }]}
        refusjonsandeler={props.refusjonsandeler.map((andel, index) =>
          index === 0
            ? {
                ...andel,
                kilde: 'SAKSBEHANDLER',
                refusjonsperioder: andel.refusjonsperioder.map(periode => ({
                  ...periode,
                  refusjonPrMnd: 51000,
                  overstyringÅrsak: 'UTMELDT',
                })),
              }
            : andel,
        )}
      />,
    );

    const rad = within(screen.getByRole('row', { name: /Brunostfabrikken og ostehøvelproduksjonen i Nord-Norge AS/ }));
    expect(rad.getByText('Overstyrt')).toBeVisible();
    expect(getTidslinjePerioder()[0]).toHaveAttribute('data-color', 'info');
    expect(getTidslinjePerioder()[0]).toHaveAccessibleName(/Overstyrt/);
    await userEvent.hover(getTidslinjePerioder()[0]);
    expect(within(await screen.findByRole('dialog', {}, { timeout: 2000 })).getByText(/51\s000/)).toHaveTextContent(
      'kr',
    );
    await userEvent.unhover(getTidslinjePerioder()[0]);
    expect(screen.getByRole('textbox', { name: 'Begrunnelse' })).toHaveValue('Vurdert av backend');
    expect(screen.queryByRole('button', { name: 'Avbryt overstyring' })).not.toBeInTheDocument();
    await userEvent.click(rad.getByRole('button', { name: 'Vis mer' }));
    expect(
      within(getÅpentAndelInnhold('Brunostfabrikken og ostehøvelproduksjonen i Nord-Norge AS')).getAllByRole(
        'textbox',
        {
          name: 'Refusjonsbeløp per måned',
        },
      )[0],
    ).toHaveValue('51000');
  });

  const getÅpentAndelInnhold = (arbeidsgiverTittel: string) => {
    const rad = screen.getByRole('row', { name: new RegExp(arbeidsgiverTittel) });
    const innholdId = within(rad).getByRole('button', { name: 'Vis mindre' }).getAttribute('aria-controls');
    const innhold = innholdId ? document.getElementById(innholdId) : null;
    if (!innhold) {
      throw new Error(`Fant ikke radinnholdet for ${arbeidsgiverTittel}`);
    }
    return innhold;
  };

  it.each([
    { readOnly: false, erOverstyrer: false },
    { readOnly: true, erOverstyrer: true },
  ] satisfies Pick<FaktaRefusjonIndexProps, 'readOnly' | 'erOverstyrer'>[])(
    'åpner riktig inntektsmelding med mus og tastatur uten redigeringstilgang: $readOnly / $erOverstyrer',
    async props => {
      const åpneDokument = vi.fn<FaktaRefusjonIndexProps['åpneDokument']>();
      render(<TidligereOverstyring.Component {...props} åpneDokument={åpneDokument} />);

      const brunostRad = screen.getByRole('row', { name: /Brunostfabrikken og ostehøvelproduksjonen i Nord-Norge AS/ });
      const ostehøvelRad = screen.getByRole('row', { name: /Ostehøvel Outlet AS/ });
      const nordlysRad = screen.getByRole('row', { name: /Nordlys Teknologi AS/ });
      expect(screen.queryByRole('button', { name: 'Åpne inntektsmelding' })).not.toBeInTheDocument();
      for (const rad of [brunostRad, ostehøvelRad, nordlysRad]) {
        await userEvent.click(within(rad).getByRole('button', { name: 'Vis mer' }));
      }
      const brunostKnapp = within(
        getÅpentAndelInnhold('Brunostfabrikken og ostehøvelproduksjonen i Nord-Norge AS'),
      ).getByRole('button', { name: 'Åpne inntektsmelding' });
      const ostehøvelKnapp = within(getÅpentAndelInnhold('Ostehøvel Outlet AS')).getByRole('button', {
        name: 'Åpne inntektsmelding',
      });
      expect(screen.getAllByRole('button', { name: 'Åpne inntektsmelding' })).toHaveLength(2);
      expect(
        within(getÅpentAndelInnhold('Nordlys Teknologi AS')).queryByRole('button', {
          name: 'Åpne inntektsmelding',
        }),
      ).not.toBeInTheDocument();

      await userEvent.click(brunostKnapp);
      expect(åpneDokument).toHaveBeenNthCalledWith(1, '123456789', '111111111');
      expect(within(brunostRad).getByRole('button', { name: 'Vis mindre' })).toBeInTheDocument();

      await act(async () => ostehøvelKnapp.focus());
      await userEvent.keyboard('{Enter}');
      expect(åpneDokument).toHaveBeenNthCalledWith(2, '123456790', '222222222');
      expect(åpneDokument).toHaveBeenCalledTimes(2);
      expect(within(ostehøvelRad).getByRole('button', { name: 'Vis mindre' })).toBeInTheDocument();

      expect(screen.queryByRole('textbox', { name: 'Periode fra og med' })).not.toBeInTheDocument();
      expect(screen.queryByRole('textbox', { name: 'Refusjonsbeløp per måned' })).not.toBeInTheDocument();
      expect(screen.queryByRole('button', { name: 'Legg til periode' })).not.toBeInTheDocument();
      expect(screen.queryByRole('button', { name: 'Bekreft og fortsett' })).not.toBeInTheDocument();
    },
  );

  it('sender ikke inn overstyringen når saksbehandler åpner en inntektsmelding', async () => {
    const åpneDokument = vi.fn<FaktaRefusjonIndexProps['åpneDokument']>();
    const submitCallback = vi.fn<FaktaRefusjonIndexProps['submitCallback']>().mockResolvedValue(undefined);
    render(<Førstegangsoverstyring.Component åpneDokument={åpneDokument} submitCallback={submitCallback} />);
    await userEvent.click(screen.getByRole('button', { name: 'Overstyr' }));
    await userEvent.type(screen.getByRole('textbox', { name: 'Begrunnelse' }), 'Overstyrt');
    expect(screen.getByRole('button', { name: 'Bekreft og fortsett' })).toBeEnabled();

    await userEvent.click(
      within(getÅpentAndelInnhold('Brunostfabrikken og ostehøvelproduksjonen i Nord-Norge AS')).getByRole('button', {
        name: 'Åpne inntektsmelding',
      }),
    );
    expect(åpneDokument).toHaveBeenCalledWith('123456789', '111111111');
    expect(submitCallback).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Bekreft og fortsett' })).toBeEnabled();
  });

  it.each([
    { dokumenter: [] },
    { dokumenter: [{ journalpostId: 'ukjent-journalpost', dokumentId: '444444444', tittel: 'Inntektsmelding' }] },
  ] satisfies Pick<FaktaRefusjonIndexProps, 'dokumenter'>[])(
    'viser ingen dokumentknapp uten samsvarende journalpost: $dokumenter',
    async ({ dokumenter }) => {
      const åpneDokument = vi.fn<FaktaRefusjonIndexProps['åpneDokument']>();
      render(<Førstegangsoverstyring.Component dokumenter={dokumenter} åpneDokument={åpneDokument} />);

      expect(
        await screen.findByRole('row', { name: /Brunostfabrikken og ostehøvelproduksjonen i Nord-Norge AS/ }),
      ).toBeInTheDocument();
      await userEvent.click(
        within(
          screen.getByRole('row', { name: /Brunostfabrikken og ostehøvelproduksjonen i Nord-Norge AS/ }),
        ).getByRole('button', { name: 'Vis mer' }),
      );
      expect(screen.queryByRole('button', { name: 'Åpne inntektsmelding' })).not.toBeInTheDocument();
      expect(åpneDokument).not.toHaveBeenCalled();
    },
  );
  it('viser tilkommet-merknad i tabell bare for den nye andelen', async () => {
    render(<TilkommetArbeidsforhold.Component />);

    expect(within(screen.getByRole('row', { name: /Ostehøvel Outlet AS/ })).getByText('Tilkommet')).toBeVisible();
    expect(
      within(screen.getByRole('row', { name: /Brunostfabrikken og/ })).queryByText('Tilkommet'),
    ).not.toBeInTheDocument();
    expect(getTidslinjePerioder()).toHaveLength(3);
  });

  it('viser hele lange arbeidsgivernavn', async () => {
    render(<TilkommetArbeidsforhold.Component />);
    await userEvent.hover(screen.getByRole('heading', { level: 3, name: /Brunostfabrikken og ostehøvelproduksjonen/ }));

    expect(await screen.findByRole('tooltip')).toHaveTextContent(
      'Brunostfabrikken og ostehøvelproduksjonen i Nord-Norge AS (999999999)',
    );
  });

  it('sender inn opphør og lar andelen med siste periode på 0 kr være låst og uendret', async () => {
    const submitCallback = vi.fn<FaktaRefusjonIndexProps['submitCallback']>().mockResolvedValue(undefined);
    render(<OpphørAvRefusjon.Component submitCallback={submitCallback} />);
    await userEvent.click(screen.getByRole('button', { name: 'Overstyr' }));
    expect(screen.getAllByRole('button', { name: 'Opphør refusjon' })).toHaveLength(1);
    expect(screen.queryByRole('button', { name: 'Legg til periode' })).not.toBeInTheDocument();
    expect(screen.queryByRole('textbox', { name: 'Refusjonsbeløp per måned' })).not.toBeInTheDocument();

    const inntektsmeldtOpphør = within(getÅpentAndelInnhold('Nordlys Teknologi AS'));
    expect(inntektsmeldtOpphør.getByRole('region', { name: 'Periode 2' })).toBeVisible();
    expect(inntektsmeldtOpphør.queryByRole('button', { name: 'Opphør refusjon' })).not.toBeInTheDocument();
    expect(inntektsmeldtOpphør.queryByRole('button', { name: /Fjern periode/ })).not.toBeInTheDocument();
    expect(inntektsmeldtOpphør.queryByRole('textbox')).not.toBeInTheDocument();
    expect(inntektsmeldtOpphør.queryByRole('combobox')).not.toBeInTheDocument();

    const innhold = within(getÅpentAndelInnhold('Brunostfabrikken og ostehøvelproduksjonen i Nord-Norge AS'));
    await userEvent.click(innhold.getByRole('button', { name: 'Opphør refusjon' }));
    await userEvent.type(innhold.getByRole('textbox', { name: 'Opphørsdato' }), '01.05.2025');
    await userEvent.selectOptions(innhold.getByRole('combobox', { name: 'Årsak til overstyring' }), 'UTMELDT');
    await userEvent.type(screen.getByRole('textbox', { name: 'Begrunnelse' }), 'Opphører refusjon');
    await userEvent.click(screen.getByRole('button', { name: 'Bekreft og fortsett' }));

    await waitFor(() => expect(submitCallback).toHaveBeenCalledTimes(1));
    const [førsteAndel, annenAndel] = OpphørAvRefusjon.input.args.refusjonsandeler;
    expect(submitCallback.mock.calls[0][0]).toMatchObject({
      '@type': 'OVERSTYR_REFUSJONSKRAV',
      kode: 'OVERSTYR_REFUSJONSKRAV',
      begrunnelse: 'Opphører refusjon',
      overstyrteAndeler: [
        {
          arbeidsgiverIdent: førsteAndel.arbeidsgiverIdent,
          kilde: 'SAKSBEHANDLER',
          refusjonsperioder: [
            førsteAndel.refusjonsperioder[0],
            {
              ...førsteAndel.refusjonsperioder[1],
              tom: '2025-04-30',
              overstyringÅrsak: 'UTMELDT',
            },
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

  it('fjerner et tidligere innsendt opphør og sender inn fortsatt refusjon uten å endre historikken', async () => {
    const submitCallback = vi.fn<FaktaRefusjonIndexProps['submitCallback']>().mockResolvedValue(undefined);
    render(<TidligereOpphørtRefusjon.Component submitCallback={submitCallback} />);
    await userEvent.click(
      within(screen.getByRole('row', { name: /Brunostfabrikken/ })).getByRole('button', { name: 'Vis mer' }),
    );
    const innhold = within(getÅpentAndelInnhold('Brunostfabrikken og ostehøvelproduksjonen i Nord-Norge AS'));
    expect(innhold.getAllByRole('button', { name: /Fjern periode/ })).toHaveLength(1);
    expect(innhold.queryByRole('textbox')).not.toBeInTheDocument();
    await userEvent.click(innhold.getByRole('button', { name: 'Fjern periode 3' }));
    expect(innhold.queryByRole('region', { name: 'Periode 3' })).not.toBeInTheDocument();
    expect(innhold.queryByRole('button', { name: /Fjern periode/ })).not.toBeInTheDocument();
    await userEvent.clear(screen.getByRole('textbox', { name: 'Begrunnelse' }));
    await userEvent.type(screen.getByRole('textbox', { name: 'Begrunnelse' }), 'Refusjonen skal likevel fortsette');
    await userEvent.click(screen.getByRole('button', { name: 'Bekreft og fortsett' }));

    await waitFor(() => expect(submitCallback).toHaveBeenCalledTimes(1));
    const [førsteAndel, annenAndel] = TidligereOpphørtRefusjon.input.args.refusjonsandeler;
    expect(submitCallback.mock.calls[0][0]).toEqual({
      '@type': 'OVERSTYR_REFUSJONSKRAV',
      kode: 'OVERSTYR_REFUSJONSKRAV',
      begrunnelse: 'Refusjonen skal likevel fortsette',
      overstyrteAndeler: [
        {
          arbeidsgiverIdent: førsteAndel.arbeidsgiverIdent,
          kilde: 'SAKSBEHANDLER',
          refusjonsperioder: [
            førsteAndel.refusjonsperioder[0],
            { ...førsteAndel.refusjonsperioder[1], tom: TIDENES_ENDE },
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
});
