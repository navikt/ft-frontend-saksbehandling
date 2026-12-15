import { useEffect, useMemo } from 'react';
import { useFieldArray, useFormContext, useWatch } from 'react-hook-form';
import { FormattedMessage, useIntl } from 'react-intl';

import { PlusCircleIcon, TrashIcon } from '@navikt/aksel-icons';
import { Box, Button, Detail, ErrorMessage, HStack, Tag, VStack } from '@navikt/ds-react';
import dayjs from 'dayjs';

import { RhfDatepicker, RhfSelect, RhfTextField } from '@navikt/ft-form-hooks';
import { hasValidDate, hasValidInteger, maxValueFormatted, minValue, required } from '@navikt/ft-form-validators';
import { DateLabel, LabeledValue } from '@navikt/ft-ui-komponenter';
import { ISO_DATE_FORMAT, notEmpty, periodFormat, sortPeriodsByFom, TIDENES_ENDE } from '@navikt/ft-utils';

import type { RefusjonsandelDto, RefusjonsperiodeDto, RefusjonUtfallÅrsak, Saksdokument } from '../../types/dataTypes';
import type { OverstyrRefusjonFormValues, RefusjonPeriode } from '../../types/formValues';
import { erEndretRefusjonsperiode } from '../../utils/overstyring/erEndretRefusjonsperiode';
import { erGyldigeLåstePerioder } from '../../utils/overstyring/erGyldigeLåstePerioder';
import { erGyldigOppdeling } from '../../utils/overstyring/erGyldigOppdeling';
import {
  erGyldigOpphørsdato,
  finnSisteOpphørbarePeriode,
  finnSisteValgbareOpphørsdato,
  opphørsdatoGrenser,
  utledPerioderUtenOpphør,
} from '../../utils/overstyring/opphørRefusjon';
import { utledRefusjonsperioder } from '../../utils/overstyring/utledRefusjonsperioder';

interface Props {
  andelIndex: number;
  opprinneligAndel: RefusjonsandelDto;
  readOnly: boolean;
  kunOpphørAvRefusjon: boolean;
  dokument?: Saksdokument;
  åpneDokument: (journalpostId: string, dokumentId: string) => void;
}

export const RefusjonskravOverstyring = ({
  andelIndex,
  opprinneligAndel,
  readOnly,
  kunOpphørAvRefusjon,
  dokument,
  åpneDokument,
}: Props) => {
  const intl = useIntl();
  const { control, setValue, getValues, clearErrors, trigger } = useFormContext<OverstyrRefusjonFormValues>();
  const name = `refusjonsandeler.${andelIndex}.refusjonsperioder` as const;
  const { fields, append, remove, replace } = useFieldArray({
    control,
    name,
  });
  const perioder = useWatch({ control, name });
  const opprinneligePerioder = opprinneligAndel.refusjonsperioder.toSorted(sortPeriodsByFom);
  const låstePerioder = opprinneligePerioder.filter(periode => periode.refusjonUtfall === 'AVSLÅTT');
  const låsteStartdatoer = new Set([
    opprinneligePerioder[0]?.fom,
    ...låstePerioder.flatMap(periode => [
      periode.fom,
      dayjs(periode.tom || TIDENES_ENDE)
        .add(1, 'day')
        .format(ISO_DATE_FORMAT),
    ]),
  ]);
  const sisteOverstyrbareOriginal = opprinneligePerioder.findLast(periode => periode.refusjonUtfall !== 'AVSLÅTT');
  const sisteOpphørbarePeriode = finnSisteOpphørbarePeriode(opprinneligAndel);
  const perioderUtenOpphør = utledPerioderUtenOpphør(opprinneligAndel);
  const opphørsgrenser = sisteOpphørbarePeriode && opphørsdatoGrenser(sisteOpphørbarePeriode);
  const kanLeggeTilPeriode = kunOpphørAvRefusjon
    ? sisteOpphørbarePeriode && perioder.length === opprinneligePerioder.length
    : sisteOverstyrbareOriginal;
  const { utlededePerioder, endredePerioder, uendredeÅrsaksfelt } = useMemo(() => {
    const utledede = utledRefusjonsperioder(perioder, opprinneligAndel);
    const endrede = utledede.filter(periode => erEndretRefusjonsperiode(periode, opprinneligAndel));
    return {
      utlededePerioder: utledede,
      endredePerioder: endrede,
      uendredeÅrsaksfelt: perioder.flatMap((periode, index) =>
        endrede.some(p => p.fom === periode.fom) ? [] : [`${name}.${index}.overstyringÅrsak` as const],
      ),
    };
  }, [perioder, opprinneligAndel, name]);
  const harGyldigOppdeling = erGyldigOppdeling(utlededePerioder, opprinneligAndel.refusjonsperioder);
  const harGyldigeLåstePerioder = erGyldigeLåstePerioder(perioder, opprinneligAndel);

  useEffect(() => {
    if (uendredeÅrsaksfelt.length > 0) {
      clearErrors(uendredeÅrsaksfelt);
      void trigger(uendredeÅrsaksfelt);
    }
  }, [uendredeÅrsaksfelt, clearErrors, trigger]);

  const oppdaterOpphørsårsak = (fom: string, årsak: RefusjonUtfallÅrsak | undefined) => {
    if (!sisteOpphørbarePeriode) {
      return;
    }
    const sisteIndex = getValues(name).findIndex(periode => periode.fom === sisteOpphørbarePeriode.fom);
    if (sisteIndex !== -1) {
      setValue(
        `${name}.${sisteIndex}.overstyringÅrsak`,
        erGyldigOpphørsdato(fom, sisteOpphørbarePeriode) && fom <= (sisteOpphørbarePeriode.tom || TIDENES_ENDE)
          ? årsak
          : sisteOpphørbarePeriode.overstyringÅrsak,
        { shouldDirty: true, shouldValidate: true },
      );
    }
  };

  const fjernPeriode = (periodeIndexSomSkalFjernes: number) => {
    if (kunOpphørAvRefusjon) {
      if (perioderUtenOpphør && perioder[periodeIndexSomSkalFjernes].fom === opprinneligePerioder.at(-1)?.fom) {
        replace(perioderUtenOpphør.map(periode => ({ ...periode, opprinneligFom: periode.fom })));
        return;
      }
      oppdaterOpphørsårsak('', undefined);
      remove(periodeIndexSomSkalFjernes);
      return;
    }
    const perioderSortertEtterFom = perioder
      .map((periode, skjemaIndex) => ({ ...periode, skjemaIndex }))
      .filter(periode => periode.fom && !hasValidDate(periode.fom))
      .toSorted(sortPeriodsByFom);
    const sistePeriode = perioderSortertEtterFom.at(-1);
    const nestSistePeriode = perioderSortertEtterFom.at(-2);
    const sistePeriodesSluttdato = sistePeriode?.tom || TIDENES_ENDE;
    const skalVidereføreSluttdato =
      sistePeriode?.skjemaIndex === periodeIndexSomSkalFjernes &&
      nestSistePeriode &&
      (sistePeriodesSluttdato === TIDENES_ENDE || !hasValidDate(sistePeriodesSluttdato)) &&
      sistePeriode.fom <= sistePeriodesSluttdato;
    if (skalVidereføreSluttdato) {
      setValue(`${name}.${nestSistePeriode.skjemaIndex}.tom`, sistePeriodesSluttdato, { shouldDirty: true });
    }
    remove(periodeIndexSomSkalFjernes);
  };

  return (
    <Box asChild background="neutral-soft" borderRadius="8" padding="space-16">
      <HStack justify="space-between" align="start" gap="space-16" wrap={false}>
        <VStack gap="space-16">
          {fields.map((field, index) => {
            const opprinneligFom = field.opprinneligFom ?? field.fom;
            const låstPeriode = låstePerioder.find(periode => periode.fom === opprinneligFom);
            const erStartdatoLåst = index === 0 || låsteStartdatoer.has(opprinneligFom);
            const erNyttOpphør = kunOpphørAvRefusjon && field.opprinneligFom === '';
            const erEksisterendeOpphørsperiode = kunOpphørAvRefusjon && !erNyttOpphør;
            const kanFjerneOpphør =
              erNyttOpphør || (!!perioderUtenOpphør && field.fom === opprinneligePerioder.at(-1)?.fom);

            return (
              <VStack
                as="section"
                key={field.id}
                aria-label={intl.formatMessage({ id: 'RefusjonskravOverstyring.Periode' }, { nummer: index + 1 })}
              >
                <HStack gap="space-16" align="start">
                  <Box width="138px">
                    <RhfDatepicker
                      control={control}
                      name={`${name}.${index}.fom`}
                      label={
                        <FormattedMessage
                          id={erNyttOpphør ? 'RefusjonskravOverstyring.Opphørsdato' : 'RefusjonskravOverstyring.Fom'}
                        />
                      }
                      validate={[
                        required,
                        hasValidDate,
                        value =>
                          erNyttOpphør &&
                          sisteOpphørbarePeriode &&
                          opphørsgrenser &&
                          !erGyldigOpphørsdato(value, sisteOpphørbarePeriode)
                            ? intl.formatMessage(
                                { id: 'RefusjonskravOverstyring.UgyldigOpphørsdato' },
                                { periode: periodFormat(opphørsgrenser.fom, opphørsgrenser.tom) },
                              )
                            : undefined,
                      ]}
                      readOnly={readOnly || erStartdatoLåst || erEksisterendeOpphørsperiode}
                      defaultMonth={finnStandardMåned(perioder, index, opprinneligePerioder[0]?.fom)}
                      fromDate={erNyttOpphør && opphørsgrenser ? dayjs(opphørsgrenser.fom).toDate() : undefined}
                      toDate={erNyttOpphør ? finnSisteValgbareOpphørsdato(opphørsgrenser?.tom) : undefined}
                      onChange={
                        erNyttOpphør
                          ? fom => oppdaterOpphørsårsak(fom, getValues(`${name}.${index}.overstyringÅrsak`))
                          : undefined
                      }
                    />
                  </Box>

                  {!kunOpphørAvRefusjon && låstPeriode && (
                    <Box width="138px">
                      <LabeledValue
                        label={<FormattedMessage id="RefusjonskravOverstyring.Tom" />}
                        value={
                          låstPeriode.tom && låstPeriode.tom !== TIDENES_ENDE ? (
                            <DateLabel dateString={låstPeriode.tom} />
                          ) : (
                            <FormattedMessage id="RefusjonskravOverstyring.Løpende" />
                          )
                        }
                      />
                    </Box>
                  )}

                  <RhfTextField
                    control={control}
                    name={`${name}.${index}.refusjonPrMnd`}
                    label={<FormattedMessage id="RefusjonskravForm.RefusjonsbeløpPrMnd" />}
                    parse={value => value.toString().replaceAll(/\s/g, '').replace(',', '.')}
                    validate={[required, hasValidInteger, minValue(0), maxValueFormatted(178956970)]}
                    readOnly={readOnly || !!låstPeriode || kunOpphørAvRefusjon}
                  />

                  {perioder[index]?.refusjonUtfall === 'AVSLÅTT' ? (
                    <Box asChild marginBlock="space-28 space-0">
                      <Tag size="small" variant="moderate" data-color="danger">
                        <FormattedMessage id="RefusjonskravOverstyring.AvslåttPeriode" />
                      </Tag>
                    </Box>
                  ) : (
                    (erNyttOpphør ||
                      perioder[index]?.overstyringÅrsak ||
                      (!kunOpphørAvRefusjon && endredePerioder.some(p => p.fom === perioder[index]?.fom))) && (
                      <RhfSelect
                        control={control}
                        name={`${name}.${index}.overstyringÅrsak`}
                        label={<FormattedMessage id="RefusjonskravForm.Årsak" />}
                        validate={[
                          value => {
                            const gjeldendePerioder = getValues(name);
                            const periode = utledRefusjonsperioder(gjeldendePerioder, opprinneligAndel).find(
                              p => p.fom === gjeldendePerioder[index]?.fom,
                            );
                            return periode && erEndretRefusjonsperiode(periode, opprinneligAndel)
                              ? required(value)
                              : undefined;
                          },
                        ]}
                        readOnly={readOnly || erEksisterendeOpphørsperiode}
                        onChange={
                          erNyttOpphør
                            ? event =>
                                oppdaterOpphørsårsak(
                                  getValues(`${name}.${index}.fom`),
                                  event.target.value as RefusjonUtfallÅrsak,
                                )
                            : undefined
                        }
                        selectValues={[
                          <option key="IKKE_INNENFOR_FRIST" value={'IKKE_INNENFOR_FRIST' satisfies RefusjonUtfallÅrsak}>
                            <FormattedMessage id="RefusjonskravForm.Årsak.IKKE_INNENFOR_FRIST" />
                          </option>,
                          <option key="UTMELDT" value={'UTMELDT' satisfies RefusjonUtfallÅrsak}>
                            <FormattedMessage id="RefusjonskravForm.Årsak.UTMELDT" />
                          </option>,
                          <option
                            key="ALLEREDE_DIREKTE_UTBETALT"
                            value={'ALLEREDE_DIREKTE_UTBETALT' satisfies RefusjonUtfallÅrsak}
                          >
                            <FormattedMessage id="RefusjonskravForm.Årsak.ALLEREDE_DIREKTE_UTBETALT" />
                          </option>,
                        ]}
                      />
                    )
                  )}
                  {!readOnly && (kunOpphørAvRefusjon ? kanFjerneOpphør : !erStartdatoLåst) && (
                    <Box asChild marginBlock="space-28 space-0">
                      <Button
                        type="button"
                        variant="tertiary"
                        data-color="neutral"
                        size="small"
                        icon={<TrashIcon aria-hidden />}
                        onClick={() => fjernPeriode(index)}
                        aria-label={intl.formatMessage(
                          { id: 'RefusjonskravOverstyring.FjernPeriode' },
                          { nummer: index + 1 },
                        )}
                      />
                    </Box>
                  )}
                </HStack>
                {låstPeriode && (
                  <Detail>
                    <FormattedMessage id="RefusjonskravOverstyring.AvslåttEtterFrist" />
                  </Detail>
                )}
              </VStack>
            );
          })}

          {!readOnly && !harGyldigeLåstePerioder && (
            <ErrorMessage role="alert" size="small">
              <FormattedMessage id="RefusjonskravOverstyring.EndretLåstPeriode" />
            </ErrorMessage>
          )}

          {!readOnly && !kunOpphørAvRefusjon && !harGyldigOppdeling && (
            <ErrorMessage role="alert" size="small">
              <FormattedMessage
                id="RefusjonskravOverstyring.UgyldigOppdeling"
                values={{
                  perioder: intl.formatList(
                    opprinneligAndel.refusjonsperioder.map(({ fom, tom }) => periodFormat(fom, tom)),
                  ),
                }}
              />
            </ErrorMessage>
          )}

          {!readOnly && kunOpphørAvRefusjon && !sisteOpphørbarePeriode && !perioderUtenOpphør && (
            <Detail>
              <FormattedMessage id="RefusjonskravOverstyring.KanIkkeOpphøre" />
            </Detail>
          )}

          {!readOnly && kanLeggeTilPeriode && (
            <div>
              <Button
                type="button"
                variant="tertiary"
                size="small"
                icon={<PlusCircleIcon aria-hidden />}
                onClick={() =>
                  append(
                    lagNyRefusjonsperiode(
                      kunOpphørAvRefusjon,
                      notEmpty(kunOpphørAvRefusjon ? sisteOpphørbarePeriode : sisteOverstyrbareOriginal),
                      perioder,
                    ),
                  )
                }
              >
                <FormattedMessage
                  id={
                    kunOpphørAvRefusjon
                      ? 'RefusjonskravOverstyring.OpphørRefusjon'
                      : 'RefusjonskravOverstyring.LeggTilPeriode'
                  }
                />
              </Button>
            </div>
          )}
        </VStack>
        {dokument && (
          <Button
            type="button"
            variant="secondary"
            size="small"
            onClick={() => åpneDokument(dokument.journalpostId, dokument.dokumentId)}
          >
            <FormattedMessage id="RefusjonskravOverstyring.ÅpneInntektsmelding" />
          </Button>
        )}
      </HStack>
    </Box>
  );
};

const finnStandardMåned = (perioder: { fom: string }[], index: number, opprinneligFom?: string) =>
  dayjs(
    perioder.slice(0, index + 1).findLast(periode => periode.fom && !hasValidDate(periode.fom))?.fom ?? opprinneligFom,
  ).toDate();

const lagNyRefusjonsperiode = (
  kunOpphørAvRefusjon: boolean,
  opprinneligPeriode: RefusjonsperiodeDto,
  perioder: RefusjonPeriode[],
): RefusjonPeriode => {
  if (kunOpphørAvRefusjon) {
    return {
      ...opprinneligPeriode,
      opprinneligFom: '',
      fom: '',
      tom: TIDENES_ENDE,
      refusjonPrMnd: 0,
      refusjonUtfall: 'INNVILGET',
      overstyringÅrsak: undefined,
    };
  }

  return {
    ...opprinneligPeriode,
    opprinneligFom: '',
    fom: '',
    tom: perioder.toSorted(sortPeriodsByFom).at(-1)?.tom || TIDENES_ENDE,
    refusjonPrMnd: undefined,
    refusjonUtfall: 'INNVILGET',
  };
};
