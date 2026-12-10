import type { Aktsomhet } from './Aktsomhet';
import type { VedtakResultatType } from './VedtakResultatType';

//Mapping mellom KodeverkType og enums/union-types med verdier
type KodeverkEnumMap = {
  Aktsomhet: Aktsomhet;
  VedtakResultatType: VedtakResultatType;
};

type KodeverkType = keyof KodeverkEnumMap;

export type KodeverkTilbakeForPanel = {
  [K in KodeverkType]: KodeverkMedNavnTilbakekreving<K>[];
};

type KodeverkMedNavnTilbakekreving<T extends KodeverkType> = Readonly<{
  kode: KodeverkEnumMap[T];
  navn: string;
}>;
