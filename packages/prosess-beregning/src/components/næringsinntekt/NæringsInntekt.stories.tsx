import { getIntlDecorator } from '@navikt/ft-frontend-storybook-utils';

import preview from '../../../../internal/storybook/.storybook/preview';
import { arbeidstakerOgFrilansFP } from '../../../testdata/arbeidstakerOgFrilansFP';
import { selvstendigNæringsdrivendeFP } from '../../../testdata/selvstendigNæringsdrivendeFP';
import { NæringsInntekt } from './NæringsInntekt';

import messages from '../../../i18n/nb_NO.json';

import '@navikt/ft-ui-komponenter/dist/style.css';

const withIntl = getIntlDecorator(messages);

const grunnlagForBA = {
  ...selvstendigNæringsdrivendeFP.beregningsgrunnlagListe[0],
  beregningsgrunnlagPeriode: selvstendigNæringsdrivendeFP.beregningsgrunnlagListe[0].beregningsgrunnlagPeriode.map(
    periode => ({
      ...periode,
      beregningsgrunnlagPrStatusOgAndel: periode.beregningsgrunnlagPrStatusOgAndel?.map(andel =>
        andel.aktivitetStatus === 'SN' ? { ...andel, aktivitetStatus: 'BA' as const } : andel,
      ),
    }),
  ),
};

const meta = preview.meta({
  component: NæringsInntekt,
  decorators: [withIntl],
  args: {
    beregningsgrunnlag: selvstendigNæringsdrivendeFP.beregningsgrunnlagListe[0],
    inntektsgrunnlag: selvstendigNæringsdrivendeFP.beregningsgrunnlagListe[0].inntektsgrunnlag,
  },
});

export const SelvstendigNæringsdrivende = meta.story();

export const BrukerMedBådeLønnOgNæring = meta.story({
  args: {
    beregningsgrunnlag: grunnlagForBA,
    inntektsgrunnlag: grunnlagForBA.inntektsgrunnlag,
  },
});

export const UtenNæringsandel = meta.story({
  args: {
    beregningsgrunnlag: arbeidstakerOgFrilansFP.beregningsgrunnlagListe[0],
    inntektsgrunnlag: arbeidstakerOgFrilansFP.beregningsgrunnlagListe[0].inntektsgrunnlag,
  },
});

export const UtenDetaljertPgiGrunnlag = meta.story({
  args: {
    inntektsgrunnlag: undefined,
  },
});
