import { TIDENES_ENDE } from '@navikt/ft-utils';

import type { RefusjonsandelDto, RefusjonsperiodeDto } from '../../../types/dataTypes';

export const erEndretRefusjonsperiode = (periode: RefusjonsperiodeDto, original: RefusjonsandelDto) =>
  !original.refusjonsperioder.some(
    opprinnelig =>
      opprinnelig.fom === periode.fom &&
      (opprinnelig.tom || TIDENES_ENDE) === periode.tom &&
      opprinnelig.refusjonPrMnd === periode.refusjonPrMnd,
  );
