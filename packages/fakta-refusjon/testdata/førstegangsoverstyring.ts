import { TIDENES_ENDE } from '@navikt/ft-utils';

import type { RefusjonsandelDto } from '../src/types/dataTypes';

export const refusjonsandelerMedFørstegangsoverstyring: RefusjonsandelDto[] = [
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
    arbeidsgiverIdent: '888888888',
    journalpostId: '123456790',
    kilde: 'INNTEKTSMELDING',
    refusjonsperioder: [
      {
        fom: '2025-02-01',
        tom: TIDENES_ENDE,
        refusjonPrMnd: 32000,
        refusjonUtfall: 'INNVILGET',
      },
    ],
  },
  {
    arbeidsgiverIdent: '777777777',
    kilde: 'INNTEKTSMELDING',
    refusjonsperioder: [
      {
        fom: '2025-03-01',
        tom: TIDENES_ENDE,
        refusjonPrMnd: 28000,
        refusjonUtfall: 'INNVILGET',
      },
    ],
  },
];
