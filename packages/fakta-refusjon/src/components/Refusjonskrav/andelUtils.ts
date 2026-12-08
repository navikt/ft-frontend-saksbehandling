import { hasValidDate, required } from '@navikt/ft-form-validators';
import type { ArbeidsgiverOpplysningerPerId } from '@navikt/ft-types';
import { formaterArbeidsgiver, notEmpty, TIDENES_ENDE } from '@navikt/ft-utils';

import type { RefusjonsandelDto } from '../../types/dataTypes';
import type { RefusjonsAndelFormValues, RefusjonsAndelTilVisning } from './formValues';
import { utledRefusjonsperioder } from './overstyring/utledRefusjonsperioder';

export const refusjonsandelNøkkel = ({
  arbeidsgiverIdent,
  arbeidsforholdId,
  kilde,
}: Omit<RefusjonsandelDto, 'refusjonsperioder'>) => JSON.stringify([arbeidsgiverIdent, arbeidsforholdId, kilde]);

export const finnOpprinneligAndel = (
  andel: Omit<RefusjonsandelDto, 'refusjonsperioder'>,
  opprinneligeAndeler: RefusjonsandelDto[],
) => notEmpty(opprinneligeAndeler.find(original => refusjonsandelNøkkel(original) === refusjonsandelNøkkel(andel)));

export const utledAndelerTilVisning = (
  andeler: RefusjonsAndelFormValues[],
  refusjonsandeler: RefusjonsandelDto[],
): RefusjonsAndelTilVisning[] =>
  andeler.map(andel => ({
    ...andel,
    refusjonsperioder: utledRefusjonsperioder(
      andel.refusjonsperioder,
      finnOpprinneligAndel(andel, refusjonsandeler),
    ).filter(
      periode =>
        Number.isFinite(periode.refusjonPrMnd) &&
        !required(periode.fom) &&
        !required(periode.tom) &&
        !hasValidDate(periode.fom) &&
        (periode.tom === TIDENES_ENDE || !hasValidDate(periode.tom)) &&
        periode.fom <= periode.tom,
    ),
  }));

export const formaterAndelNavn =
  (arbeidsgiverOpplysningerPerId: ArbeidsgiverOpplysningerPerId) => (andel: RefusjonsandelDto) => {
    const arbeidsgiverOpplysninger = arbeidsgiverOpplysningerPerId[andel.arbeidsgiverIdent];
    const arbeidsforholdIdSuffiks = andel.arbeidsforholdId ? `...${andel.arbeidsforholdId.slice(-4)}` : '';
    return arbeidsgiverOpplysninger?.navn
      ? formaterArbeidsgiver(arbeidsgiverOpplysninger, andel.arbeidsforholdId)
      : `${andel.arbeidsgiverIdent}${arbeidsforholdIdSuffiks}`;
  };
