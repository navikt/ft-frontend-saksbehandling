import type { BeregningAvklaringsbehov, Beregningsgrunnlag } from '@navikt/ft-types';

export const bgUtenDelvisRefusjon: Beregningsgrunnlag = {
  avklaringsbehov: [
    {
      definisjon: 'VURDER_REFUSJONSKRAV',
      status: 'OPPR',
      kanLoses: true,
    },
  ] as BeregningAvklaringsbehov[],
  skjaeringstidspunktBeregning: '2020-05-15',
  grunnbeløp: 101351,
  erOverstyrtInntekt: false,
  vilkårsperiodeFom: '2020-06-01',
  beregningsgrunnlagPeriode: [],
  refusjonTilVurdering: {
    andeler: [
      {
        aktivitetStatus: 'AT',
        tidligereUtbetalinger: [
          {
            fom: '2020-05-15',
            tom: '2020-05-31',
            erTildeltRefusjon: false,
          },
          {
            fom: '2020-06-01',
            tom: '2020-06-30',
            erTildeltRefusjon: true,
          },
          {
            fom: '2020-07-01',
            tom: '9999-12-31',
            erTildeltRefusjon: false,
          },
        ],
        nyttRefusjonskravFom: '2020-07-01',
        tidligsteMuligeRefusjonsdato: '2020-07-01',
        skalKunneFastsetteDelvisRefusjon: false,
        arbeidsgiver: {
          arbeidsgiverAktørId: '999999998',
        },
      },
    ],
  },
};

export const bgMedDelvisRefusjon: Beregningsgrunnlag = {
  avklaringsbehov: [
    {
      definisjon: 'VURDER_REFUSJONSKRAV',
      status: 'OPPR',
      kanLoses: true,
    },
  ] as BeregningAvklaringsbehov[],
  skjaeringstidspunktBeregning: '2020-06-01',
  vilkårsperiodeFom: '2020-06-01',
  grunnbeløp: 101351,
  erOverstyrtInntekt: false,
  beregningsgrunnlagPeriode: [],
  refusjonTilVurdering: {
    andeler: [
      {
        aktivitetStatus: 'AT',
        tidligereUtbetalinger: [
          {
            fom: '2020-05-15',
            tom: '9999-12-31',
            erTildeltRefusjon: true,
          },
        ],
        nyttRefusjonskravFom: '2020-06-01',
        tidligsteMuligeRefusjonsdato: '2020-06-01',
        skalKunneFastsetteDelvisRefusjon: true,
        maksTillattDelvisRefusjonPrMnd: 12000,
        arbeidsgiver: {
          arbeidsgiverOrgnr: '999999999',
        },
      },
    ],
  },
};
