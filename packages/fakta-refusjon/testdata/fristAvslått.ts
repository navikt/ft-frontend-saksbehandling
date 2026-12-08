import type { RefusjonsandelDto } from '../src/types/dataTypes';

export const refusjonsandelerMedFristAvslått: RefusjonsandelDto[] = [
  {
    arbeidsgiverIdent: '888888888',
    kilde: 'INNTEKTSMELDING',
    journalpostId: '12416523',
    refusjonsperioder: [
      {
        fom: '2026-06-13',
        tom: '2026-08-31',
        refusjonPrMnd: 20000,
        refusjonUtfall: 'AVSLÅTT',
        overstyringÅrsak: 'IKKE_INNENFOR_FRIST',
      },
      {
        fom: '2026-09-01',
        tom: '9999-12-31',
        refusjonPrMnd: 10000,
        refusjonUtfall: 'INNVILGET',
      },
    ],
    erTilkommetAndel: false,
  },
];
