import type { AktivitetStatus, OpptjeningAktivitetType } from '@navikt/ft-types';

//Mapping mellom KodeverkType og enums/union-types med verdier
type KodeverkEnumMap = {
  AktivitetStatus: AktivitetStatus;
  OpptjeningAktivitetType: OpptjeningAktivitetType;
};

type KodeverkType = keyof KodeverkEnumMap;

export type KodeverkForPanel = {
  [K in KodeverkType]: KodeverkMedNavn<K>[];
};

type KodeverkMedNavn<T extends KodeverkType> = Readonly<{
  kode: KodeverkEnumMap[T];
  navn: string;
}>;
