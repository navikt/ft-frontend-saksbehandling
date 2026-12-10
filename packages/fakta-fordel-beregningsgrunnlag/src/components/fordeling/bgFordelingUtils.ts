import type { ArbeidsgiverOpplysningerPerId, FordelBeregningsgrunnlagAndel } from '@navikt/ft-types';
import { formatCurrencyNoKr, formaterArbeidsgiver, removeSpacesFromNumber } from '@navikt/ft-utils';

import type {
  FordelBeregningsgrunnlagAndelValues,
  FordelBeregningsgrunnlagArbeidAndelValues,
  FordelBeregningsgrunnlagGenerellAndelValues,
} from '../../types/FordelBeregningsgrunnlagPanelValues';
import type { KodeverkForPanel } from '../../types/kodeverkForPanel';

export const GRADERING_RANGE_DENOMINATOR = ' - ';

type AndelsfeltSomLeses = 'fastsattBelop' | 'refusjonskrav' | 'inntektskategori';

export type HentFeltverdi = (
  feltnavn: `FORDEL_BEREGNING_FORM.${number}.${string}.${number}.${AndelsfeltSomLeses}`,
) => string | null | undefined;

const nullOrUndefined = (value?: number): boolean => value === null || value === undefined;

export const settAndelIArbeid = (andelerIArbeid: number[]): string => {
  if (andelerIArbeid.length === 0) {
    return '';
  }
  if (andelerIArbeid.length === 1) {
    return andelerIArbeid[0].toFixed(2);
  }
  const minAndel = Math.min(...andelerIArbeid);
  const maxAndel = Math.max(...andelerIArbeid);
  return `${minAndel}${GRADERING_RANGE_DENOMINATOR}${maxAndel}`;
};

const finnInntektskategorikode = (andel: FordelBeregningsgrunnlagAndel) =>
  andel.inntektskategori && andel.inntektskategori !== '-' ? andel.inntektskategori : undefined;

const createAndelnavn = (
  andel: FordelBeregningsgrunnlagAndel,
  harKunYtelse: boolean,
  kodeverkSamling: KodeverkForPanel,
  arbeidsgiverOpplysningerPerId: ArbeidsgiverOpplysningerPerId,
): string => {
  if (!andel.aktivitetStatus || andel.aktivitetStatus === '-') {
    return '';
  }
  if (andel.aktivitetStatus === 'AT' && andel.arbeidsforhold) {
    const agOpplysninger = andel.arbeidsforhold.arbeidsgiverIdent
      ? arbeidsgiverOpplysningerPerId[andel.arbeidsforhold.arbeidsgiverIdent]
      : undefined;
    if (!agOpplysninger) {
      return andel.arbeidsforhold.arbeidsforholdType
        ? kodeverkSamling['OpptjeningAktivitetType'].find(oat => oat.kode === andel.arbeidsforhold?.arbeidsforholdType)
            ?.kode || ''
        : '';
    }
    return formaterArbeidsgiver(agOpplysninger, andel.arbeidsforhold.eksternArbeidsforholdId);
  }
  if (harKunYtelse && andel.aktivitetStatus === 'BA') {
    return 'Ytelse';
  }
  return kodeverkSamling['AktivitetStatus'].find(as => as.kode === andel.aktivitetStatus)?.navn || '';
};

export const finnFastsattPrAar = (fordeltPrAar?: number): number | undefined =>
  nullOrUndefined(fordeltPrAar) ? undefined : fordeltPrAar;

const formatertEllerTomTekst = (beløp?: number): string => formatCurrencyNoKr(beløp) || '';

export const settFastsattBelop = (
  fordeltPrAar: number | undefined,
  bruttoPrAar: number | undefined,
  skalPreutfyllesMedBeregningsgrunnlag: boolean,
): string => {
  if (fordeltPrAar !== undefined) {
    return formatertEllerTomTekst(fordeltPrAar);
  }
  return skalPreutfyllesMedBeregningsgrunnlag && !nullOrUndefined(bruttoPrAar)
    ? formatertEllerTomTekst(bruttoPrAar)
    : '';
};

export const setArbeidsforholdInitialValues = (
  andel: FordelBeregningsgrunnlagAndel,
): FordelBeregningsgrunnlagArbeidAndelValues => ({
  arbeidsgiverId: andel.arbeidsforhold?.arbeidsgiverIdent ? andel.arbeidsforhold.arbeidsgiverIdent : '',
  eksternArbeidsforholdId: andel.arbeidsforhold?.eksternArbeidsforholdId
    ? andel.arbeidsforhold.eksternArbeidsforholdId
    : '',
  arbeidsforholdId: andel.arbeidsforhold?.arbeidsforholdId ? andel.arbeidsforhold.arbeidsforholdId : '',
  arbeidsperiodeFom: andel.arbeidsforhold ? andel.arbeidsforhold.startdato : '',
  arbeidsperiodeTom:
    andel.arbeidsforhold && andel.arbeidsforhold.opphoersdato !== null ? andel.arbeidsforhold.opphoersdato : '',
  arbeidsforholdType: andel.arbeidsforholdType,
});

export const setGenerellAndelsinfo = (
  andel: FordelBeregningsgrunnlagAndel,
  harKunYtelse: boolean,
  kodeverkSamling: KodeverkForPanel,
  arbeidsgiverOpplysningerPerId: ArbeidsgiverOpplysningerPerId,
): FordelBeregningsgrunnlagGenerellAndelValues => ({
  andel: createAndelnavn(andel, harKunYtelse, kodeverkSamling, arbeidsgiverOpplysningerPerId),
  aktivitetStatus: andel.aktivitetStatus,
  andelsnr: andel.andelsnr,
  nyAndel: false,
  kilde: andel.kilde ?? undefined,
  lagtTilAvSaksbehandler: andel.lagtTilAvSaksbehandler === true,
  inntektskategori: finnInntektskategorikode(andel),
  forrigeInntektskategori:
    !andel.inntektskategori || andel.inntektskategori === '-' ? undefined : andel.inntektskategori,
});

export const mapToBelop = (
  vilkårperiodeFieldIndex: number,
  field: FordelBeregningsgrunnlagAndelValues,
  fieldname: string,
  getValues: HentFeltverdi,
  index: number,
): number => {
  if (field.skalRedigereInntekt) {
    const fastsattBeløp = getValues(
      `FORDEL_BEREGNING_FORM.${vilkårperiodeFieldIndex}.${fieldname}.${index}.fastsattBelop`,
    );
    return fastsattBeløp ? removeSpacesFromNumber(fastsattBeløp) : 0;
  }
  return field.readOnlyBelop ? removeSpacesFromNumber(field.readOnlyBelop) : 0;
};
