import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { PeriodeÅrsak } from '@navikt/ft-kodeverk';
import type { BeregningsgrunnlagPeriodeProp } from '@navikt/ft-types';

import * as stories from './BeregningsgrunnlagProsessIndex.stories';
import { AksjonspunktBehandlerTidsbegrenset } from './components/arbeidstaker/AksjonspunktBehandlerTB';

const {
  ArbeidstakerMedAvvikAp5038,
  ArbeidstakerAvslagHalvG,
  ArbeidstakerUtenAvvik,
  ArbeidstakerUtenAvvikFlereArbeidsforholdMedLønnsendring,
  SelvstendigNæringsdrivendeMedAksjonspunktAp5039,
  MidlertidigInaktivMedAksjonspunktAp5054,
  MidlertidigInaktivAvslått,
  SelvstendigNæringsdrivendNyIArbeidslivetAp5049,
  NaturalYtelse,
  TidsbegrensetArbeidsforholdMedAvvikAp5047,
  AvvikNæringEtterLøstAvvikArbeid5038Og5039,
  ArbeidstakerMedAvvikOgFlereBeregningsgrunnlagKunEnTilVurderingAp5038,
} = stories;

const scrollIntoViewMock = vi.fn();
globalThis.HTMLElement.prototype.scrollIntoView = scrollIntoViewMock;

describe('BeregningsgrunnlagProsessIndex', () => {
  it('lar avslagskoden velge beløpsgrense uten å endre aktivitetsstatus', () => {
    const { rerender } = render(<ArbeidstakerAvslagHalvG.Component />);
    expect(screen.getByText(/^Beløpet er under 1\/2 G/)).toBeInTheDocument();

    rerender(
      <ArbeidstakerAvslagHalvG.Component
        beregningsgrunnlagsvilkar={MidlertidigInaktivAvslått.composed.args.beregningsgrunnlagsvilkar}
      />,
    );
    expect(screen.getByText(/^Beløpet er under 1 G/)).toBeInTheDocument();
    expect(screen.queryByText(/^Beløpet er under 1\/2 G/)).not.toBeInTheDocument();
  });

  it.each([
    ['1043', 'Ikke tilstrekkelig inntektsgrunnlag'],
    ['1044', 'Ikke inntektstap for perioden'],
    ['ukjent', 'Beregningsgrunnlagsvilkåret er ikke oppfylt.'],
    [undefined, 'Beregningsgrunnlagsvilkåret er ikke oppfylt.'],
  ])('viser riktig tekst uten beløpsgrense ved avslagskode %s', (avslagKode, tekst) => {
    const vilkar = ArbeidstakerAvslagHalvG.composed.args.beregningsgrunnlagsvilkar;
    if (!vilkar) {
      throw new Error('Forventet et beregningsgrunnlagsvilkår');
    }

    render(
      <ArbeidstakerAvslagHalvG.Component
        beregningsgrunnlagsvilkar={{
          ...vilkar,
          perioder: vilkar.perioder.map(periode => ({ ...periode, avslagKode })),
        }}
      />,
    );

    expect(screen.getByText(tekst)).toBeInTheDocument();
    expect(screen.queryByText(/^Beløpet er under/)).not.toBeInTheDocument();
  });

  it('sorterer perioder for resultatet uten å endre rekkefølgen på inputlisten', () => {
    const perioder: BeregningsgrunnlagPeriodeProp[] = [
      {
        beregningsgrunnlagPeriodeFom: '2021-02-01',
        beregningsgrunnlagPeriodeTom: '2021-02-28',
        periodeAarsaker: [PeriodeÅrsak.ARBEIDSFORHOLD_AVSLUTTET],
        beregningsgrunnlagPrStatusOgAndel: [],
      } as BeregningsgrunnlagPeriodeProp,
      {
        beregningsgrunnlagPeriodeFom: '2021-01-01',
        beregningsgrunnlagPeriodeTom: '2021-01-31',
        periodeAarsaker: [PeriodeÅrsak.ARBEIDSFORHOLD_AVSLUTTET],
        beregningsgrunnlagPrStatusOgAndel: [],
      } as BeregningsgrunnlagPeriodeProp,
    ];

    const resultat = AksjonspunktBehandlerTidsbegrenset.transformValues({}, perioder);

    expect(resultat.map(({ periodeFom }) => periodeFom)).toEqual(['2021-01-01', '2021-02-01']);
    expect(perioder.map(({ beregningsgrunnlagPeriodeFom }) => beregningsgrunnlagPeriodeFom)).toEqual([
      '2021-02-01',
      '2021-01-01',
    ]);
  });

  it('redigerer og sender inn inntekten fra første kronologiske periode uten å endre inputlisten', async () => {
    const lagre = vi.fn();
    const [grunnlag] = TidsbegrensetArbeidsforholdMedAvvikAp5047.composed.args.beregningsgrunnlagListe ?? [];
    const kronologiskePerioder = grunnlag.beregningsgrunnlagPeriode.map((periode, indeks) => ({
      ...periode,
      beregningsgrunnlagPeriodeFom: indeks === 0 ? '2021-01-01' : '2021-02-01',
      beregningsgrunnlagPeriodeTom: indeks === 0 ? '2021-01-31' : '2021-02-28',
      beregningsgrunnlagPrStatusOgAndel: periode.beregningsgrunnlagPrStatusOgAndel?.map(andel => ({
        ...andel,
        erTidsbegrensetArbeidsforhold: false,
        overstyrtPrAar: indeks === 0 ? 100000 : 150000,
      })),
    }));
    const perioder = kronologiskePerioder.toReversed();
    const opprinneligePerioder = structuredClone(perioder);

    render(
      <TidsbegrensetArbeidsforholdMedAvvikAp5047.Component
        submitCallback={lagre}
        beregningsgrunnlagListe={[{ ...grunnlag, beregningsgrunnlagPeriode: perioder }]}
      />,
    );

    const tabell = screen.getByText('Total årsinntekt pr periode').closest('table')!;
    const [overskriftsrad] = within(tabell).getAllByRole('row');
    const [, januaroverskrift, februaroverskrift] = within(overskriftsrad).getAllByRole('columnheader');
    expect(januaroverskrift).toHaveTextContent('01.01.2021');
    expect(februaroverskrift).toHaveTextContent('01.02.2021');

    const inntektsfelt = within(tabell).getByRole('textbox');
    expect(inntektsfelt).toHaveAttribute('name', expect.stringContaining('2021-01-01'));
    expect(inntektsfelt).toHaveValue('100 000');
    await userEvent.clear(inntektsfelt);
    await userEvent.type(inntektsfelt, '222 000');

    const sumrad = within(tabell).getByRole('row', { name: /Total årsinntekt pr periode/ });
    const [, januarsum, februarsum] = within(sumrad).getAllByRole('columnheader');
    expect(januarsum).toHaveTextContent('222 000');
    expect(februarsum).toHaveTextContent('100 000');

    const [, begrunnelsefelt] = screen.getAllByRole('textbox');
    await userEvent.type(begrunnelsefelt, 'Fastsetter årsinntekten for arbeidsforholdet');
    await userEvent.click(screen.getByText('Bekreft og fortsett'));

    await waitFor(() => expect(lagre).toHaveBeenCalledTimes(1));
    expect(lagre).toHaveBeenCalledWith([
      expect.objectContaining({
        kode: 'FASTSETT_BG_TB_ARB',
        grunnlag: [
          expect.objectContaining({
            fastsatteTidsbegrensedePerioder: [
              {
                periodeFom: '2021-01-01',
                periodeTom: '2021-01-31',
                fastsatteTidsbegrensedeAndeler: [{ andelsnr: 1, bruttoFastsattInntekt: 222000 }],
              },
              {
                periodeFom: '2021-02-01',
                periodeTom: '2021-02-28',
                fastsatteTidsbegrensedeAndeler: [{ andelsnr: 1, bruttoFastsattInntekt: 222000 }],
              },
            ],
          }),
        ],
      }),
    ]);
    expect(perioder).toEqual(opprinneligePerioder);
  });

  it('skal vise informasjon om arbeidstakerinntekt', async () => {
    render(<ArbeidstakerUtenAvvikFlereArbeidsforholdMedLønnsendring.Component />);
    expect(await screen.findByText('Søker har hatt lønnsendring i løpet av de siste tre månedene')).toBeInTheDocument();
    await userEvent.click(screen.getByText('Søker har hatt lønnsendring i løpet av de siste tre månedene'));
    expect(
      screen.getByText(
        'Bruker har hatt lønnsendring i BEDRIFT AS (999999996) 15.12.2019 og i Gardslien transport' +
          ' og Gardiner AS (999999998) 05.12.2019. ' +
          'Dette betyr at rapportert inntekt for desember er en kombinasjon av ny og gammel inntekt. ' +
          'Ny inntekt er beregnet ved først å finne gammel inntekt fra rapportert inntekt i november ' +
          'og deretter regne oss fram til ny inntekt ved å bruke forholdet mellom dagene før og etter lønnsendringen.',
        { exact: false },
      ),
    ).toBeInTheDocument();

    expect(
      screen.getByText(
        'Bruker har hatt lønnsendring i Svaneby sykehjem (999999997) 01.12.2019. ' +
          'Ny inntekt er beregnet ved å bruke rapportert inntekt i desember.',
        { exact: false },
      ),
    ).toBeInTheDocument();
  });

  // TODO Fix tekst (Dette er same tekst som i ein annan test)
  it('skal vise informasjon om arbeidstakerinntekt (Dette er same tekst som over)', async () => {
    render(<ArbeidstakerUtenAvvik.Component />);
    expect(await screen.findByText('Søker har hatt lønnsendring i løpet av de siste tre månedene')).toBeInTheDocument();
    await userEvent.click(screen.getByText('Søker har hatt lønnsendring i løpet av de siste tre månedene'));
    expect(
      screen.getByText(
        'Bruker har hatt lønnsendring i BEDRIFT AS (999999996) 01.12.2019. ' +
          'Ny inntekt er beregnet ved å bruke rapportert inntekt i desember.',
      ),
    ).toBeInTheDocument();
    expect(await screen.findByText('Skjæringstidspunkt for beregning')).toBeInTheDocument();
    expect(screen.getByText('01.01.2021')).toBeInTheDocument();
    expect(screen.getByText('Arbeidstaker')).toBeInTheDocument();
    expect(screen.queryByText('Frilanser.')).not.toBeInTheDocument();
    expect(screen.queryByText('Selvstendig Næringsdrivende')).not.toBeInTheDocument();

    // Årsgrunnlag arbeid
    expect(screen.getByText('Arbeidsinntekt')).toBeInTheDocument();
    expect(screen.getByText('BEDRIFT AS (999999996)')).toBeInTheDocument();
    expect(screen.getByText('Beregningsmann 100%')).toBeInTheDocument();
    expect(screen.getByText('28.11.2019 - 31.12.2070')).toBeInTheDocument();
    expect(screen.getByText('16 667')).toBeInTheDocument();

    // Sammenligningsgrunnlag
    expect(screen.getByText('Beregnet årsinntekt')).toBeInTheDocument();
    expect(screen.getByText('Sammenligningsgrunnlag')).toBeInTheDocument();
    expect(screen.getByText('Beregnet avvik')).toBeInTheDocument();
    expect(screen.getByText('0%')).toBeInTheDocument();

    // Beregningsresultat
    expect(screen.getByText('Fastsatt årsinntekt arbeid')).toBeInTheDocument();
    expect(screen.getByText('Årsinntekt redusert til 80% dekningsgrad')).toBeInTheDocument();
    expect(screen.getByText('Dagsats (årsinntekt/260 dager)')).toBeInTheDocument();
    expect(screen.queryByText('Fastsatt årsinntekt frilans')).not.toBeInTheDocument();
    expect(screen.queryByText('Fastsatt årsinntekt næring')).not.toBeInTheDocument();
  });

  it('skal bekrefte aksjonspunkt for avvik', async () => {
    const lagre = vi.fn();

    render(<ArbeidstakerMedAvvikAp5038.Component submitCallback={lagre} />);

    expect(await screen.findByText('Bekreft og fortsett')).toBeInTheDocument();
    expect(screen.getByText('Bekreft og fortsett').closest('button')).toBeDisabled();

    // Årsgrunnlag arbeid
    expect(screen.getByText('Arbeidsinntekt')).toBeInTheDocument();
    expect(screen.getAllByText('BEDRIFT AS (999999996)')).toHaveLength(2);
    expect(screen.getByText('Beregningsmann 100%')).toBeInTheDocument();
    expect(screen.getByText('28.11.2019 - 31.12.2070')).toBeInTheDocument();
    expect(screen.getByText('16 667')).toBeInTheDocument();

    // Aksjonspunkt avvik
    expect(screen.getByText('Fastsett årsinntekt skjønnsmessig for arbeidstaker')).toBeInTheDocument();
    const alleInputfelt = screen.getAllByRole('textbox', { hidden: true });
    const bruttoFelt = alleInputfelt[0];
    const begrunnelseFelt = alleInputfelt[1];
    await userEvent.type(bruttoFelt, '260 000');
    await userEvent.type(begrunnelseFelt, 'Min begrunnelse for inntekt');

    expect(await screen.findByText('Bekreft og fortsett')).toBeEnabled();
    await userEvent.click(screen.getByText('Bekreft og fortsett'));

    await waitFor(() => expect(lagre).toHaveBeenCalledTimes(1));
    expect(lagre).toHaveBeenNthCalledWith(1, [
      {
        begrunnelse: 'Min begrunnelse for inntekt',
        grunnlag: [
          {
            periode: {
              fom: '2021-01-01',
              tom: '2021-01-21',
            },
            begrunnelse: 'Min begrunnelse for inntekt',
            inntektPrAndelList: [
              {
                andelsnr: 1,
                inntekt: 260000,
              },
            ],
            inntektFrilanser: null,
          },
        ],
        kode: 'FASTSETT_BG_AT_FL',
      },
    ]);
  });

  it('skal bekrefte aksjonspunkt for vurder varig endring selvstendig næringsdrivende', async () => {
    const lagre = vi.fn();

    render(<SelvstendigNæringsdrivendeMedAksjonspunktAp5039.Component submitCallback={lagre} />);

    expect(await screen.findByText('Bekreft og fortsett')).toBeInTheDocument();
    expect(screen.getByText('Bekreft og fortsett').closest('button')).toBeDisabled();

    // Årsgrunnlag næring
    expect(screen.getByText('3 siste år fra skatt')).toBeInTheDocument();
    expect(screen.getByText('2017')).toBeInTheDocument();
    expect(screen.getByText('2016')).toBeInTheDocument();
    expect(screen.getByText('2015')).toBeInTheDocument();
    expect(screen.getByText('124 412')).toBeInTheDocument();
    expect(screen.getByText('98 456')).toBeInTheDocument();
    expect(screen.getByText('9 861 482')).toBeInTheDocument();

    // Næringsopplysinger
    expect(screen.getByText('Gardslien transport og Gardiner AS (999999998)')).toBeInTheDocument();
    expect(screen.getByText('Regnskapsfører Regn S. Fører - Tlf: 99999999')).toBeInTheDocument();
    expect(screen.getByText('Søker har oppgitt varig endring fra')).toBeInTheDocument();
    expect(screen.getByText('01.05.2016')).toBeInTheDocument();
    expect(
      screen.getByText(
        'Jeg utvidet virksomheten fra en ren transportfirma til også å tilby gardiner.' +
          ' Jeg jobbet opprinnelig alene men har ansatt to stykker i løpet av det siste året',
      ),
    ).toBeInTheDocument();

    // Aksjonspunkt
    expect(screen.queryByText('Næringsinntekt fastsettes til')).not.toBeInTheDocument();
    await userEvent.click(screen.getByLabelText('Ingen varig endring'));
    await waitFor(() => expect(screen.queryByText('Næringsinntekt fastsettes til')).not.toBeInTheDocument());
    await userEvent.click(screen.getByLabelText('Varig endring - årsinntekt må fastsettes.'));
    expect(await screen.findByText('Næringsinntekt fastsettes til')).toBeInTheDocument();
    const alleInputfelt = screen.getAllByRole('textbox', { hidden: true });
    const bruttoFelt = alleInputfelt[0];
    const begrunnelseFelt = alleInputfelt[1];
    await userEvent.type(bruttoFelt, '260 000');
    await userEvent.type(begrunnelseFelt, 'Min begrunnelse for vurdering av varig endring');

    expect(await screen.findByText('Bekreft og fortsett')).toBeEnabled();
    await userEvent.click(screen.getByText('Bekreft og fortsett'));

    await waitFor(() => expect(lagre).toHaveBeenCalledTimes(1));
    expect(lagre).toHaveBeenNthCalledWith(1, [
      {
        begrunnelse: 'Min begrunnelse for vurdering av varig endring',
        grunnlag: [
          {
            periode: {
              fom: '2021-01-01',
              tom: '2021-01-21',
            },
            begrunnelse: 'Min begrunnelse for vurdering av varig endring',
            bruttoBeregningsgrunnlag: 260000,
            erVarigEndretNaering: true,
            erVarigEndret: true,
          },
        ],
        kode: 'VURDER_VARIG_ENDRT_NYOPPSTR_NAERNG_SN',
      },
    ]);
  });

  it('skal bekrefte aksjonspunkt for vurder varig endret arbeidssituasjon', async () => {
    const lagre = vi.fn();

    render(<MidlertidigInaktivMedAksjonspunktAp5054.Component submitCallback={lagre} />);

    expect(await screen.findByText('Bekreft og fortsett')).toBeInTheDocument();
    expect(screen.getByText('Bekreft og fortsett').closest('button')).toBeDisabled();

    // Årsgrunnlag næring
    expect(screen.getByText('3 siste år fra skatt')).toBeInTheDocument();
    expect(screen.getByText('2017')).toBeInTheDocument();
    expect(screen.getByText('2016')).toBeInTheDocument();
    expect(screen.getByText('2015')).toBeInTheDocument();
    expect(screen.getByText('124 412')).toBeInTheDocument();
    expect(screen.getByText('98 456')).toBeInTheDocument();
    expect(screen.getByText('9 861 482')).toBeInTheDocument();

    // Aksjonspunkt
    expect(screen.queryByText('Varig endret årsinntekt fastsettes til')).not.toBeInTheDocument();
    await userEvent.click(screen.getByLabelText('Ingen varig endring'));
    await waitFor(() => expect(screen.queryByText('Varig endret årsinntekt fastsettes til')).not.toBeInTheDocument());
    await userEvent.click(screen.getByLabelText('Varig endring - årsinntekt må fastsettes.'));
    expect(await screen.findByText('Varig endret årsinntekt fastsettes til')).toBeInTheDocument();
    const alleInputfelt = screen.getAllByRole('textbox', { hidden: true });
    const bruttoFelt = alleInputfelt[0];
    const begrunnelseFelt = alleInputfelt[1];
    await userEvent.type(bruttoFelt, '260 000');
    await userEvent.type(begrunnelseFelt, 'Min begrunnelse for vurdering av varig endring');

    expect(await screen.findByText('Bekreft og fortsett')).toBeEnabled();
    await userEvent.click(screen.getByText('Bekreft og fortsett'));

    await waitFor(() => expect(lagre).toHaveBeenCalledTimes(1));
    expect(lagre).toHaveBeenNthCalledWith(1, [
      {
        begrunnelse: 'Min begrunnelse for vurdering av varig endring',
        grunnlag: [
          {
            periode: {
              fom: '2021-01-01',
              tom: '2021-01-21',
            },
            begrunnelse: 'Min begrunnelse for vurdering av varig endring',
            bruttoBeregningsgrunnlag: 260000,
            erVarigEndretNaering: true,
            erVarigEndret: true,
          },
        ],
        kode: 'VURDER_VARIG_ENDRT_ARB_SITSJN_MDL_INAKTV',
      },
    ]);
  });

  it('skal bekrefte aksjonspunkt for ny i arbeidslivet selvstendig næringsdrivende', async () => {
    const lagre = vi.fn();

    render(<SelvstendigNæringsdrivendNyIArbeidslivetAp5049.Component submitCallback={lagre} />);

    expect(await screen.findByText('Bekreft og fortsett')).toBeInTheDocument();
    expect(screen.getByText('Bekreft og fortsett').closest('button')).toBeDisabled();

    // Næringsopplysinger
    expect(screen.getByText('Gardslien transport og Gardiner AS (999999998)')).toBeInTheDocument();
    expect(screen.getByText('Regnskapsfører Regn S. Fører - Tlf: 99999999')).toBeInTheDocument();
    expect(screen.getByText('01.11.2015 -')).toBeInTheDocument();

    // Aksjonspunkt
    expect(
      screen.getByText('Søker er ny i arbeidslivet. Det foretas derfor ingen avviksvurdering.'),
    ).toBeInTheDocument();
    expect(
      screen.getByText('Søker har oppgitt å være ny i arbeidslivet (blitt yrkesaktiv siste tre år).'),
    ).toBeInTheDocument();

    const alleInputfelt = screen.getAllByRole('textbox', { hidden: true });
    const bruttoFelt = alleInputfelt[0];
    const begrunnelseFelt = alleInputfelt[1];
    await userEvent.type(bruttoFelt, '500 000');
    await userEvent.type(begrunnelseFelt, 'Min begrunnelse for inntekt');

    expect(await screen.findByText('Bekreft og fortsett')).toBeEnabled();
    await userEvent.click(screen.getByText('Bekreft og fortsett'));

    await waitFor(() => expect(lagre).toHaveBeenCalledTimes(1));
    expect(lagre).toHaveBeenNthCalledWith(1, [
      {
        begrunnelse: 'Min begrunnelse for inntekt',
        grunnlag: [
          {
            periode: {
              fom: '2021-01-01',
              tom: '2021-01-21',
            },
            begrunnelse: 'Min begrunnelse for inntekt',
            bruttoBeregningsgrunnlag: 500000,
          },
        ],
        kode: 'FASTSETT_BG_SN_NY_I_ARB_LIVT',
      },
    ]);
  });

  it('skal ha korrekt visning ved naturalytelser', async () => {
    render(<NaturalYtelse.Component />);
    expect(await screen.findByText('Skjæringstidspunkt for beregning')).toBeInTheDocument();
    expect(screen.getByText('Arbeidstaker')).toBeInTheDocument();
    expect(screen.queryByText('Frilanser.')).not.toBeInTheDocument();
    expect(screen.queryByText('Selvstendig Næringsdrivende')).not.toBeInTheDocument();

    expect(screen.getAllByText('Naturalytelser')).toHaveLength(5);

    expect(screen.getByText('01.01.2021 - 21.01.2021')).toBeInTheDocument();
    expect(screen.getByText('417')).toBeInTheDocument();

    expect(screen.getByText('22.01.2021 - 31.01.2021')).toBeInTheDocument();
    expect(screen.getByText('333')).toBeInTheDocument();

    expect(screen.getByText('01.02.2021 - 20.02.2021')).toBeInTheDocument();
    expect(screen.getByText('250')).toBeInTheDocument();

    expect(screen.getByText('21.02.2021 -')).toBeInTheDocument();
    expect(screen.getByText('167')).toBeInTheDocument();
  });

  it('skal bekrefte aksjonspunkt for avvik ved tidsbegrenset arbeidsforhold', async () => {
    const lagre = vi.fn();

    render(<TidsbegrensetArbeidsforholdMedAvvikAp5047.Component submitCallback={lagre} />);

    expect(await screen.findByText('Bekreft og fortsett')).toBeInTheDocument();
    expect(screen.getByText('Bekreft og fortsett').closest('button')).toBeDisabled();

    // Årsgrunnlag arbeid
    expect(screen.getAllByText('Andeby bank (999999999)')).toHaveLength(2);

    // Aksjonspunkt
    const alleInputfelt = screen.getAllByRole('textbox', { hidden: true });
    const bruttoFeltAg1P1 = alleInputfelt[0];
    const bruttoFeltAg1P2 = alleInputfelt[1];

    const begrunnelseFelt = alleInputfelt[2];

    await userEvent.type(bruttoFeltAg1P1, '222 000');
    await userEvent.type(bruttoFeltAg1P2, '150 000');

    await userEvent.type(begrunnelseFelt, 'Min begrunnelse for tidsbegrenset inntekt');

    expect(await screen.findByText('222 000')).toBeInTheDocument();
    expect(screen.getAllByText('100 000')).toHaveLength(2);

    expect(screen.getByText('Bekreft og fortsett').closest('button')).toBeEnabled();
    await userEvent.click(screen.getByText('Bekreft og fortsett'));

    await waitFor(() => expect(lagre).toHaveBeenCalledTimes(1));
    expect(lagre).toHaveBeenNthCalledWith(1, [
      {
        grunnlag: [
          {
            periode: {
              fom: '2021-01-01',
              tom: '2021-01-21',
            },
            fastsatteTidsbegrensedePerioder: [
              {
                periodeFom: '2021-01-01',
                periodeTom: '2021-01-21',
                fastsatteTidsbegrensedeAndeler: [
                  {
                    andelsnr: 1,
                    bruttoFastsattInntekt: 222000,
                  },
                ],
              },
              {
                periodeFom: '2021-01-22',
                periodeTom: '2021-02-05',
                fastsatteTidsbegrensedeAndeler: [
                  {
                    andelsnr: 1,
                    bruttoFastsattInntekt: 150000,
                  },
                ],
              },
            ],
            frilansInntekt: null,
            begrunnelse: 'Min begrunnelse for tidsbegrenset inntekt',
          },
        ],
        begrunnelse: 'Min begrunnelse for tidsbegrenset inntekt',
        kode: 'FASTSETT_BG_TB_ARB',
      },
    ]);
  });

  it('skal bekrefte akjonspunkt for varig endring når avik atfl er løst', async () => {
    const lagre = vi.fn();

    render(<AvvikNæringEtterLøstAvvikArbeid5038Og5039.Component submitCallback={lagre} />);

    expect(screen.getAllByText('Bekreft og fortsett')).toHaveLength(2);
    const knappATFL = screen.getAllByRole('button', { name: 'Bekreft og fortsett' })[0];
    const knappNæring = screen.getAllByRole('button', { name: 'Bekreft og fortsett' })[1];

    expect(knappATFL).toBeDisabled();
    expect(knappNæring).toBeDisabled();

    // Årsgrunnlag arbeid
    expect(screen.getAllByText('BEDRIFT AS (999999996)')).toHaveLength(2);

    // Årgrunnlag næring
    expect(screen.getByText('3 siste år fra skatt')).toBeInTheDocument();
    expect(screen.getByText('2017')).toBeInTheDocument();
    expect(screen.getByText('2016')).toBeInTheDocument();
    expect(screen.getByText('2015')).toBeInTheDocument();
    expect(screen.getByText('124 412')).toBeInTheDocument();
    expect(screen.getByText('98 456')).toBeInTheDocument();
    expect(screen.getByText('9 861 482')).toBeInTheDocument();

    // Næringsopplysninger
    expect(screen.getByText('Opplysninger om næring fra søknad')).toBeInTheDocument();

    // Forklaring på manglende sammenligningsgrunnlag
    expect(screen.getByText('Det foretas ikke avviksvurdering på Dagpenger')).toBeInTheDocument();

    const alleInputfelt = screen.getAllByRole('textbox', { hidden: true });

    // Avvik arbeid og frilans
    expect(screen.getByText('Fastsett årsinntekt skjønnsmessig for arbeidstaker og frilans')).toBeInTheDocument();
    expect(
      screen.getByText('Det er mer enn 25% avvik mellom beregnet årsinntekt og sammenligningsgrunnlaget.'),
    ).toBeInTheDocument();
    const bruttoAG1 = alleInputfelt[0];
    const bruttoFL1 = alleInputfelt[1];
    const begrunnelseATFL = alleInputfelt[2];

    expect(bruttoAG1).toHaveValue('200 000');
    expect(bruttoFL1).toHaveValue('100 000');
    expect(begrunnelseATFL).toHaveValue('Dette er løst');

    expect(screen.queryByText('Næringsinntekt fastsettes til')).not.toBeInTheDocument();
    await userEvent.click(screen.getByLabelText('Ingen varig endring'));
    await waitFor(() => expect(screen.queryByText('Næringsinntekt fastsettes til')).not.toBeInTheDocument());
    await userEvent.click(screen.getByLabelText('Varig endring - årsinntekt må fastsettes.'));
    expect(await screen.findByText('Næringsinntekt fastsettes til')).toBeInTheDocument();

    const alleInputfeltEtterKlikk = screen.getAllByRole('textbox', { hidden: true });
    const bruttoNæringFelt = alleInputfeltEtterKlikk[4];
    const begrunnelseNæringFelt = alleInputfeltEtterKlikk[5];
    await userEvent.type(bruttoNæringFelt, '260 000');
    await userEvent.type(begrunnelseNæringFelt, 'Min begrunnelse for vurdering av varig endring');
    await expect(knappNæring).toBeEnabled();
    await expect(knappATFL).toBeDisabled();

    expect(screen.getAllByText('Bekreft og fortsett')[1]).toBeEnabled();
    await userEvent.click(screen.getAllByText('Bekreft og fortsett')[1]);

    await waitFor(() => expect(lagre).toHaveBeenCalledTimes(1));
    expect(lagre).toHaveBeenNthCalledWith(1, [
      {
        grunnlag: [
          {
            periode: {
              fom: '2021-01-01',
              tom: '2021-01-21',
            },
            erVarigEndretNaering: true,
            erVarigEndret: true,
            bruttoBeregningsgrunnlag: 260000,
            begrunnelse: 'Min begrunnelse for vurdering av varig endring',
          },
        ],
        begrunnelse: 'Min begrunnelse for vurdering av varig endring',
        kode: 'VURDER_VARIG_ENDRT_NYOPPSTR_NAERNG_SN',
      },
    ]);
  });

  it('skal sette første kronologiske skjæringstidspunkt med aksjonspunkt som aktiv', () => {
    const lagre = vi.fn();
    const { getByTestId } = render(
      <ArbeidstakerMedAvvikOgFlereBeregningsgrunnlagKunEnTilVurderingAp5038.Component submitCallback={lagre} />,
    );
    expect(getByTestId('activeMenuItemButton')).toHaveTextContent('01.02.2021');
    expect(getByTestId('activeMenuItemButton')).not.toHaveTextContent('01.01.2021');
    expect(getByTestId('activeMenuItemButton')).toHaveAccessibleName(/01\.02\.2021\s*Til vurdering/);
  });
});
