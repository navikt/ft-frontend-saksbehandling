import { action } from 'storybook/actions';

import { alleKodeverk } from '@navikt/ft-frontend-storybook-utils';

import preview from '../../internal/storybook/.storybook/preview';
import { arbeidsgiverOpplysningerPerId } from '../testdata/arbeidsgivere';
// eslint-disable-next-line max-len
import { arbeidstakerFlereArbeidsforholdMedNaturalytelser80ProsentDekningsgradOgOver6G } from '../testdata/arbeidstakerFlereArbeidsforholdMedNaturalytelser80ProsentDekningsgradOgOver6G';
import { arbeidstakerFPEttArbeidsforhold } from '../testdata/arbeidstakerFPEttArbeidsforhold';
import { arbeidstakerFPFlereArbeidsforhold } from '../testdata/arbeidstakerFPFlereArbeidsforhold';
import { arbeidstakerOgFrilansFP } from '../testdata/arbeidstakerOgFrilansFP';
import { frilansFP } from '../testdata/frilansFP';
import { selvstendigNæringsdrivendeFP } from '../testdata/selvstendigNæringsdrivendeFP';
import { selvstendigNæringsdrivendeFPNyoppstartet } from '../testdata/selvstendigNæringsdrivendeFPNyoppstartet';
import { selvstendigNæringsdrivendeFPVarigEndring } from '../testdata/selvstendigNæringsdrivendeFPVarigEndring';
import { BeregningProsessIndex } from './BeregningProsessIndex';
import type { BeregningAksjonspunktSubmitType } from './legacyAP/types/BeregningsgrunnlagAP';
import type { KodeverkForPanel } from './types/KodeverkForPanel';

import '@navikt/ft-form-hooks/dist/style.css';
import '@navikt/ft-ui-komponenter/dist/style.css';

const meta = preview.meta({
  component: BeregningProsessIndex,
  args: {
    isReadOnly: false,
    submitCallback: action('submit') as (data: BeregningAksjonspunktSubmitType[]) => Promise<void>,
    isSubmittable: true,
    setFormData: () => undefined,
    kodeverkSamling: alleKodeverk as KodeverkForPanel,
    arbeidsgiverOpplysningerPerId,
  },
});

export const CaseArbeidstakerMedEttArbeidsforholdFP = meta.story({
  name: 'Case - Arbeidstaker med ett arbeidsforhold (FP)',
  args: {
    ...arbeidstakerFPEttArbeidsforhold,
  },
});

export const ToGrunnlagHvorEnHarÅpentAP = meta.story({
  args: {
    beregningsgrunnlagListe: [
      { ...arbeidstakerFPEttArbeidsforhold.beregningsgrunnlagListe[0] },
      {
        ...arbeidstakerFPFlereArbeidsforhold.beregningsgrunnlagListe[0],
        avklaringsbehov: [],
      },
    ],
    beregningsgrunnlagsvilkår: {
      ...arbeidstakerFPEttArbeidsforhold.beregningsgrunnlagsvilkår,
      perioder: [
        ...arbeidstakerFPEttArbeidsforhold.beregningsgrunnlagsvilkår.perioder,
        ...arbeidstakerFPFlereArbeidsforhold.beregningsgrunnlagsvilkår.perioder,
      ],
    },
  },
});

export const ArbeidstakerMedFlereArbeidsforhold = meta.story({
  args: {
    ...arbeidstakerFPFlereArbeidsforhold,
  },
});

export const SelvstendigNæringsdrivendeFP = meta.story({
  args: {
    ...selvstendigNæringsdrivendeFP,
  },
});

export const SelvstendigNæringsdrivendeFPVarigEndring = meta.story({
  name: 'Case - Selvstendig næringsdrivende med varig endring og over 25 % avvik (FP)',
  args: {
    ...selvstendigNæringsdrivendeFPVarigEndring,
  },
});

export const SelvstendigNæringsdrivendeFPNyoppstartet = meta.story({
  name: 'Case - Selvstendig næringsdrivende med nyoppstartet næring og over 25 % avvik (FP)',
  args: {
    ...selvstendigNæringsdrivendeFPNyoppstartet,
  },
});

export const ArbeidstakerFlereArbeidsforholdMedNaturalytelser80ProsentDekningsgradOgOver6G = meta.story({
  args: {
    ...arbeidstakerFlereArbeidsforholdMedNaturalytelser80ProsentDekningsgradOgOver6G,
  },
});
export const FrilansFP = meta.story({
  name: 'Case - Frilanser (FP)',
  args: {
    ...frilansFP,
  },
});

export const ArbeidstakerOgFrilansFP = meta.story({
  name: 'Case - Arbeidstaker og frilanser (FP)',
  args: {
    ...arbeidstakerOgFrilansFP,
  },
});
