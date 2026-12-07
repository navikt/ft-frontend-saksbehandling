import type { AksjonspunktStatus, AksjonspunktTilBekreftelse } from '@navikt/ft-types';

import type { RefusjonKilde, RefusjonUtfall, RefusjonUtfallÅrsak } from './dataTypes';

export type AksjonspunktRefusjon = {
  kode: 'OVERSTYR_REFUSJONSKRAV';
  status: AksjonspunktStatus;
  begrunnelse?: string;
  vurdertAv?: string;
  vurdertTidspunkt?: string;
};

export type OverstyrRefusjonskravSubmitType = AksjonspunktTilBekreftelse<'OVERSTYR_REFUSJONSKRAV'> & {
  overstyrteAndeler: {
    arbeidsgiverIdent: string;
    arbeidsforholdId?: string;
    kilde: RefusjonKilde;
    refusjonsperioder: {
      fom: string;
      tom: string;
      refusjonPrMnd: number;
      refusjonUtfall?: RefusjonUtfall;
      overstyringÅrsak?: RefusjonUtfallÅrsak;
    }[];
  }[];
  begrunnelse: string;
};
