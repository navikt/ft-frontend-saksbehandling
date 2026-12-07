import { FormattedMessage, type IntlShape, useIntl } from 'react-intl';

import { Buildings3Icon, PersonPencilIcon, XMarkOctagonIcon } from '@navikt/aksel-icons';
import { BodyShort, Box, HStack, Spacer, Timeline, Tooltip, VStack } from '@navikt/ds-react';
import dayjs from 'dayjs';

import { BeløpLabel, LabeledValue, PeriodLabel, useTidslinje } from '@navikt/ft-ui-komponenter';
import { ISO_DATE_FORMAT, TIDENES_ENDE } from '@navikt/ft-utils';

import { erAvslåttEtterFrist } from './Refusjonskrav/erAvslåttEtterFrist';
import type { RefusjonsAndelTilVisning } from './Refusjonskrav/formValues';
import { refusjonsandelNøkkel } from './Refusjonskrav/refusjonsandelNøkkel';

interface Props {
  refusjonsandeler: RefusjonsAndelTilVisning[];
  onSelectAndel: (andelIndex: number) => void;
}

export const RefusjonsTidslinje = ({ refusjonsandeler, onSelectAndel }: Props) => {
  const intl = useIntl();
  const perioder = refusjonsandeler.flatMap(andel => andel.refusjonsperioder);
  const { timelineProps, controllerElement } = useTidslinje({
    controllerSize: 'xsmall',
    perioder: perioder.map(periode => ({
      ...periode,
      tom: periode.tom === TIDENES_ENDE ? dayjs(periode.fom).endOf('month').format(ISO_DATE_FORMAT) : periode.tom,
    })),
  });

  return (
    <Box as="section" background="neutral-soft" paddingBlock="space-24" paddingInline="space-20">
      <HStack>
        <Spacer />
        {controllerElement}
      </HStack>
      <Timeline {...timelineProps}>
        {refusjonsandeler.map((andel, andelIndex) => (
          <Timeline.Row
            label={
              <HStack gap="space-8" wrap={false} maxWidth="15rem">
                <Buildings3Icon aria-hidden style={{ flexShrink: 0 }} />
                <Tooltip content={andel.arbeidsgiverTittel} describesChild>
                  <BodyShort as="h3" size="small" truncate tabIndex={0}>
                    {andel.arbeidsgiverTittel}
                  </BodyShort>
                </Tooltip>
              </HStack>
            }
            key={refusjonsandelNøkkel(andel)}
          >
            {andel.refusjonsperioder.map(p => (
              <Timeline.Period
                key={`${p.fom}-${p.tom}`}
                start={dayjs(p.fom).toDate()}
                end={dayjs(p.tom).toDate()}
                status={utledUtfallsFarge(p)}
                statusLabel={utledStatusLabel(p, intl)}
                onSelectPeriod={() => onSelectAndel(andelIndex)}
                icon={utledPeriodeIkon(p, intl)}
              >
                <VStack gap="space-8">
                  <LabeledValue
                    label={<FormattedMessage id="RefusjonsTidslinje.Periode" />}
                    value={<PeriodLabel dateStringFom={p.fom} dateStringTom={p.tom} />}
                  />
                  <LabeledValue
                    label={<FormattedMessage id="RefusjonskravForm.RefusjonsbeløpPrMnd" />}
                    value={<BeløpLabel beløp={p.refusjonPrMnd} kr />}
                  />
                  {erAvslåttEtterFrist(p) && (
                    <BodyShort size="small">
                      <FormattedMessage id="RefusjonsTidslinje.AvslåttEtterFrist" />
                    </BodyShort>
                  )}
                </VStack>
              </Timeline.Period>
            ))}
          </Timeline.Row>
        ))}
      </Timeline>
    </Box>
  );
};

const utledPeriodeIkon = (periode: RefusjonsAndelTilVisning['refusjonsperioder'][number], intl: IntlShape) => {
  if (periode.refusjonUtfall === 'AVSLÅTT') {
    return <XMarkOctagonIcon title={intl.formatMessage({ id: 'RefusjonskravOverstyring.AvslåttPeriode' })} />;
  }
  if (periode.kilde === 'SAKSBEHANDLER') {
    return <PersonPencilIcon title={intl.formatMessage({ id: 'RefusjonskravTabell.EndretAvSaksbehandler' })} />;
  }
  return undefined;
};

const utledStatusLabel = (periode: RefusjonsAndelTilVisning['refusjonsperioder'][number], intl: IntlShape) => {
  if (periode.refusjonUtfall === 'AVSLÅTT') {
    return intl.formatMessage({ id: 'RefusjonskravOverstyring.AvslåttPeriode' });
  }
  if (periode.kilde === 'SAKSBEHANDLER') {
    return intl.formatMessage({ id: 'RefusjonskravTabell.Overstyrt' });
  }
  return intl.formatMessage({
    id: periode.refusjonPrMnd === 0 ? 'RefusjonsTidslinje.IngenRefusjon' : 'RefusjonsTidslinje.Refusjon',
  });
};

const utledUtfallsFarge = (periode: RefusjonsAndelTilVisning['refusjonsperioder'][number]) => {
  if (periode.refusjonUtfall === 'AVSLÅTT') {
    return 'danger';
  }
  if (periode.kilde === 'SAKSBEHANDLER') {
    return 'warning';
  }
  if (periode.refusjonPrMnd === 0) {
    return 'neutral';
  }
  if (periode.refusjonUtfall === 'INNVILGET') {
    return 'success';
  }
  if (periode.refusjonUtfall === 'REDUSERT') {
    return 'info';
  }
  return 'neutral';
};
