import { TIDENES_ENDE } from '@navikt/ft-utils';

import type { RefusjonsandelDto, RefusjonsperiodeDto } from '../../types/dataTypes';
import type { RefusjonPeriode } from '../../types/formValues';
import { erGyldigOpphør, erGyldigOpphørsutkast, finnSisteOpphørbarePeriode } from './opphørRefusjon';
import { utledRefusjonsperioder } from './utledRefusjonsperioder';

const original: RefusjonsandelDto = {
  arbeidsgiverIdent: '999999999',
  kilde: 'INNTEKTSMELDING',
  refusjonsperioder: [
    { fom: '2025-01-01', tom: '2025-03-31', refusjonPrMnd: 20000, refusjonUtfall: 'INNVILGET' },
    { fom: '2025-04-01', tom: '2025-06-30', refusjonPrMnd: 10000, refusjonUtfall: 'REDUSERT' },
  ],
};

describe('opphørRefusjon', () => {
  it.each([undefined, 'UTMELDT'] as const)(
    'godtar reversering av tidligere opphør med opprinnelig årsak %s uten andre endringer',
    overstyringÅrsak => {
      const andel: RefusjonsandelDto = {
        ...original,
        kilde: 'SAKSBEHANDLER',
        refusjonsperioder: [
          original.refusjonsperioder[0],
          { ...original.refusjonsperioder[1], overstyringÅrsak },
          {
            fom: '2025-07-01',
            tom: TIDENES_ENDE,
            refusjonPrMnd: 0,
            refusjonUtfall: 'INNVILGET',
            overstyringÅrsak: 'UTMELDT',
          },
        ],
      };
      const reversertePerioder: RefusjonPeriode[] = [
        original.refusjonsperioder[0],
        { ...original.refusjonsperioder[1], tom: TIDENES_ENDE, overstyringÅrsak: 'UTMELDT' },
      ];

      expect(erGyldigOpphørsutkast(reversertePerioder, andel)).toBe(true);
      expect(erGyldigOpphør(reversertePerioder, andel)).toBe(true);
      expect(
        erGyldigOpphør(
          reversertePerioder.map((periode, index) => (index === 0 ? { ...periode, refusjonPrMnd: 1 } : periode)),
          andel,
        ),
      ).toBe(false);

      const nyePerioder: RefusjonPeriode[] = [
        ...reversertePerioder,
        { ...andel.refusjonsperioder[2], opprinneligFom: '', fom: '2025-08-01' },
      ];
      expect(erGyldigOpphørsutkast(nyePerioder, andel)).toBe(true);
      expect(erGyldigOpphør(nyePerioder, andel)).toBe(true);
      const utenDato = nyePerioder.map(periode => (periode.opprinneligFom === '' ? { ...periode, fom: '' } : periode));
      expect(erGyldigOpphørsutkast(utenDato, andel)).toBe(true);
      expect(erGyldigOpphør(utenDato, andel)).toBe(false);
      const utenÅrsak = nyePerioder.map((periode, index) =>
        index === 0 ? periode : { ...periode, overstyringÅrsak: undefined },
      );
      expect(erGyldigOpphørsutkast(utenÅrsak, andel)).toBe(true);
      expect(erGyldigOpphør(utenÅrsak, andel)).toBe(false);
      expect(erGyldigOpphør([{ ...nyePerioder[0], refusjonPrMnd: 1 }, ...nyePerioder.slice(1)], andel)).toBe(false);
    },
  );

  it.each(['', '01.', '2025-07-02', '2025-05-01'])(
    'godtar redigerbare felt i utkast fra %s uten å tillate innsending eller endret historikk',
    fom => {
      const perioder: RefusjonPeriode[] = [
        ...original.refusjonsperioder,
        {
          opprinneligFom: '',
          fom,
          tom: TIDENES_ENDE,
          refusjonPrMnd: 0,
          refusjonUtfall: 'INNVILGET',
        },
      ];

      expect(erGyldigOpphørsutkast(perioder, original)).toBe(true);
      expect(erGyldigOpphør(perioder, original)).toBe(false);
      expect(
        erGyldigOpphørsutkast(
          perioder.map((periode, index) => (index === 0 ? { ...periode, refusjonPrMnd: 1 } : periode)),
          original,
        ),
      ).toBe(false);
    },
  );

  it.each([
    { fom: '2025-04-01', gyldig: false },
    { fom: '2025-04-02', gyldig: true },
    { fom: '2025-06-30', gyldig: true },
    { fom: '2025-07-01', gyldig: true },
    { fom: '2025-07-02', gyldig: false },
    { fom: '', gyldig: false },
    { fom: 'ugyldig', gyldig: false },
    { fom: '2025-02-30', gyldig: false },
  ])('validerer opphør fra $fom: $gyldig', ({ fom, gyldig }) => {
    expect(erGyldigOpphør(lagOpphør(fom), original)).toBe(gyldig);
  });

  it('deler bare siste periode og bevarer beløp og utfall før opphøret', () => {
    const perioder = lagOpphør('2025-05-01');
    expect(erGyldigOpphør(perioder.toReversed(), original)).toBe(true);
    expect(utledRefusjonsperioder(perioder, original)).toEqual([
      { ...original.refusjonsperioder[0], kilde: 'INNTEKTSMELDING' },
      {
        ...original.refusjonsperioder[1],
        tom: '2025-04-30',
        overstyringÅrsak: 'UTMELDT',
        kilde: 'SAKSBEHANDLER',
      },
      {
        fom: '2025-05-01',
        tom: TIDENES_ENDE,
        refusjonPrMnd: 0,
        refusjonUtfall: 'INNVILGET',
        overstyringÅrsak: 'UTMELDT',
        kilde: 'SAKSBEHANDLER',
      },
    ]);
  });

  it('beholder originalen uendret når opphøret starter dagen etter siste sluttdato', () => {
    const perioder = lagOpphør('2025-07-01');
    expect(erGyldigOpphør(perioder, original)).toBe(true);
    expect(utledRefusjonsperioder(perioder, original).slice(0, 2)).toEqual(
      original.refusjonsperioder.map(periode => ({ ...periode, kilde: original.kilde })),
    );
  });

  it.each([undefined, '', TIDENES_ENDE])('tillater opphør av løpende siste periode med tom %s', tom => {
    const andel: RefusjonsandelDto = {
      ...original,
      refusjonsperioder: original.refusjonsperioder.map((periode, index) =>
        index === 1 ? { ...periode, tom: tom ?? TIDENES_ENDE } : periode,
      ),
    };
    const perioder = lagOpphør('2030-01-01').map<RefusjonPeriode>((periode, index) =>
      index === 1 ? { ...periode, tom, overstyringÅrsak: 'UTMELDT' } : periode,
    );
    expect(erGyldigOpphør(perioder, andel)).toBe(true);
  });

  it.each([{ refusjonPrMnd: 0 }, { refusjonUtfall: 'AVSLÅTT' }] satisfies Partial<RefusjonsperiodeDto>[])(
    'tillater ikke opphør når siste periode er %j',
    endring => {
      const andel: RefusjonsandelDto = {
        ...original,
        refusjonsperioder: [original.refusjonsperioder[1], original.refusjonsperioder[0]].map(periode =>
          periode.fom === '2025-04-01' ? { ...periode, ...endring } : periode,
        ),
      };
      expect(finnSisteOpphørbarePeriode(andel)).toBeUndefined();
      expect(erGyldigOpphør(lagOpphør('2025-05-01'), andel)).toBe(false);
      expect(erGyldigOpphør(andel.refusjonsperioder, andel)).toBe(true);
    },
  );

  it('finner ingen opphørbar periode når andelen er tom', () => {
    expect(finnSisteOpphørbarePeriode({ ...original, refusjonsperioder: [] })).toBeUndefined();
  });

  it.each([
    { index: 0, endring: { fom: '2025-01-02' } },
    { index: 0, endring: { tom: '2025-03-30' } },
    { index: 0, endring: { refusjonPrMnd: 1 } },
    { index: 0, endring: { refusjonUtfall: 'REDUSERT' } },
    { index: 0, endring: { overstyringÅrsak: 'UTMELDT' } },
    { index: 1, endring: { tom: TIDENES_ENDE } },
    { index: 1, endring: { overstyringÅrsak: 'ALLEREDE_DIREKTE_UTBETALT' } },
    { index: 2, endring: { refusjonPrMnd: 1 } },
    { index: 2, endring: { refusjonPrMnd: undefined } },
    { index: 2, endring: { refusjonUtfall: 'AVSLÅTT' } },
    { index: 2, endring: { tom: '2025-12-31' } },
    { index: 2, endring: { overstyringÅrsak: undefined } },
  ] satisfies { index: number; endring: Partial<RefusjonPeriode> }[])(
    'avviser andre endringer i periode $index: $endring',
    ({ index, endring }) => {
      const perioder = lagOpphør('2025-05-01');
      perioder[index] = { ...perioder[index], ...endring };
      expect(erGyldigOpphør(perioder, original)).toBe(false);
    },
  );

  it('avviser sletting og flere nye perioder', () => {
    const perioder = lagOpphør('2025-05-01');
    expect(erGyldigOpphør(perioder.slice(1), original)).toBe(false);
    expect(erGyldigOpphør([...perioder, { ...perioder[2], fom: '2025-06-01' }], original)).toBe(false);
  });

  it('godtar uendrede bekreftede perioder, men ikke endring av en eksisterende årsak', () => {
    const andel: RefusjonsandelDto = {
      ...original,
      kilde: 'SAKSBEHANDLER',
      refusjonsperioder: original.refusjonsperioder.map(periode => ({ ...periode, overstyringÅrsak: 'UTMELDT' })),
    };
    expect(erGyldigOpphør(andel.refusjonsperioder, andel)).toBe(true);
    expect(
      erGyldigOpphør(
        andel.refusjonsperioder.map(periode => ({ ...periode, overstyringÅrsak: 'ALLEREDE_DIREKTE_UTBETALT' })),
        andel,
      ),
    ).toBe(false);
  });
});

const lagOpphør = (fom: string): RefusjonPeriode[] => [
  original.refusjonsperioder[0],
  {
    ...original.refusjonsperioder[1],
    overstyringÅrsak: fom <= '2025-06-30' ? 'UTMELDT' : undefined,
  },
  {
    fom,
    tom: TIDENES_ENDE,
    refusjonPrMnd: 0,
    refusjonUtfall: 'INNVILGET',
    overstyringÅrsak: 'UTMELDT',
  },
];
