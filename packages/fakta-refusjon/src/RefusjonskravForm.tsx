import { useState } from 'react';
import { flushSync } from 'react-dom';
import { type FieldErrors, useForm, useWatch } from 'react-hook-form';
import { FormattedMessage } from 'react-intl';

import { BodyShort, Box, ErrorMessage, Heading, HStack, VStack } from '@navikt/ds-react';

import { RhfForm, RhfTextarea, SubmitButton } from '@navikt/ft-form-hooks';
import {
  hasValidDate,
  hasValidInteger,
  maxLength,
  maxValueFormatted,
  minLength,
  minValue,
  required,
} from '@navikt/ft-form-validators';
import { AssessedBy } from '@navikt/ft-plattform-komponenter';
import type { ArbeidsgiverOpplysningerPerId } from '@navikt/ft-types';
import { formaterArbeidsgiver, notEmpty, sortPeriodsByFom, TIDENES_ENDE } from '@navikt/ft-utils';

import { RefusjonskravOverstyring } from './components/overstyring/RefusjonskravOverstyring';
import { RefusjonskravTabell } from './components/tabell/RefusjonskravTabell';
import { RefusjonsTidslinje } from './components/tidslinje/RefusjonsTidslinje';
import { useOpenRows } from './hooks/useOpenRows';
import { useOverstyring } from './hooks/useOverstyring';
import type { AksjonspunktRefusjon, OverstyrRefusjonskravSubmitType } from './types/aksjonspunkt';
import type { RefusjonsandelDto, Saksdokument } from './types/dataTypes';
import type { OverstyrRefusjonFormValues, RefusjonsAndelFormValues } from './types/formValues';
import { refusjonsandelNøkkel } from './utils/andelUtils';
import { erEndretRefusjonsperiode } from './utils/overstyring/erEndretRefusjonsperiode';
import { erGyldigeLåstePerioder } from './utils/overstyring/erGyldigeLåstePerioder';
import { erGyldigOppdeling } from './utils/overstyring/erGyldigOppdeling';
import { erGyldigeOpphør, erGyldigOpphør, erGyldigOpphørsutkast } from './utils/overstyring/opphørRefusjon';
import { MAKS_REFUSJON_PR_MÅNED } from './utils/overstyring/refusjonsgrenser';
import { utledRefusjonsperioder } from './utils/overstyring/utledRefusjonsperioder';

interface Props {
  aksjonspunkt: AksjonspunktRefusjon[];
  arbeidsgiverOpplysningerPerId: ArbeidsgiverOpplysningerPerId;
  originaleRefusjonsandeler: RefusjonsandelDto[];
  dokumenter: Saksdokument[];
  åpneDokument: (journalpostId: string, dokumentId: string) => void;
  readOnly: boolean;
  erOverstyrer: boolean;
  kunOpphørAvRefusjon?: boolean;
  submitCallback: (aksjonspunktData: OverstyrRefusjonskravSubmitType) => Promise<void>;
  formData?: OverstyrRefusjonFormValues;
  setFormData: (data: OverstyrRefusjonFormValues) => void;
}

export const RefusjonskravForm = ({
  aksjonspunkt,
  arbeidsgiverOpplysningerPerId,
  originaleRefusjonsandeler,
  dokumenter,
  åpneDokument,
  readOnly,
  erOverstyrer,
  kunOpphørAvRefusjon = false,
  submitCallback,
  formData,
  setFormData,
}: Props) => {
  const overstyringsAksjonspunkt = aksjonspunkt.find(ap => ap.kode === 'OVERSTYR_REFUSJONSKRAV');

  const initialFormData = buildInitialValues(
    aksjonspunkt,
    originaleRefusjonsandeler,
    erOverstyrer && !readOnly && !!overstyringsAksjonspunkt,
  );

  const formMethods = useForm<OverstyrRefusjonFormValues>({
    defaultValues: formData ?? initialFormData,
    shouldFocusError: false,
  });

  const [andeler, erOverstyring, begrunnelse] = useWatch({
    control: formMethods.control,
    name: ['refusjonsandeler', 'erOverstyring', 'begrunnelse'],
  });

  const harGyldigeOpphørsperioder =
    !kunOpphørAvRefusjon ||
    erGyldigeOpphør(
      andeler,
      originaleRefusjonsandeler,
      formMethods.formState.isSubmitted && !formMethods.formState.isSubmitSuccessful
        ? erGyldigOpphør
        : erGyldigOpphørsutkast,
    );
  const harOverlappendeKrav = finnOverlappendeRader(andeler, originaleRefusjonsandeler).size > 0;
  const andelerTilVisning = utledAndelerTilVisning(andeler, originaleRefusjonsandeler);

  const { openRowsIndices, onOpenChange } = useOpenRows();
  const [raderMedFeil, setRaderMedFeil] = useState<number[]>([]);

  const { erOverstyringRedigerbar, erOverstyringReadOnly, visOverstyring, overstyringKnapp } = useOverstyring({
    readOnly,
    erOverstyrer,
    harVærtOverstyrt: !!overstyringsAksjonspunkt,
    erOverstyringRedigerbar: erOverstyring,
    onAktiverOverstyring: () => {
      formMethods.setValue('erOverstyring', true, { shouldDirty: true });
      andeler.forEach((_, index) => onOpenChange(index, true));
    },
    onAvbrytOverstyring: () => {
      formMethods.reset(buildInitialValues(aksjonspunkt, originaleRefusjonsandeler));
    },
    isSubmitting: formMethods.formState.isSubmitting,
  });

  const finnUgyldigeRader = (
    verdier: RefusjonsAndelFormValues[],
    feil?: FieldErrors<OverstyrRefusjonFormValues>['refusjonsandeler'],
  ) => {
    const overlappendeRader = finnOverlappendeRader(verdier, originaleRefusjonsandeler);
    return verdier.flatMap((andel, index) => {
      const original = finnOpprinneligAndel(andel, originaleRefusjonsandeler);
      return overlappendeRader.has(index) ||
        feil?.[index] ||
        !erGyldigAndel(andel, original) ||
        (kunOpphørAvRefusjon && !erGyldigOpphør(andel.refusjonsperioder, original))
        ? [index]
        : [];
    });
  };

  const visFeilIRader = async (ugyldigeRader: number[]) => {
    const lukkedeRader = ugyldigeRader.filter(index => !openRowsIndices.has(index));
    if (lukkedeRader.length) {
      // eslint-disable-next-line @eslint-react/dom-no-flush-sync -- Feltene må monteres før de kan valideres.
      flushSync(() => lukkedeRader.forEach(index => onOpenChange(index, true)));
      await formMethods.trigger(lukkedeRader.map(index => `refusjonsandeler.${index}` as const));
    }

    setRaderMedFeil(ugyldigeRader);
  };

  if (originaleRefusjonsandeler.length === 0) {
    return (
      <VStack gap="space-16">
        <Heading size="small" level="2">
          <FormattedMessage id="FaktaRefusjonIndex.Tittel" />
        </Heading>
        <BodyShort textColor="subtle">
          <FormattedMessage id="RefusjonskravForm.IngenRefusjonskrav" />
        </BodyShort>
      </VStack>
    );
  }

  return (
    <RhfForm
      formMethods={formMethods}
      setDataOnUnmount={setFormData}
      onInvalid={async feil => {
        const ugyldigeRader = finnUgyldigeRader(formMethods.getValues('refusjonsandeler'), feil.refusjonsandeler);
        if (ugyldigeRader.length) {
          await visFeilIRader(ugyldigeRader);
        } else if (feil.begrunnelse) {
          formMethods.setFocus('begrunnelse');
        }
      }}
      onSubmit={async values => {
        if (!erOverstyringRedigerbar) {
          return;
        }
        const ugyldigeRader = finnUgyldigeRader(values.refusjonsandeler);
        if (
          ugyldigeRader.length ||
          (kunOpphørAvRefusjon && !erGyldigeOpphør(values.refusjonsandeler, originaleRefusjonsandeler))
        ) {
          if (kunOpphørAvRefusjon) {
            formMethods.setError('root.refusjonsperioder', { type: 'validate' });
          }
          await visFeilIRader(ugyldigeRader);
          return;
        }
        return submitCallback(transformValues(values, originaleRefusjonsandeler));
      }}
    >
      <VStack gap="space-20">
        <HStack gap="space-16" align="center">
          <Heading size="small" level="2">
            <FormattedMessage id="FaktaRefusjonIndex.Tittel" />
          </Heading>
          {overstyringKnapp}
        </HStack>

        <RefusjonsTidslinje
          refusjonsandeler={originaleRefusjonsandeler}
          formaterArbeidsgiverNavn={formaterAndelNavn(arbeidsgiverOpplysningerPerId)}
          onSelectAndel={andelIndex => {
            const valgtAndel = originaleRefusjonsandeler[andelIndex];
            const skjemaIndex = andeler.findIndex(
              andel => refusjonsandelNøkkel(andel) === refusjonsandelNøkkel(valgtAndel),
            );
            if (skjemaIndex !== -1) {
              onOpenChange(skjemaIndex, true);
            }
          }}
        />

        {erOverstyringRedigerbar && harOverlappendeKrav && (
          <ErrorMessage role="alert" size="small" showIcon>
            <FormattedMessage id="RefusjonskravForm.OverlappendeKrav" />
          </ErrorMessage>
        )}

        {erOverstyringRedigerbar && !harGyldigeOpphørsperioder && (
          <ErrorMessage role="alert" size="small" showIcon>
            <FormattedMessage id="RefusjonskravForm.UgyldigOpphør" />
          </ErrorMessage>
        )}

        <RefusjonskravTabell
          rader={andelerTilVisning}
          raderMedFeil={raderMedFeil}
          dokumenter={dokumenter}
          åpneRader={openRowsIndices}
          onOpenChange={onOpenChange}
          formaterArbeidsgiverNavn={formaterAndelNavn(arbeidsgiverOpplysningerPerId)}
          renderRowContent={(andel, andelIndex, dokument) => (
            <RefusjonskravOverstyring
              key={refusjonsandelNøkkel(andel)}
              andelIndex={andelIndex}
              opprinneligAndel={finnOpprinneligAndel(andel, originaleRefusjonsandeler)}
              readOnly={erOverstyringReadOnly}
              kunOpphørAvRefusjon={kunOpphørAvRefusjon}
              dokument={dokument}
              åpneDokument={åpneDokument}
            />
          )}
        />

        {visOverstyring && (erOverstyringRedigerbar || begrunnelse) && (
          <Box maxWidth="800px">
            <RhfTextarea
              control={formMethods.control}
              name="begrunnelse"
              label={<FormattedMessage id="RefusjonskravForm.Begrunnelse" />}
              readOnly={erOverstyringReadOnly}
              validate={[required, minLength(3), maxLength(3000)]}
              maxLength={3000}
            />
            <AssessedBy ident={overstyringsAksjonspunkt?.vurdertAv} date={overstyringsAksjonspunkt?.vurdertTidspunkt} />
          </Box>
        )}

        {erOverstyringRedigerbar && (
          <HStack gap="space-8">
            <SubmitButton isReadOnly={false} isSubmitting={formMethods.formState.isSubmitting} isSubmittable />
          </HStack>
        )}
      </VStack>
    </RhfForm>
  );
};

const finnOpprinneligAndel = (
  andel: Omit<RefusjonsandelDto, 'refusjonsperioder'>,
  opprinneligeAndeler: RefusjonsandelDto[],
) => notEmpty(opprinneligeAndeler.find(original => refusjonsandelNøkkel(original) === refusjonsandelNøkkel(andel)));

const formaterAndelNavn =
  (arbeidsgiverOpplysningerPerId: ArbeidsgiverOpplysningerPerId) => (andel: RefusjonsandelDto) => {
    const arbeidsgiverOpplysninger = arbeidsgiverOpplysningerPerId[andel.arbeidsgiverIdent];
    const arbeidsforholdIdSuffiks = andel.arbeidsforholdId ? `...${andel.arbeidsforholdId.slice(-4)}` : '';
    return arbeidsgiverOpplysninger?.navn
      ? formaterArbeidsgiver(arbeidsgiverOpplysninger, andel.arbeidsforholdId)
      : `${andel.arbeidsgiverIdent}${arbeidsforholdIdSuffiks}`;
  };

const utledAndelerTilVisning = (
  andeler: RefusjonsAndelFormValues[],
  refusjonsandeler: RefusjonsandelDto[],
): RefusjonsandelDto[] =>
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

const buildInitialValues = (
  aksjonspunkt: AksjonspunktRefusjon[],
  refusjonsandeler: RefusjonsandelDto[],
  erOverstyring = false,
): OverstyrRefusjonFormValues => ({
  erOverstyring,
  begrunnelse: aksjonspunkt.find(ap => ap.kode === 'OVERSTYR_REFUSJONSKRAV' && ap.status === 'UTFO')?.begrunnelse ?? '',
  refusjonsandeler: refusjonsandeler.map(andel => ({
    ...andel,
    refusjonsperioder: andel.refusjonsperioder.toSorted(sortPeriodsByFom).map(periode => ({
      ...periode,
      opprinneligFom: periode.fom,
      tom: periode.tom || TIDENES_ENDE,
    })),
  })),
});

const erGyldigAndel = (andel: RefusjonsAndelFormValues, original: RefusjonsandelDto) => {
  const perioder = utledRefusjonsperioder(andel.refusjonsperioder, original);
  return (
    erGyldigOppdeling(perioder, original.refusjonsperioder) &&
    erGyldigeLåstePerioder(andel.refusjonsperioder, original) &&
    perioder.every(periode => !erEndretRefusjonsperiode(periode, original) || !!periode.overstyringÅrsak) &&
    andel.refusjonsperioder.every(periode => {
      const beløp = periode.refusjonPrMnd ?? '';
      return (
        !required(beløp) &&
        !hasValidInteger(beløp) &&
        !minValue(0)(beløp) &&
        !maxValueFormatted(MAKS_REFUSJON_PR_MÅNED)(beløp)
      );
    })
  );
};

const utledRefusjonskrav = (
  andeler: RefusjonsAndelFormValues[],
  opprinneligeAndeler: RefusjonsandelDto[],
): OverstyrRefusjonskravSubmitType['overstyrteAndeler'] => {
  const kravPerAndel = new Map<string, OverstyrRefusjonskravSubmitType['overstyrteAndeler'][number]>();
  for (const andel of andeler) {
    const original = finnOpprinneligAndel(andel, opprinneligeAndeler);
    const utlededePerioder = utledRefusjonsperioder(andel.refusjonsperioder, original);
    const erEndret =
      utlededePerioder.length !== original.refusjonsperioder.length ||
      utlededePerioder.some(periode => periode.kilde !== original.kilde);
    const perioder = utlededePerioder.map(rad => ({
      fom: rad.fom,
      tom: rad.tom,
      refusjonPrMnd: rad.refusjonPrMnd,
      refusjonUtfall: rad.refusjonUtfall,
      overstyringÅrsak: rad.overstyringÅrsak,
    }));
    const andelNøkkel = refusjonsandelNøkkel(andel);
    const eksisterendeKrav = kravPerAndel.get(andelNøkkel);
    kravPerAndel.set(andelNøkkel, {
      arbeidsgiverIdent: andel.arbeidsgiverIdent,
      ...(andel.arbeidsforholdId ? { arbeidsforholdId: andel.arbeidsforholdId } : {}),
      kilde: erEndret ? 'SAKSBEHANDLER' : original.kilde,
      refusjonsperioder: [...(eksisterendeKrav?.refusjonsperioder ?? []), ...perioder],
    });
  }
  return Array.from(kravPerAndel.values(), krav => ({
    ...krav,
    refusjonsperioder: krav.refusjonsperioder.toSorted(sortPeriodsByFom),
  }));
};

const finnOverlappendeRader = (andeler: RefusjonsAndelFormValues[], opprinneligeAndeler: RefusjonsandelDto[]) => {
  const perioderPerArbeidsforhold = new Map<string, { fom: string; tom: string; radIndex: number }[]>();
  andeler.forEach((andel, radIndex) => {
    const nøkkel = JSON.stringify([andel.arbeidsgiverIdent, andel.arbeidsforholdId || undefined]);
    const original = finnOpprinneligAndel(andel, opprinneligeAndeler);
    const perioder = utledRefusjonsperioder(andel.refusjonsperioder, original)
      .filter(
        ({ fom, tom }) =>
          !required(fom) &&
          !hasValidDate(fom) &&
          !required(tom) &&
          (tom === TIDENES_ENDE || !hasValidDate(tom)) &&
          fom <= tom,
      )
      .map(({ fom, tom }) => ({ fom, tom, radIndex }));
    perioderPerArbeidsforhold.set(nøkkel, [...(perioderPerArbeidsforhold.get(nøkkel) ?? []), ...perioder]);
  });

  const overlappendeRader = new Set<number>();
  for (const perioder of perioderPerArbeidsforhold.values()) {
    let periodeMedSenesteSluttdato: (typeof perioder)[number] | undefined;
    for (const periode of perioder.toSorted(sortPeriodsByFom)) {
      if (periodeMedSenesteSluttdato && periode.fom <= periodeMedSenesteSluttdato.tom) {
        overlappendeRader.add(periodeMedSenesteSluttdato.radIndex);
        overlappendeRader.add(periode.radIndex);
      }
      if (!periodeMedSenesteSluttdato || periode.tom > periodeMedSenesteSluttdato.tom) {
        periodeMedSenesteSluttdato = periode;
      }
    }
  }
  return overlappendeRader;
};

const transformValues = (
  values: OverstyrRefusjonFormValues,
  opprinneligeAndeler: RefusjonsandelDto[],
): OverstyrRefusjonskravSubmitType => ({
  '@type': 'OVERSTYR_REFUSJONSKRAV',
  kode: 'OVERSTYR_REFUSJONSKRAV',
  begrunnelse: values.begrunnelse,
  overstyrteAndeler: utledRefusjonskrav(values.refusjonsandeler, opprinneligeAndeler),
});
