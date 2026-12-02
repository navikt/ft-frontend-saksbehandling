import { useForm, useWatch } from 'react-hook-form';
import { FormattedMessage } from 'react-intl';

import { BodyShort, Box, ErrorMessage, Heading, HStack, VStack } from '@navikt/ds-react';

import { RhfForm, RhfTextarea, SubmitButton } from '@navikt/ft-form-hooks';
import { hasValidDate, hasValidInteger, maxLength, minLength, minValue, required } from '@navikt/ft-form-validators';
import { AssessedBy } from '@navikt/ft-plattform-komponenter';
import type { ArbeidsgiverOpplysningerPerId } from '@navikt/ft-types';
import { formaterArbeidsgiver, notEmpty, sortPeriodsByFom, TIDENES_ENDE } from '@navikt/ft-utils';

import { useOverstyring } from '../../hooks/useOverstyring';
import type { AksjonspunktRefusjon, OverstyrRefusjonskravSubmitType } from '../../types/aksjonspunkt';
import type { RefusjonsandelDto, Saksdokument } from '../../types/dataTypes';
import { RefusjonsTidslinje } from '../RefusjonsTidslinje';
import { erAvslåttEtterFrist } from './erAvslåttEtterFrist';
import type { OverstyrRefusjonFormValues, RefusjonsAndelFormValues, RefusjonsAndelTilVisning } from './formValues';
import { erEndretRefusjonsperiode } from './overstyring/erEndretRefusjonsperiode';
import { erGyldigeLåstePerioder } from './overstyring/erGyldigeLåstePerioder';
import { erGyldigOppdeling } from './overstyring/erGyldigOppdeling';
import { RefusjonskravOverstyring } from './overstyring/RefusjonskravOverstyring';
import { utledRefusjonsperioder } from './overstyring/utledRefusjonsperioder';
import { refusjonsandelNøkkel } from './refusjonsandelNøkkel';
import { RefusjonskravTabell } from './RefusjonskravTabell';
import { useOpenRows } from './useOpenRows';

interface Props {
  aksjonspunkt: AksjonspunktRefusjon[];
  arbeidsgiverOpplysningerPerId: ArbeidsgiverOpplysningerPerId;
  refusjonsandeler: RefusjonsandelDto[];
  dokumenter: Saksdokument[];
  åpneDokument: (journalpostId: string, dokumentId: string) => void;
  readOnly: boolean;
  erOverstyrer: boolean;
  submitCallback: (aksjonspunktData: OverstyrRefusjonskravSubmitType) => Promise<void>;
  formData?: OverstyrRefusjonFormValues;
  setFormData: (data: OverstyrRefusjonFormValues) => void;
}

export const RefusjonskravForm = ({
  aksjonspunkt,
  arbeidsgiverOpplysningerPerId,
  refusjonsandeler,
  dokumenter,
  åpneDokument,
  readOnly,
  erOverstyrer,
  submitCallback,
  formData,
  setFormData,
}: Props) => {
  const overstyringsAksjonspunkt = aksjonspunkt.find(ap => ap.kode === 'OVERSTYR_REFUSJONSKRAV');
  const formMethods = useForm<OverstyrRefusjonFormValues>({
    mode: 'onChange',
    defaultValues:
      formData ??
      buildInitialValues(
        aksjonspunkt,
        refusjonsandeler,
        arbeidsgiverOpplysningerPerId,
        erOverstyrer && !readOnly && !!overstyringsAksjonspunkt,
      ),
  });

  const [andeler, erOverstyring, begrunnelse] = useWatch({
    control: formMethods.control,
    name: ['refusjonsandeler', 'erOverstyring', 'begrunnelse'],
  });

  const harGyldigePerioder = erGyldigeAndeler(andeler, refusjonsandeler);
  const harOverlappendeKrav = harOverlapp(utledRefusjonskrav(andeler, refusjonsandeler));
  const andelerTilVisning = utledAndelerTilVisning(andeler, refusjonsandeler);
  const bekreftedeAndeler = utledAndelerTilVisning(
    buildInitialValues(aksjonspunkt, refusjonsandeler, arbeidsgiverOpplysningerPerId).refusjonsandeler,
    refusjonsandeler,
  );

  const { openRowsIndices, onOpenChange } = useOpenRows();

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
      formMethods.reset(buildInitialValues(aksjonspunkt, refusjonsandeler, arbeidsgiverOpplysningerPerId));
    },
    isSubmitting: formMethods.formState.isSubmitting,
  });

  if (refusjonsandeler.length === 0) {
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
      onSubmit={values =>
        erOverstyringRedigerbar &&
        erGyldigeAndeler(values.refusjonsandeler, refusjonsandeler) &&
        submitCallback(transformValues(values, refusjonsandeler))
      }
    >
      <VStack gap="space-20">
        <HStack gap="space-16" align="center">
          <Heading size="small" level="2">
            <FormattedMessage id="FaktaRefusjonIndex.Tittel" />
          </Heading>
          {overstyringKnapp}
        </HStack>

        <RefusjonsTidslinje
          refusjonsandeler={bekreftedeAndeler}
          onSelectAndel={andelIndex => {
            const valgtAndel = refusjonsandeler[andelIndex];
            const skjemaIndex = andeler.findIndex(
              andel => refusjonsandelNøkkel(andel) === refusjonsandelNøkkel(valgtAndel),
            );
            if (skjemaIndex !== -1 && (visOverstyring || valgtAndel.refusjonsperioder.some(erAvslåttEtterFrist))) {
              onOpenChange(skjemaIndex, true);
            }
          }}
        />

        {erOverstyringRedigerbar && harOverlappendeKrav && (
          <ErrorMessage role="alert" size="small" showIcon>
            <FormattedMessage id="RefusjonskravForm.OverlappendeKrav" />
          </ErrorMessage>
        )}

        <RefusjonskravTabell
          rader={andelerTilVisning}
          dokumenter={dokumenter}
          åpneDokument={åpneDokument}
          åpneRader={openRowsIndices}
          onOpenChange={onOpenChange}
          renderRowContent={(andel, andelIndex) =>
            visOverstyring ||
            finnOpprinneligAndel(andel, refusjonsandeler).refusjonsperioder.some(erAvslåttEtterFrist) ? (
              <RefusjonskravOverstyring
                key={refusjonsandelNøkkel(andel)}
                andelIndex={andelIndex}
                opprinneligAndel={finnOpprinneligAndel(andel, refusjonsandeler)}
                readOnly={erOverstyringReadOnly}
              />
            ) : null
          }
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
            <SubmitButton
              isReadOnly={false}
              isSubmitting={formMethods.formState.isSubmitting}
              isSubmittable={formMethods.formState.isValid && harGyldigePerioder}
              hasErrors={Object.keys(formMethods.formState.errors).length > 0}
            />
          </HStack>
        )}
      </VStack>
    </RhfForm>
  );
};

const utledAndelerTilVisning = (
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

const buildInitialValues = (
  aksjonspunkt: AksjonspunktRefusjon[],
  refusjonsandeler: RefusjonsandelDto[],
  arbeidsgiverOpplysningerPerId: ArbeidsgiverOpplysningerPerId,
  erOverstyring = false,
): OverstyrRefusjonFormValues => ({
  erOverstyring,
  begrunnelse: aksjonspunkt.find(ap => ap.kode === 'OVERSTYR_REFUSJONSKRAV' && ap.status === 'UTFO')?.begrunnelse ?? '',
  refusjonsandeler: refusjonsandeler.map(andel => {
    const arbeidsgiverOpplysninger = arbeidsgiverOpplysningerPerId[andel.arbeidsgiverIdent];
    const arbeidsforholdIdSuffiks = andel.arbeidsforholdId ? `...${andel.arbeidsforholdId.slice(-4)}` : '';
    return {
      ...andel,
      arbeidsgiverTittel: arbeidsgiverOpplysninger?.navn
        ? formaterArbeidsgiver(arbeidsgiverOpplysninger, andel.arbeidsforholdId)
        : `${andel.arbeidsgiverIdent}${arbeidsforholdIdSuffiks}`,
      refusjonsperioder: andel.refusjonsperioder
        .toSorted(sortPeriodsByFom)
        .map(periode => ({ ...periode, opprinneligFom: periode.fom, tom: periode.tom || TIDENES_ENDE })),
    };
  }),
});

const finnOpprinneligAndel = (
  andel: Omit<RefusjonsandelDto, 'refusjonsperioder'>,
  opprinneligeAndeler: RefusjonsandelDto[],
) => notEmpty(opprinneligeAndeler.find(original => refusjonsandelNøkkel(original) === refusjonsandelNøkkel(andel)));

const erGyldigeAndeler = (andeler: RefusjonsAndelFormValues[], opprinneligeAndeler: RefusjonsandelDto[]) =>
  andeler.every(andel => {
    const original = finnOpprinneligAndel(andel, opprinneligeAndeler);
    const perioder = utledRefusjonsperioder(andel.refusjonsperioder, original);
    return (
      erGyldigOppdeling(perioder, original.refusjonsperioder) &&
      erGyldigeLåstePerioder(andel.refusjonsperioder, original) &&
      perioder.every(periode => !erEndretRefusjonsperiode(periode, original) || !!periode.overstyringsÅrsak) &&
      andel.refusjonsperioder.every(periode => {
        const beløp = periode.refusjonPrMnd ?? '';
        return !required(beløp) && !hasValidInteger(beløp) && !minValue(0)(beløp);
      })
    );
  }) && !harOverlapp(utledRefusjonskrav(andeler, opprinneligeAndeler));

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
      utfallÅrsak: rad.overstyringsÅrsak,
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

const harOverlapp = (krav: OverstyrRefusjonskravSubmitType['overstyrteAndeler']) => {
  const perioderPerArbeidsforhold = new Map<
    string,
    OverstyrRefusjonskravSubmitType['overstyrteAndeler'][number]['refusjonsperioder']
  >();
  for (const andel of krav) {
    const nøkkel = JSON.stringify([andel.arbeidsgiverIdent, andel.arbeidsforholdId || undefined]);
    perioderPerArbeidsforhold.set(nøkkel, [
      ...(perioderPerArbeidsforhold.get(nøkkel) ?? []),
      ...andel.refusjonsperioder,
    ]);
  }
  return Array.from(perioderPerArbeidsforhold.values()).some(perioder => {
    const gyldigePerioder = perioder
      .filter(
        periode =>
          !required(periode.fom) &&
          !hasValidDate(periode.fom) &&
          !required(periode.tom) &&
          (periode.tom === TIDENES_ENDE || !hasValidDate(periode.tom)) &&
          periode.fom <= periode.tom,
      )
      .toSorted(sortPeriodsByFom);
    return gyldigePerioder.some((periode, index) => index > 0 && periode.fom <= gyldigePerioder[index - 1].tom);
  });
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
