import type { HendelseType } from '@navikt/ft-types';

import type { Aktsomhet } from '../kodeverk/aktsomhet';
import type { SærligGrunn } from '../kodeverk/særligGrunn';
import type { VilkårResultat } from '../kodeverk/vilkarResultat';

//Mapping mellom KodeverkType og enums/union-types med verdier
type KodeverkEnumMap = {
  Aktsomhet: Aktsomhet;
  HendelseType: HendelseType;
  SærligGrunn: SærligGrunn;
  VilkårResultat: VilkårResultat;
};

type KodeverkType = keyof KodeverkEnumMap;

export type KodeverkTilbakeForPanel = {
  [K in KodeverkType]: KodeverkMedNavnTilbakekreving<K>[];
};

export type KodeverkMedNavnTilbakekreving<T extends KodeverkType> = Readonly<{
  kode: KodeverkEnumMap[T];
  navn: string;
}>;
