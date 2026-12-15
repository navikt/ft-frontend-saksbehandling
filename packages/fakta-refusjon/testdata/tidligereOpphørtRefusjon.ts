import { TIDENES_ENDE } from '@navikt/ft-utils';

import type { RefusjonsandelDto } from '../src/types/dataTypes';

export const refusjonsandelerMedOpphørtRefusjon: RefusjonsandelDto[] = [
  {
    arbeidsgiverIdent: '999999999',
    journalpostId: '123456789',
    kilde: 'SAKSBEHANDLER',
    refusjonsperioder: [
      {
        fom: '2025-01-01',
        tom: '2025-02-28',
        refusjonPrMnd: 30000,
        refusjonUtfall: 'INNVILGET',
      },
      {
        fom: '2025-03-01',
        tom: '2025-03-31',
        refusjonPrMnd: 42000,
        refusjonUtfall: 'INNVILGET',
        overstyringÅrsak: 'UTMELDT',
      },
      {
        fom: '2025-04-01',
        tom: TIDENES_ENDE,
        refusjonPrMnd: 0,
        refusjonUtfall: 'INNVILGET',
        overstyringÅrsak: 'UTMELDT',
      },
    ],
  },
  {
    arbeidsgiverIdent: '777777777',
    journalpostId: '123456790',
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
