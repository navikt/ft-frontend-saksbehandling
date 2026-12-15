import { TIDENES_ENDE } from '@navikt/ft-utils';

import type { RefusjonsandelDto } from '../src/types/dataTypes';

export const refusjonsandelerMedOpphørAvRefusjon: RefusjonsandelDto[] = [
  {
    arbeidsgiverIdent: '999999999',
    journalpostId: '123456789',
    kilde: 'INNTEKTSMELDING',
    refusjonsperioder: [
      {
        fom: '2025-01-01',
        tom: '2025-03-31',
        refusjonPrMnd: 42000,
        refusjonUtfall: 'INNVILGET',
      },
      {
        fom: '2025-04-01',
        tom: TIDENES_ENDE,
        refusjonPrMnd: 37500,
        refusjonUtfall: 'INNVILGET',
      },
    ],
  },
  {
    arbeidsgiverIdent: '777777777',
    journalpostId: '123456791',
    kilde: 'INNTEKTSMELDING',
    refusjonsperioder: [
      {
        fom: '2025-01-01',
        tom: '2025-03-31',
        refusjonPrMnd: 25000,
        refusjonUtfall: 'INNVILGET',
      },
      {
        fom: '2025-04-01',
        tom: TIDENES_ENDE,
        refusjonPrMnd: 0,
        refusjonUtfall: 'INNVILGET',
      },
    ],
  },
];
