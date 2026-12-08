import type { RefusjonsandelDto } from '../types/dataTypes';
import type { RefusjonsAndelFormValues } from '../types/formValues';

export const refusjonsandelNøkkel = ({
  arbeidsgiverIdent,
  arbeidsforholdId,
  kilde,
}: Pick<RefusjonsandelDto | RefusjonsAndelFormValues, 'arbeidsgiverIdent' | 'arbeidsforholdId' | 'kilde'>) =>
  JSON.stringify([arbeidsgiverIdent, arbeidsforholdId, kilde]);
