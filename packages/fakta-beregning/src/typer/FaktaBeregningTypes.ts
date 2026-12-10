import type {
  AktivitetStatus,
  BeregningAvklaringsbehov,
  Beregningsgrunnlag,
  FaktaOmBeregning,
  Inntektskategori,
  KortvarigAndel,
  KunYtelse,
  VurderMottarYtelse,
} from '@navikt/ft-types';

import type { AndelFieldValue } from './FieldValues';

export type TidsbegrensetandelValues = {
  [key: string]: boolean;
};

export type VurderMilitærValues = {
  vurderMilitær?: boolean;
};

export type NyIArbeidslivetValues = {
  erSNNyIArbeidslivet?: boolean;
};

export type LønnsendringValues = {
  lonnsendringField?: boolean;
};

export type NyoppstartetFLValues = {
  NyoppstartetFLField?: boolean;
};
export type VurderBesteberegningMedKunYtelseValues = {
  besteberegningField?: boolean;
};

export type VurderBesteberegningValues = {
  vurderbesteberegningField?: boolean;
};

export type VurderEtterlønnSluttpakkeValues = {
  vurderEtterlønnSluttpakke?: boolean;
};

export type ErOverstyringValues = {
  manuellOverstyringRapportertInntekt?: boolean;
};

export type VurderOgFastsettATFLValues = ErOverstyringValues & {
  inntektFieldArray?: AndelFieldValue[];
};

export type GenerellAndelInfo = {
  andel: string;
  aktivitetStatus: AktivitetStatus;
  andelsnr?: number;
  nyAndel: boolean;
  inntektskategori?: Inntektskategori;
  lagtTilAvSaksbehandler: boolean;
};

export type BrukersAndelValues = Omit<GenerellAndelInfo, 'inntektskategori'> & {
  inntektskategori?: Inntektskategori | '';
  fastsattBelop: string;
};

export type KunYtelseValues = VurderBesteberegningMedKunYtelseValues & {
  brukersAndelBG?: BrukersAndelValues[];
};

export type VurderMottarYtelseValues = {
  [key: string]: boolean | undefined;
};

export type VurderRefusjonValues = {
  [key: string]: boolean | undefined;
};

type FrilansinntektValues = {
  fastsattBelop: number;
};

type KunstigAndelValues = {
  fastsattBelop: number;
};

type SelvstendigNæringsdrivendeInntektValues = {
  fastsattBelop: number;
};

type MilitærEllerSivilInntektValues = {
  fastsattBelop: number;
};

type DagpengerinntektValues = {
  fastsattBelop: number;
};

export type ArbeidstakerInntektValues = {
  fastsattBelop?: number;
  arbeidsgiverIdent?: string;
};

type TilfellerValues = VurderMilitærValues &
  NyIArbeidslivetValues &
  LønnsendringValues &
  NyoppstartetFLValues &
  KunYtelseValues &
  VurderEtterlønnSluttpakkeValues &
  VurderBesteberegningValues &
  VurderOgFastsettATFLValues & {
    tidsbegrensetValues?: TidsbegrensetandelValues;
    vurderMottarYtelseValues?: VurderMottarYtelseValues;
    vurderRefusjonValues?: VurderRefusjonValues;
    kunstigAndelInntektValues?: KunstigAndelValues;
    frilansInntektValues?: FrilansinntektValues;
    arbeidstakerInntektValues?: ArbeidstakerInntektValues[];
    dagpengerInntektValues?: DagpengerinntektValues;
    selvstendigNæringsdrivendeInntektValues?: SelvstendigNæringsdrivendeInntektValues;
    militærEllerSivilInntektValues?: MilitærEllerSivilInntektValues;
  };

export type FaktaOmBeregningValues = TilfellerValues & {
  tilfeller: string[];
  kortvarigeArbeidsforhold: KortvarigAndel[];
  faktaOmBeregning: FaktaOmBeregning;
  beregningsgrunnlag: Beregningsgrunnlag;
  vurderMottarYtelse?: VurderMottarYtelse;
  kunYtelse?: KunYtelse;
};

export type FaktaOmBeregningAksjonspunktValues = FaktaOmBeregningValues & {
  avklaringsbehov?: BeregningAvklaringsbehov[];
  erTilVurdering: boolean;
  periode: { fom: string; tom: string };
  begrunnelseFaktaTilfeller?: string;
};
