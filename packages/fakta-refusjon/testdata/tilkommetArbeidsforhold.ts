import { TIDENES_ENDE } from '@navikt/ft-utils';

import type { RefusjonsandelDto } from '../src/types/dataTypes';

export const refusjonsandelerMedTilkommetArbeidsforhold: RefusjonsandelDto[] = [
  {
    arbeidsgiverIdent: '999999999',
    journalpostId: '12416525',
    kilde: 'INNTEKTSMELDING',
    erTilkommetAndel: false,
    refusjonsperioder: [
      {
        fom: '2026-10-05',
        tom: '2026-12-04',
        refusjonPrMnd: 20000,
        refusjonUtfall: 'INNVILGET',
      },
      {
        fom: '2026-12-05',
        tom: TIDENES_ENDE,
        refusjonPrMnd: 15000,
        refusjonUtfall: 'INNVILGET',
      },
    ],
  },
  {
    arbeidsgiverIdent: '888888888',
    journalpostId: '12416526',
    kilde: 'INNTEKTSMELDING',
    erTilkommetAndel: true,
    refusjonsperioder: [
      {
        fom: '2026-11-09',
        tom: '2027-01-08',
        refusjonPrMnd: 10000,
        refusjonUtfall: 'INNVILGET',
      },
      {
        fom: '2027-01-09',
        tom: TIDENES_ENDE,
        refusjonPrMnd: 5000,
        refusjonUtfall: 'INNVILGET',
      },
    ],
  },
];
