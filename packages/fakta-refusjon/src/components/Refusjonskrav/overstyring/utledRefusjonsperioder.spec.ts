import { TIDENES_ENDE } from '@navikt/ft-utils';

import { refusjonsandelerForTreArbeidsgivere } from '../../../../testdata/treArbeidsgivere';
import type { RefusjonsandelDto, RefusjonsperiodeDto } from '../../../types/dataTypes';
import type { RefusjonsAndelFormValues, RefusjonsAndelTilVisning } from '../formValues';
import { utledRefusjonsperioder } from './utledRefusjonsperioder';

type UtledetPeriode = RefusjonsAndelTilVisning['refusjonsperioder'][number];

describe('utledRefusjonsperioder', () => {
  it('beholder opprinnelig kilde ved uendret mottatt årsak og markerer et nytt årsaksvalg som overstyrt', () => {
    const andel = refusjonsandelerForTreArbeidsgivere[0];
    const original: RefusjonsperiodeDto = { ...andel.refusjonsperioder[0], overstyringÅrsak: 'UTMELDT' };
    const opprinneligAndel: RefusjonsandelDto = { ...andel, refusjonsperioder: [original] };

    expect(utledRefusjonsperioder([original], opprinneligAndel)[0].kilde).toBe('INNTEKTSMELDING');
    expect(
      utledRefusjonsperioder([{ ...original, overstyringÅrsak: 'ALLEREDE_DIREKTE_UTBETALT' }], opprinneligAndel)[0]
        .kilde,
    ).toBe('SAKSBEHANDLER');
  });

  it('beholder sluttdatoen når opprinnelige perioder slås sammen', () => {
    const andel = refusjonsandelerForTreArbeidsgivere[0];
    const perioder = utledRefusjonsperioder(
      [
        {
          ...andel.refusjonsperioder[0],
          tom: andel.refusjonsperioder[1].tom,
        },
      ],
      andel,
    );

    expect(perioder).toEqual([
      expect.objectContaining<Partial<UtledetPeriode>>({ fom: '2025-01-01', tom: '2025-06-30' }),
    ]);
  });

  it('holder periodene sammenhengende når en opprinnelig mellomgrense flyttes', () => {
    const andel = refusjonsandelerForTreArbeidsgivere[0];
    const perioder = utledRefusjonsperioder(
      [andel.refusjonsperioder[0], { ...andel.refusjonsperioder[1], fom: '2025-05-01' }],
      andel,
    );

    expect(perioder).toEqual([
      expect.objectContaining<Partial<UtledetPeriode>>({ fom: '2025-01-01', tom: '2025-04-30' }),
      expect.objectContaining<Partial<UtledetPeriode>>({ fom: '2025-05-01', tom: '2025-06-30' }),
    ]);
  });

  it.each(['2025-02-01', '2025-05-01', TIDENES_ENDE, undefined, ''])(
    'beholder flyttet siste tom %s og bruker tidenes ende når tom mangler',
    tom => {
      const andel = refusjonsandelerForTreArbeidsgivere[0];
      const original = andel.refusjonsperioder[0];
      const perioder = utledRefusjonsperioder([{ ...original, tom }], {
        ...andel,
        refusjonsperioder: [original],
      });

      expect(perioder[0].tom).toBe(tom || TIDENES_ENDE);
    },
  );

  it('utleder delperioder etter opprinnelig tom når sluttdatoen er flyttet frem', () => {
    const andel = refusjonsandelerForTreArbeidsgivere[0];
    const original = andel.refusjonsperioder[0];
    const perioder = utledRefusjonsperioder([original, { ...original, fom: '2025-04-01', tom: '2025-05-31' }], {
      ...andel,
      refusjonsperioder: [original],
    });

    expect(perioder).toEqual([
      expect.objectContaining<Partial<UtledetPeriode>>({ fom: '2025-01-01', tom: '2025-03-31' }),
      expect.objectContaining<Partial<UtledetPeriode>>({ fom: '2025-04-01', tom: '2025-05-31' }),
    ]);
  });

  it('bevarer faktiske utfall uavhengig av beløp når en periode deles', () => {
    const andel = refusjonsandelerForTreArbeidsgivere[0];
    const original: RefusjonsperiodeDto = { ...andel.refusjonsperioder[0], refusjonUtfall: 'INNVILGET' };
    const perioder = utledRefusjonsperioder(
      [
        { ...original, refusjonPrMnd: 50000, refusjonUtfall: 'AVSLÅTT' },
        { ...original, fom: '2025-02-01', refusjonPrMnd: 0, refusjonUtfall: undefined },
      ],
      { ...andel, refusjonsperioder: [original] },
    );

    expect(perioder).toEqual([
      expect.objectContaining<Partial<UtledetPeriode>>({
        fom: '2025-01-01',
        tom: '2025-01-31',
        refusjonUtfall: 'AVSLÅTT',
      }),
      expect.objectContaining<Partial<UtledetPeriode>>({
        fom: '2025-02-01',
        tom: '2025-03-31',
        refusjonUtfall: undefined,
      }),
    ]);
  });

  it.each([
    { opprinneligBeløp: 42000, beløp: 0 },
    { opprinneligBeløp: 42000, beløp: '0' },
    { opprinneligBeløp: 42000, beløp: '0.00' },
    { opprinneligBeløp: 0, beløp: 0 },
  ] satisfies {
    opprinneligBeløp: RefusjonsperiodeDto['refusjonPrMnd'];
    beløp: RefusjonsAndelFormValues['refusjonsperioder'][number]['refusjonPrMnd'];
  }[])(
    'bevarer utfallet for beløpet $beløp når opprinnelig beløp er $opprinneligBeløp',
    ({ opprinneligBeløp, beløp }) => {
      const andel = refusjonsandelerForTreArbeidsgivere[0];
      const original: RefusjonsperiodeDto = {
        ...andel.refusjonsperioder[0],
        refusjonPrMnd: opprinneligBeløp,
        refusjonUtfall: 'INNVILGET',
      };

      const perioder = utledRefusjonsperioder([{ ...original, refusjonPrMnd: beløp }], {
        ...andel,
        refusjonsperioder: [original],
      });

      expect(perioder[0].refusjonUtfall).toBe('INNVILGET');
      expect(original.refusjonUtfall).toBe('INNVILGET');
    },
  );

  it.each([null, undefined, '', 'ugyldig', 0.01])('bevarer utfallet når beløpet er %s og ikke nullbeløp', beløp => {
    const andel = refusjonsandelerForTreArbeidsgivere[0];
    const original: RefusjonsperiodeDto = { ...andel.refusjonsperioder[0], refusjonUtfall: 'INNVILGET' };

    const perioder = utledRefusjonsperioder([{ ...original, refusjonPrMnd: beløp }], {
      ...andel,
      refusjonsperioder: [original],
    });

    expect(perioder[0].refusjonUtfall).toBe('INNVILGET');
  });
});
