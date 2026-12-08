import type { RefusjonsandelDto, RefusjonsperiodeDto } from '../../types/dataTypes';

export type OverstyrRefusjonFormValues = {
  erOverstyring: boolean;
  begrunnelse: string;
  refusjonsandeler: RefusjonsAndelFormValues[];
};

export type RefusjonsAndelFormValues = Omit<RefusjonsandelDto, 'refusjonsperioder'> & {
  refusjonsperioder: RefusjonPeriode[];
};

export type RefusjonPeriode = Omit<RefusjonsperiodeDto, 'refusjonPrMnd' | 'tom'> & {
  opprinneligFom?: string;
  tom?: string;
  refusjonPrMnd: number | string | null | undefined;
};
