import type { RefusjonsandelDto } from '../types/dataTypes';
import type { RefusjonsAndelFormValues } from '../types/formValues';

export const refusjonsandelNøkkel = ({
  arbeidsgiverIdent,
  arbeidsforholdId,
  kilde,
}: Pick<RefusjonsandelDto | RefusjonsAndelFormValues, 'arbeidsgiverIdent' | 'arbeidsforholdId' | 'kilde'>) =>
  JSON.stringify([arbeidsgiverIdent, arbeidsforholdId, kilde]);

export const finnRefusjonsstart = (andel: RefusjonsandelDto) =>
  andel.refusjonsperioder.reduce<string | undefined>(
    (første, periode) => (!første || periode.fom < første ? periode.fom : første),
    undefined,
  );

export const sammenlignAndelerEtterRefusjonsstart = (a: RefusjonsandelDto, b: RefusjonsandelDto) => {
  const aStart = finnRefusjonsstart(a);
  const bStart = finnRefusjonsstart(b);
  if (aStart === undefined || bStart === undefined) {
    return aStart === bStart ? 0 : aStart === undefined ? 1 : -1;
  }
  return aStart.localeCompare(bStart, 'nb');
};
