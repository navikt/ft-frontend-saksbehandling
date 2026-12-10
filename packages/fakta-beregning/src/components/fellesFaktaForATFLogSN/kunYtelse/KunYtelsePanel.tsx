import type {
  AndelForFaktaOmBeregning,
  ArbeidsgiverOpplysningerPerId,
  FaktaOmBeregning,
  KunYtelse,
} from '@navikt/ft-types';
import { formatCurrencyNoKr, removeSpacesFromNumber } from '@navikt/ft-utils';

import type { BrukersAndelValues, KunYtelseValues } from '../../../typer/FaktaBeregningTypes';
import type { FaktaBeregningTransformedValues } from '../../../typer/interface/BeregningFaktaAP';
import type { KodeverkForPanel } from '../../../typer/KodeverkForPanel';
import { setGenerellAndelsinfo } from '../BgFaktaUtils';
import { KunYtelseBesteberegning } from './KunYtelseBesteberegningPanel';
import { KunYtelseUtenBesteberegningPanel } from './KunYtelseUtenBesteberegningPanel';

export const brukersAndelFieldArrayName = 'brukersAndelBG';

interface Props {
  readOnly: boolean;
  isAksjonspunktClosed: boolean;
  skalViseInntektstabell?: boolean;
  kodeverkSamling: KodeverkForPanel;
  faktaOmBeregning: FaktaOmBeregning;
}

/**
 * KunYtelsePanel
 *
 * Presentasjonskomponent. Behandling av aksjonspunktet for fastsetting av bg for kun ytelse.
 */

export const KunYtelsePanel = ({
  readOnly,
  faktaOmBeregning,
  isAksjonspunktClosed,
  skalViseInntektstabell = true,
  kodeverkSamling,
}: Props) => {
  const { kunYtelse } = faktaOmBeregning;
  const skalSjekkeBesteberegning = kunYtelse?.fodendeKvinneMedDP;

  return (
    <div>
      {skalSjekkeBesteberegning && (
        <KunYtelseBesteberegning
          readOnly={readOnly}
          isAksjonspunktClosed={isAksjonspunktClosed}
          brukersAndelFieldArrayName={brukersAndelFieldArrayName}
          skalViseInntektstabell={skalViseInntektstabell}
          kodeverkSamling={kodeverkSamling}
        />
      )}
      {!skalSjekkeBesteberegning && skalViseInntektstabell && (
        <KunYtelseUtenBesteberegningPanel
          readOnly={readOnly}
          brukersAndelFieldArrayName={brukersAndelFieldArrayName}
          isAksjonspunktClosed={isAksjonspunktClosed}
          kodeverkSamling={kodeverkSamling}
        />
      )}
    </div>
  );
};

KunYtelsePanel.buildInitialValues = (
  kunYtelse: KunYtelse | undefined,
  faktaOmBeregningAndeler: AndelForFaktaOmBeregning[],
  arbeidsgiverOpplysningerPerId: ArbeidsgiverOpplysningerPerId,
  kodeverkSamling: KodeverkForPanel,
): KunYtelseValues => {
  if (!kunYtelse?.andeler || kunYtelse.andeler.length === 0) {
    return {};
  }
  const kunYtelseValues = kunYtelse.andeler.map<BrukersAndelValues>(andel => {
    const andelMedInfo = faktaOmBeregningAndeler.find(faktaAndel => faktaAndel.andelsnr === andel.andelsnr);
    if (!andelMedInfo) {
      throw new Error(`Finner ikke faktaAndel med andelsnr ${andel.andelsnr}`);
    }

    const fastsattBelop = andel.fastsattBelopPrMnd !== null ? formatCurrencyNoKr(andel.fastsattBelopPrMnd) : '';
    const generellAndelsinfo = setGenerellAndelsinfo(andelMedInfo, arbeidsgiverOpplysningerPerId, kodeverkSamling);
    return {
      ...generellAndelsinfo,
      inntektskategori: generellAndelsinfo.inntektskategori === '-' ? undefined : generellAndelsinfo.inntektskategori,
      fastsattBelop: fastsattBelop ?? '',
    };
  });
  const initialValues: KunYtelseValues = {
    [brukersAndelFieldArrayName]: kunYtelseValues,
  };
  if (kunYtelse.fodendeKvinneMedDP) {
    return {
      ...KunYtelseBesteberegning.buildInitialValues(kunYtelse),
      ...initialValues,
    };
  }
  return initialValues;
};

KunYtelsePanel.transformValues = (values: KunYtelseValues, kunYtelse: KunYtelse): FaktaBeregningTransformedValues => ({
  kunYtelseFordeling: {
    andeler: (values[brukersAndelFieldArrayName] ?? []).map(fieldValue => {
      if (!fieldValue.inntektskategori) {
        throw new Error(`Inntektskategori mangler for andel ${fieldValue.andel}`);
      }
      return {
        andelsnr: fieldValue.andelsnr,
        fastsattBeløp: removeSpacesFromNumber(fieldValue.fastsattBelop),
        inntektskategori: fieldValue.inntektskategori,
        nyAndel: fieldValue.nyAndel,
        lagtTilAvSaksbehandler: fieldValue.lagtTilAvSaksbehandler,
      };
    }),
    skalBrukeBesteberegning: kunYtelse.fodendeKvinneMedDP ? KunYtelseBesteberegning.transformValues(values) : null,
  },
});
