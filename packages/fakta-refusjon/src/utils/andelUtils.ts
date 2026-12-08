import type { ArbeidsgiverOpplysningerPerId } from '@navikt/ft-types';
import { formaterArbeidsgiver, notEmpty } from '@navikt/ft-utils';

import type { RefusjonsandelDto } from '../types/dataTypes';
import type { RefusjonsAndelFormValues } from '../types/formValues';

export const refusjonsandelNøkkel = ({
  arbeidsgiverIdent,
  arbeidsforholdId,
  kilde,
}: Pick<RefusjonsandelDto | RefusjonsAndelFormValues, 'arbeidsgiverIdent' | 'arbeidsforholdId' | 'kilde'>) =>
  JSON.stringify([arbeidsgiverIdent, arbeidsforholdId, kilde]);

export const finnOpprinneligAndel = (
  andel: Omit<RefusjonsandelDto, 'refusjonsperioder'>,
  opprinneligeAndeler: RefusjonsandelDto[],
) => notEmpty(opprinneligeAndeler.find(original => refusjonsandelNøkkel(original) === refusjonsandelNøkkel(andel)));

export const formaterAndelNavn =
  (arbeidsgiverOpplysningerPerId: ArbeidsgiverOpplysningerPerId) => (andel: RefusjonsandelDto) => {
    const arbeidsgiverOpplysninger = arbeidsgiverOpplysningerPerId[andel.arbeidsgiverIdent];
    const arbeidsforholdIdSuffiks = andel.arbeidsforholdId ? `...${andel.arbeidsforholdId.slice(-4)}` : '';
    return arbeidsgiverOpplysninger?.navn
      ? formaterArbeidsgiver(arbeidsgiverOpplysninger, andel.arbeidsforholdId)
      : `${andel.arbeidsgiverIdent}${arbeidsforholdIdSuffiks}`;
  };
