import type { RefusjonsperiodeDto } from '../../types/dataTypes';

export const erAvslåttEtterFrist = (periode: Pick<RefusjonsperiodeDto, 'utfall'>) => periode.utfall === 'AVSLÅTT';
