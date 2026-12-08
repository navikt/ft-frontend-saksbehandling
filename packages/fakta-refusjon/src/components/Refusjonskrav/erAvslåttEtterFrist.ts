import type { RefusjonsperiodeDto } from '../../types/dataTypes';

export const erAvslåttEtterFrist = (periode: Pick<RefusjonsperiodeDto, 'refusjonUtfall'>) =>
  periode.refusjonUtfall === 'AVSLÅTT';
