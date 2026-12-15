import dayjs from 'dayjs';

import { hasValidDate, required } from '@navikt/ft-form-validators';
import { addDaysToDate, sortPeriodsByFom, TIDENES_ENDE } from '@navikt/ft-utils';

import type { RefusjonsandelDto, RefusjonsperiodeDto, RefusjonUtfallÅrsak } from '../../types/dataTypes';
import type { RefusjonPeriode, RefusjonsAndelFormValues } from '../../types/formValues';
import { refusjonsandelNøkkel } from '../andelUtils';

export const finnSisteOpphørbarePeriode = (andel: RefusjonsandelDto) => {
  const siste = andel.refusjonsperioder.toSorted(sortPeriodsByFom).at(-1);
  return siste && siste.refusjonPrMnd > 0 && siste.refusjonUtfall !== 'AVSLÅTT' && siste.fom < TIDENES_ENDE
    ? siste
    : undefined;
};

export const utledPerioderUtenOpphør = (andel: RefusjonsandelDto): RefusjonsperiodeDto[] | undefined => {
  const perioder = andel.refusjonsperioder.toSorted(sortPeriodsByFom);
  const opphør = perioder.at(-1);
  const forrige = perioder.at(-2);
  if (
    andel.kilde !== 'SAKSBEHANDLER' ||
    !opphør ||
    opphør.refusjonPrMnd !== 0 ||
    opphør.refusjonUtfall !== 'INNVILGET' ||
    !erGyldigÅrsak(opphør.overstyringÅrsak) ||
    (opphør.tom || TIDENES_ENDE) !== TIDENES_ENDE ||
    !forrige ||
    forrige.refusjonPrMnd <= 0 ||
    !forrige.refusjonUtfall ||
    forrige.refusjonUtfall === 'AVSLÅTT' ||
    !forrige.tom ||
    addDaysToDate(forrige.tom, 1) !== opphør.fom
  ) {
    return undefined;
  }
  return perioder.slice(0, -1).map(periode =>
    periode === forrige
      ? {
          ...periode,
          tom: TIDENES_ENDE,
          overstyringÅrsak: periode.overstyringÅrsak ?? opphør.overstyringÅrsak,
        }
      : periode,
  );
};

export const utledOpphørsgrunnlag = (perioder: RefusjonPeriode[], original: RefusjonsandelDto): RefusjonsandelDto => {
  const opprinnelige = original.refusjonsperioder.toSorted(sortPeriodsByFom);
  const sorterte = perioder.toSorted(sortPeriodsByFom);
  const erUendret =
    sorterte.length === opprinnelige.length &&
    sorterte.every((periode, index) => erSammePeriode(periode, opprinnelige[index]));
  const perioderUtenOpphør = erUendret ? undefined : utledPerioderUtenOpphør(original);
  return perioderUtenOpphør ? { ...original, refusjonsperioder: perioderUtenOpphør } : original;
};

export const opphørsdatoGrenser = (sistePeriode: RefusjonsperiodeDto) => ({
  fom: addDaysToDate(sistePeriode.fom, 1),
  tom: !sistePeriode.tom || sistePeriode.tom === TIDENES_ENDE ? TIDENES_ENDE : addDaysToDate(sistePeriode.tom, 1),
});

export const finnSisteValgbareOpphørsdato = (tom?: string) =>
  tom && tom !== TIDENES_ENDE ? dayjs(tom).toDate() : undefined;

export const erGyldigOpphørsdato = (fom: string, sistePeriode: RefusjonsperiodeDto) => {
  const grenser = opphørsdatoGrenser(sistePeriode);
  return !required(fom) && !hasValidDate(fom) && fom >= grenser.fom && fom <= grenser.tom;
};

export const erGyldigOpphør = (perioder: RefusjonPeriode[], original: RefusjonsandelDto) => {
  const grunnlag = utledOpphørsgrunnlag(perioder, original);
  if (!erGyldigOpphørsutkast(perioder, grunnlag)) {
    return false;
  }
  if (perioder.length <= grunnlag.refusjonsperioder.length) {
    return true;
  }
  const siste = finnSisteOpphørbarePeriode(grunnlag);
  const opphør = finnNyttOpphør(perioder);
  return !!siste && !!opphør && erGyldigOpphørsdato(opphør.fom, siste) && erGyldigÅrsak(opphør.overstyringÅrsak);
};

export const erGyldigOpphørsutkast = (perioder: RefusjonPeriode[], original: RefusjonsandelDto) => {
  const grunnlag = utledOpphørsgrunnlag(perioder, original);
  const opprinnelige = grunnlag.refusjonsperioder.toSorted(sortPeriodsByFom);
  const sorterte = perioder.toSorted(sortPeriodsByFom);

  if (sorterte.length === opprinnelige.length) {
    return sorterte.every((periode, index) => erSammePeriode(periode, opprinnelige[index]));
  }

  const siste = finnSisteOpphørbarePeriode(grunnlag);
  const opphør = finnNyttOpphør(sorterte);
  if (!siste || !opphør) {
    return false;
  }

  const harÉnNyPeriode = sorterte.length === opprinnelige.length + 1;
  const erLøpendeNullperiode = opphør.refusjonPrMnd === 0 && opphør.tom === TIDENES_ENDE;
  const harGyldigUtfall = opphør.refusjonUtfall === 'INNVILGET';
  const harGyldigOppgittÅrsak = !opphør.overstyringÅrsak || erGyldigÅrsak(opphør.overstyringÅrsak);
  if (!harÉnNyPeriode || !erLøpendeNullperiode || !harGyldigUtfall || !harGyldigOppgittÅrsak) {
    return false;
  }

  const delerSisteOpprinneligePeriode =
    erGyldigOpphørsdato(opphør.fom, siste) && opphør.fom <= (siste.tom || TIDENES_ENDE);
  const eksisterende = sorterte.filter(periode => periode !== opphør);
  return opprinnelige.every((periode, index) =>
    erSammePeriode(eksisterende[index], {
      ...periode,
      overstyringÅrsak:
        periode === siste && delerSisteOpprinneligePeriode ? opphør.overstyringÅrsak : periode.overstyringÅrsak,
    }),
  );
};

export const erGyldigeOpphør = (
  andeler: RefusjonsAndelFormValues[],
  opprinneligeAndeler: RefusjonsandelDto[],
  valider = erGyldigOpphør,
) =>
  andeler.length === opprinneligeAndeler.length &&
  opprinneligeAndeler.every(original => {
    const tilhørendeAndeler = andeler.filter(andel => refusjonsandelNøkkel(andel) === refusjonsandelNøkkel(original));
    return tilhørendeAndeler.length === 1 && valider(tilhørendeAndeler[0].refusjonsperioder, original);
  });

const finnNyttOpphør = (perioder: RefusjonPeriode[]) =>
  perioder.find(periode => periode.opprinneligFom === '') ?? perioder.toSorted(sortPeriodsByFom).at(-1);

const erSammePeriode = (periode: RefusjonPeriode, original: RefusjonsperiodeDto) =>
  periode.fom === original.fom &&
  (periode.tom || TIDENES_ENDE) === (original.tom || TIDENES_ENDE) &&
  periode.refusjonPrMnd === original.refusjonPrMnd &&
  periode.refusjonUtfall === original.refusjonUtfall &&
  periode.overstyringÅrsak === original.overstyringÅrsak;

const erGyldigÅrsak = (årsak?: RefusjonUtfallÅrsak) =>
  årsak === 'IKKE_INNENFOR_FRIST' || årsak === 'UTMELDT' || årsak === 'ALLEREDE_DIREKTE_UTBETALT';
