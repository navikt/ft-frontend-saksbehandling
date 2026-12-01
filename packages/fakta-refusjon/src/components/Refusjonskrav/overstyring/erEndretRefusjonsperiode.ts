import { TIDENES_ENDE } from '@navikt/ft-utils';

import type { RefusjonsandelDto } from '../../../types/dataTypes';
import type { RefusjonsAndelTilVisning } from '../formValues';

export const erEndretRefusjonsperiode = (
  periode: RefusjonsAndelTilVisning['refusjonsperioder'][number],
  original: RefusjonsandelDto,
) =>
  !original.refusjonsperioder.some(
    opprinnelig =>
      opprinnelig.fom === periode.fom &&
      (opprinnelig.tom || TIDENES_ENDE) === periode.tom &&
      opprinnelig.refusjonPrMnd === periode.refusjonPrMnd,
  );
