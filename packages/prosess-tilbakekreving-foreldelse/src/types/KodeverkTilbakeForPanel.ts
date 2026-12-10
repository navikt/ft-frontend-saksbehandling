import { ForeldelseVurderingType } from '@navikt/ft-kodeverk';

//Mapping mellom KodeverkType og enums/union-types med verdier
type KodeverkEnumMap = {
  ForeldelseVurderingType: ForeldelseVurderingType;
};

type KodeverkType = keyof KodeverkEnumMap;

export type KodeverkTilbakeForPanel = {
  [K in KodeverkType]: KodeverkMedNavnTilbakekreving<K>[];
};

type KodeverkMedNavnTilbakekreving<T extends KodeverkType> = Readonly<{
  kode: KodeverkEnumMap[T];
  navn: string;
}>;
