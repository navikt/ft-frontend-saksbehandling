import dayjs from 'dayjs';

import { isDateWithinInterval, ISO_DATE_FORMAT, sortPeriodsByFom, TIDENES_ENDE } from '@navikt/ft-utils';

import type { RefusjonKilde, RefusjonsandelDto, RefusjonsperiodeDto } from '../../types/dataTypes';
import type { RefusjonsAndelFormValues } from '../../types/formValues';

type UtledetRefusjonsperiode = RefusjonsperiodeDto & { kilde: RefusjonKilde };

export const utledRefusjonsperioder = (
  perioder: RefusjonsAndelFormValues['refusjonsperioder'],
  opprinneligAndel: RefusjonsandelDto,
): UtledetRefusjonsperiode[] => {
  const opprinneligePerioder = opprinneligAndel.refusjonsperioder
    .toSorted(sortPeriodsByFom)
    .map(periode => ({ ...periode, tom: periode.tom || TIDENES_ENDE }));
  const sisteOriginal = opprinneligePerioder.at(-1);

  return perioder.toSorted(sortPeriodsByFom).map((periode, index, sortertePerioder) => {
    const original = opprinneligePerioder.find(opprinnelig =>
      isDateWithinInterval(periode.fom)({
        ...opprinnelig,
        tom: opprinnelig === sisteOriginal ? TIDENES_ENDE : opprinnelig.tom,
      }),
    );
    const nestePeriode = sortertePerioder[index + 1];
    const refusjonPrMnd =
      periode.refusjonPrMnd === null || periode.refusjonPrMnd === undefined || periode.refusjonPrMnd === ''
        ? Number.NaN
        : Number(periode.refusjonPrMnd);
    const refusjonUtfall = periode.refusjonUtfall;

    if (!original) {
      return {
        ...periode,
        tom: '',
        refusjonPrMnd,
        kilde: opprinneligAndel.kilde,
        refusjonUtfall,
      };
    }

    const tom =
      nestePeriode &&
      isDateWithinInterval(nestePeriode.fom)({
        fom: periode.fom,
        tom: TIDENES_ENDE,
      })
        ? dayjs(nestePeriode.fom).subtract(1, 'day').format(ISO_DATE_FORMAT)
        : periode.tom || TIDENES_ENDE;

    if (
      periode.fom === original.fom &&
      tom === original.tom &&
      refusjonPrMnd === original.refusjonPrMnd &&
      (periode.overstyringÅrsak || undefined) === original.overstyringÅrsak
    ) {
      return { ...original, kilde: opprinneligAndel.kilde, refusjonUtfall };
    }

    return {
      ...original,
      fom: periode.fom,
      tom,
      refusjonPrMnd,
      kilde: 'SAKSBEHANDLER' as const,
      refusjonUtfall,
      overstyringÅrsak: periode.overstyringÅrsak,
    };
  });
};
