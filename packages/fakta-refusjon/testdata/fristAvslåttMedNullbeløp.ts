import type { RefusjonsandelDto } from '../src/types/dataTypes';

export const refusjonsandelerMedFristAvslåttMedNullbeløp: RefusjonsandelDto[] = [
  {
    arbeidsgiverIdent: '999999999',
    journalpostId: '123456789',
    kilde: 'INNTEKTSMELDING',
    refusjonsperioder: [
      {
        fom: '2025-01-01',
        tom: '2025-03-31',
        refusjonPrMnd: 0,
        refusjonUtfall: 'AVSLÅTT',
      },
      {
        fom: '2025-04-01',
        tom: '2025-06-30',
        refusjonPrMnd: 37500,
        refusjonUtfall: 'INNVILGET',
      },
    ],
  },
];
