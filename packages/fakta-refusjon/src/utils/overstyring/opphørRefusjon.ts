import { hasValidDate, required } from '@navikt/ft-form-validators';
import { addDaysToDate, sortPeriodsByFom, TIDENES_ENDE } from '@navikt/ft-utils';

import type { RefusjonsandelDto, RefusjonsperiodeDto, RefusjonUtfallÅrsak } from '../../types/dataTypes';
import type { RefusjonPeriode } from '../../types/formValues';

export const finnSisteOpphørbarePeriode = (andel: RefusjonsandelDto) => {
  const siste = andel.refusjonsperioder.toSorted(sortPeriodsByFom).at(-1);
  return siste && siste.refusjonPrMnd > 0 && siste.refusjonUtfall !== 'AVSLÅTT' && siste.fom < TIDENES_ENDE
    ? siste
    : undefined;
};

export const opphørsdatoGrenser = (sistePeriode: RefusjonsperiodeDto) => ({
  fom: addDaysToDate(sistePeriode.fom, 1),
  tom: !sistePeriode.tom || sistePeriode.tom === TIDENES_ENDE ? TIDENES_ENDE : addDaysToDate(sistePeriode.tom, 1),
});

export const erGyldigOpphørsdato = (fom: string, sistePeriode: RefusjonsperiodeDto) => {
  const grenser = opphørsdatoGrenser(sistePeriode);
  return !required(fom) && !hasValidDate(fom) && fom >= grenser.fom && fom <= grenser.tom;
};

export const erGyldigOpphør = (perioder: RefusjonPeriode[], original: RefusjonsandelDto) => {
  const opprinnelige = original.refusjonsperioder.toSorted(sortPeriodsByFom);
  const sorterte = perioder.toSorted(sortPeriodsByFom);

  if (sorterte.length === opprinnelige.length) {
    return sorterte.every((periode, index) => erSammePeriode(periode, opprinnelige[index]));
  }

  const siste = finnSisteOpphørbarePeriode(original);
  const opphør = sorterte.at(-1);
  if (
    !siste ||
    !opphør ||
    sorterte.length !== opprinnelige.length + 1 ||
    !erGyldigOpphørsdato(opphør.fom, siste) ||
    opphør.refusjonPrMnd !== 0 ||
    opphør.tom !== TIDENES_ENDE ||
    opphør.refusjonUtfall !== 'INNVILGET' ||
    !erGyldigÅrsak(opphør.overstyringÅrsak)
  ) {
    return false;
  }

  return opprinnelige.every((periode, index) =>
    erSammePeriode(sorterte[index], {
      ...periode,
      overstyringÅrsak:
        periode === siste && opphør.fom <= (siste.tom || TIDENES_ENDE)
          ? opphør.overstyringÅrsak
          : periode.overstyringÅrsak,
    }),
  );
};

const erSammePeriode = (periode: RefusjonPeriode, original: RefusjonsperiodeDto) =>
  periode.fom === original.fom &&
  (periode.tom || TIDENES_ENDE) === (original.tom || TIDENES_ENDE) &&
  periode.refusjonPrMnd === original.refusjonPrMnd &&
  periode.refusjonUtfall === original.refusjonUtfall &&
  periode.overstyringÅrsak === original.overstyringÅrsak;

const erGyldigÅrsak = (årsak?: RefusjonUtfallÅrsak) =>
  årsak === 'IKKE_INNENFOR_FRIST' || årsak === 'UTMELDT' || årsak === 'ALLEREDE_DIREKTE_UTBETALT';
