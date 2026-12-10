import type { AktivitetStatus, Inntektskategori } from '@navikt/ft-types';

export type FordelBeregningsgrunnlagGenerellAndelValues = {
  andel?: string;
  aktivitetStatus?: AktivitetStatus;
  andelsnr?: number;
  andelsnrRef?: number;
  nyAndel: boolean;
  kilde?: string;
  lagtTilAvSaksbehandler: boolean;
  inntektskategori?: Inntektskategori;
  forrigeInntektskategori?: string;
};

export type FordelBeregningsgrunnlagArbeidAndelValues = {
  arbeidsgiverId?: string;
  arbeidsforholdId?: string;
  arbeidsperiodeFom?: string;
  arbeidsperiodeTom?: string;
  eksternArbeidsforholdId?: string;
  arbeidsforholdType?: string;
};

export type BGFordelArbeidsforhold = {
  andelsnr: number;
  nyttArbeidsforhold: boolean;
  beregningsperiodeTom: string;
  beregningsperiodeFom: string;
  arbeidsgiverNavn?: string;
  arbeidsgiverIdent?: string;
  arbeidsgiverIdVisning?: string;
  eksternArbeidsforholdId?: string;
  refusjonPrAar?: number;
  belopFraInntektsmeldingPrMnd?: number;
  organisasjonstype?: string;
  naturalytelseBortfaltPrÅr?: number;
  naturalytelseTilkommetPrÅr?: number;
  startdato?: string;
  opphoersdato?: string;
  arbeidsforholdId?: string;
  arbeidsforholdType?: string;
};

export type FordelBeregningsgrunnlagAndelValues = FordelBeregningsgrunnlagGenerellAndelValues &
  FordelBeregningsgrunnlagArbeidAndelValues & {
    andelIArbeid?: string;
    fastsattBelop: string;
    readOnlyBelop?: string;
    refusjonskrav?: string;
    skalKunneEndreRefusjon?: boolean;
    belopFraInntektsmelding?: number | null;
    skalRedigereInntekt: boolean;
    refusjonskravFraInntektsmelding?: number;
    nyttArbeidsforhold?: boolean;
    beregningsgrunnlagPrAar?: string;
    forrigeRefusjonPrAar?: number;
    forrigeArbeidsinntektPrAar?: number;
    beregningsperiodeFom?: string;
    beregningsperiodeTom?: string;
    utbetalingsgrad?: number;
    id?: string;
  };

type AksjonspunktValues = {
  begrunnelse?: string;
  periode: {
    fom: string;
    tom: string;
  };
};

export type FordelBeregningsgrunnlagValues = {
  [key: string]: FordelBeregningsgrunnlagAndelValues[];
};

export type FordelBeregningsgrunnlagMedAksjonspunktValues = AksjonspunktValues &
  FordelBeregningsgrunnlagValues & {
    beregningsgrunnlagStp: string;
  };

export type FordelBeregningsgrunnlagFormValues = {
  FORDEL_BEREGNING_FORM: FordelBeregningsgrunnlagMedAksjonspunktValues[];
};

export type VurderRefusjonValues = {
  [key: string]: string;
};

export type VurderRefusjonFieldValues = VurderRefusjonValues & {
  beregningsgrunnlagStp: string;
  begrunnelse: string;
  periode: {
    fom: string;
    tom: string;
  };
};

export type VurderRefusjonFormValues = {
  VURDER_REFUSJON_BERGRUNN_FORM: VurderRefusjonFieldValues[];
};
