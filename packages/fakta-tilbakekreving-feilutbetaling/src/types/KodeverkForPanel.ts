import { BehandlingArsakType, BehandlingResultatType } from '@navikt/ft-kodeverk';

import type { KonsekvensForYtelsen } from './KonsekvensForYtelsen';

//Mapping mellom KodeverkType og enums/union-types med verdier
type KodeverkEnumMap = {
  BehandlingÅrsakType: BehandlingArsakType;
  KonsekvensForYtelsen: KonsekvensForYtelsen;
  BehandlingResultatType: BehandlingResultatType;
};

type KodeverkType = keyof KodeverkEnumMap;

export type KodeverkForPanel = {
  [K in KodeverkType]: KodeverkMedNavn<K>[];
};

type KodeverkMedNavn<T extends KodeverkType> = Readonly<{
  kode: KodeverkEnumMap[T];
  navn: string;
}>;
